import{initDesignThread}from"../../engineering-thread-ui.mjs";import{validateSourcePlyBook}from"../../engineering-thread.mjs";import{renderPatchRequirements}from"../engineering-integration.mjs";
var e=Object.create,t=Object.defineProperty,n=Object.getOwnPropertyDescriptor,r=Object.getOwnPropertyNames,i=Object.getPrototypeOf,a=Object.prototype.hasOwnProperty,o=(e,t)=>()=>(t||(e((t={exports:{}}).exports,t),e=null),t.exports),s=(e,i,o,s)=>{if(i&&typeof i==`object`||typeof i==`function`)for(var c=r(i),l=0,u=c.length,d;l<u;l++)d=c[l],!a.call(e,d)&&d!==o&&t(e,d,{get:(e=>i[e]).bind(null,d),enumerable:!(s=n(i,d))||s.enumerable});return e},c=(n,r,o)=>(o=n==null?{}:e(i(n)),s(r||!n||!n.__esModule||!a.call(n,`default`)?t(o,`default`,{value:n,enumerable:!0}):o,n));(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var l={configuration_id:`R539-EK75`,name:`VELOXIS Rev 5.3.9 Candidate E-K75`,workbench_role:`ACTIVE_BASELINE`,release_status:`DEVELOPMENT_NOT_RELEASED`,coordinate_system:{x:`+fore/aft`,y:`+transverse`,z:`+up`,units:`mm`},dt_ht_junction:{baseline_definition_mm:8,ui_delta_origin_mm:0,sensitivity_delta_mm:[-2,2],rule:`UI delta 0 means the E-K75 shifted junction itself, not Rev 5.3.8.`},k75:{family:`DT Kamm-tail / KVF development profile`,lambda:.75,length_mm:62,thickness_mm:17.7,parent_chord_mm:82.6666666667,tail_mm:9.21,section_morph:[[0,60,24],[.1,64,19.5],[.2,62,17.7],[.75,62,17.7],[.9,66,20.5],[1,73,28]],wheel_relief_mm:[[.05,0],[.15,2],[.25,4],[.35,2],[.45,0]]},tyre_design_envelope:{radial_mm:344.7,max_width_mm:39},clearance_gate_mm:{minimum:7,preferred:[10,12]},sizes:{XS:{stack:520,reach:365,ht:85,ha:71,sa:74.5,cs:415,bb_drop:75,fork_offset:54.8,fork_ac_study:408,crank:150,wheelbase_reference:984.35,seat_tube:450},S:{stack:538,reach:376,ht:100,ha:71.5,sa:74,cs:415,bb_drop:75,fork_offset:52.4,fork_ac_study:408,crank:160,wheelbase_reference:994.34,seat_tube:478},M:{stack:555,reach:388,ht:120,ha:72,sa:73.7,cs:418,bb_drop:75,fork_offset:50.5,fork_ac_study:403,crank:170,wheelbase_reference:1008.28,seat_tube:505},L:{stack:578,reach:398,ht:145,ha:72.3,sa:73.3,cs:420,bb_drop:75,fork_offset:49.9,fork_ac_study:`400-401`,crank:172.5,wheelbase_reference:1024.16,seat_tube:535},XL:{stack:602,reach:408,ht:170,ha:72.5,sa:73,cs:422,bb_drop:75,fork_offset:47.8,fork_ac_study:400,crank:175,wheelbase_reference:1039.56,seat_tube:565}},notes:[`Fork A-C values are study values, not production freeze.`,`No FEA/failure result is valid unless linked to exact geometry snapshot, mesh, material card and load case.`]},u={identity:{company:`Vāyú Shastr Pvt Ltd`,product:`VYNDI`,workbench:`VAEA Engineering Workbench`,role:`engineering_design_workbench`,governanceBoundary:`VYNDI OS consumes engineering evidence and release state; this design repository remains the engineering workbench.`},revisions:[{id:`5.3.8`,label:`Rev 5.3.8`,role:`controlled_reference`,state:`REFERENCE`,note:`Retained for controlled comparison only; not the active frame datum.`},{id:`5.3.9 E-K75`,label:`Rev 5.3.9 E-K75`,role:`frame_geometry_authority`,state:`ACTIVE_DEVELOPMENT`,note:`Active workbench frame datum. DT/HT +8 mm E-K75 shift remains the zero-delta baseline.`},{id:`5.4 FK75`,label:`Rev 5.4 FK75`,role:`preferred_front_end_development`,state:`DEVELOPMENT`,note:`Preferred fork/front-end development freeze; not tooling or production release.`}],interfaces:[{id:`IF-BB`,label:`Bottom bracket`,requirement:`T47 internal, 85.5 mm shell width, 0.25 mm facing allowance per side`,state:`CONTROLLED_REQUIREMENT`,evidence:`Controlled CAD section, tool clearance and crank/spindle fit evidence required.`},{id:`IF-HT`,label:`Headset / steerer`,requirement:`IS41 upper / IS52 lower, 45×36 bearing seats, 1¼–1½ tapered fork`,state:`EVIDENCE_PENDING`,evidence:`Bearing-seat, crown-race, stack and hose-path CAD evidence required.`},{id:`IF-SP`,label:`Seatpost / clamp`,requirement:`Ø27.2 mm seatpost interface with insertion, clamp, slot/gasket and local reinforcement`,state:`EVIDENCE_PENDING`,evidence:`Section, insertion and service-fit evidence required.`},{id:`IF-WHL`,label:`Wheel / tyre envelope`,requirement:`700C, 25 mm internal rim basis, selectable 28–40 mm inflated tyre envelope`,state:`RELEASE_BLOCKED`,evidence:`Tolerance-aware tyre/frame/fork clearance proof required before release.`},{id:`IF-BRK`,label:`Brake / rotor`,requirement:`Flat-mount road disc with 140/160 mm rotor and assembly collision checks`,state:`EVIDENCE_PENDING`,evidence:`Rotor/caliper/fork/stay clearance evidence required.`},{id:`IF-DRV`,label:`Drivetrain / UDH`,requirement:`12×142 rear, UDH, chainline, chainring/CS, crank/heel, FD/RD and service-clearance checks`,state:`EVIDENCE_PENDING`,evidence:`Configured drivetrain assembly and service envelope required.`},{id:`IF-ROUTE`,label:`Internal routing`,requirement:`Brake hoses, Di2 wiring/battery and penetrations linked to local laminate reinforcement`,state:`EVIDENCE_PENDING`,evidence:`Routing, extraction and penetration-reinforcement register required.`}],materialQualificationRequired:[`Commercial prepreg / resin system`,`FAW and cured-ply thickness`,`Density`,`E1 / E2 / G12 / ν12`,`Xt / Xc / Yt / Yc / S12`,`Interlaminar / process allowables`,`Cure cycle and Tg`,`Environmental knock-downs`,`Supplier certificate and revision`]},d={units:{modulus:`MPa`,strength:`MPa`,thickness:`mm`},source:`VEDM Offline_View/Calculators/CAL-CMP-001/materials.js`,rule:`Missing values remain missing. No silent substitution.`,cards:{TC750_T700S12K_TWILL_120:{label:`Toray TC750 T700S 12K 380 gsm 2x2 Twill 120C`,E1:64500,E2:63800,v12:.04,G12:4690,thickness:.364,Xt:1064,Xc:792,Yt:1027,Yc:775,S:null,F12:null,cltReady:!0,failureReady:!1,status:`CONTROLLED_COMPLETE_FOR_STIFFNESS_FAILURE_INCOMPLETE`},TC750_T700S12K_TWILL_135:{label:`Toray TC750 T700S 12K 380 gsm 2x2 Twill 135C`,E1:69e3,E2:69e3,v12:.04,G12:4720,thickness:.361,Xt:1051,Xc:756,Yt:955,Yc:754,S:null,F12:null,cltReady:!0,failureReady:!1,status:`CONTROLLED_COMPLETE_FOR_STIFFNESS_FAILURE_INCOMPLETE`},TC750_FT300B3K_TWILL_120:{label:`Toray TC750 FT300B 3K 199 gsm 2x2 Twill 120C`,E1:59e3,E2:57400,v12:.06,G12:4340,thickness:.211,Xt:589,Xc:819,Yt:603,Yc:791,S:null,F12:null,cltReady:!0,failureReady:!1,status:`CONTROLLED_COMPLETE_FOR_STIFFNESS_FAILURE_INCOMPLETE`},TC750_FT300B3K_TWILL_135:{label:`Toray TC750 FT300B 3K 199 gsm 2x2 Twill 135C`,E1:60100,E2:60400,v12:.03,G12:4200,thickness:.207,Xt:599,Xc:774,Yt:544,Yc:752,S:null,F12:null,cltReady:!0,failureReady:!1,status:`CONTROLLED_COMPLETE_FOR_STIFFNESS_FAILURE_INCOMPLETE`}},supplier_authorities:{toray_datasheets:{url:`https://www.toraytac.com/resources/datasheets`,purpose:`Commercial material-system identification and published supplier-property evidence`,rule:`Material cards must cite the exact applicable Toray datasheet/reference before supplier validation.`},toray_calculators:{url:`https://www.toraytac.com/resources/Calculators`,purpose:`Supplier calculator support for cured-ply thickness, tooling and process validation`,rule:`Calculator results are supporting evidence only and must remain traceable to the selected Toray datasheet/material system.`}},blocked_families:{2500:`Selected 2500-family rows remain incomplete for full orthotropic CLT.`,"3900_P2362W19L":`nu12 missing in current controlled source.`,"2500_or_3900_2x2_twill":`Exact configuration-specific product/property card not yet established.`}},f={schema:`VYNDI_CAD_AUTHORITY_V1`,configuration:`R539-EK75`,frameRevision:`5.3.9 E-K75`,forkRevision:`5.4 FK75`,rule:`Exact controlled STEP assemblies are never synthesized or stretched across sizes.`,sizes:{XS:{expectedFile:`VELOXIS_R539_EK75_XS_R4_POLISHED_VISUAL_FRAMESET.step`,status:`REQUIRED`},S:{expectedFile:`VELOXIS_R539_EK75_S_R4_POLISHED_VISUAL_FRAMESET.step`,status:`REQUIRED`},M:{expectedFile:`VELOXIS_R539_EK75_M_R4_POLISHED_VISUAL_FRAMESET.step`,status:`EXPECTED_LOCAL_AUTHORITY`},L:{expectedFile:`VELOXIS_R539_EK75_L_R4_POLISHED_VISUAL_FRAMESET.step`,status:`REQUIRED`},XL:{expectedFile:`VELOXIS_R539_EK75_XL_R4_POLISHED_VISUAL_FRAMESET.step`,status:`REQUIRED`}},requiredComponentClasses:[`FRAME`,`FORK`,`SEATPOST`],releaseBoundary:`DEVELOPMENT_CAD_EVIDENCE_ONLY`},p={schema:`VYNDI_CAD_DEVELOPMENT_REFERENCES_V1`,references:[{id:`R54-VAEA-M-KAMM-SEATTUBE-SMOOTH`,fileName:`VELOXIS_R54_VAEA_M_KAMM_SEATTUBE_SMOOTH_FINAL(2).step`,aliases:[`VELOXIS_R54_VAEA_M_KAMM_SEATTUBE_SMOOTH_FINAL.step`],sha256:`3b34e733fef129c7a6948c286578fc6e5c0108ee63696a28217825397ce8eac7`,size:`M`,sourceFormat:`ISO-10303-21 / AP214`,sourceTool:`Open CASCADE STEP processor 7.9`,sourceTimestamp:`2026-09-24T02:23:52`,fileSizeBytes:8565398,status:`DEVELOPMENT_REFERENCE_ONLY`,releaseEligible:!1,geometryAudit:{solidCount:475,shellCount:477,faceCount:2036,edgeCount:3159,vertexCount:2057,assemblyBoundingBoxMm:{x:1700.27678471202,y:424,z:974.901810448923},wheelbaseMm:1008.27678451202,chainstayMm:418,bbDropMm:75,bbShellWidthMm:85.5,tyreOuterDiameterMm:692.0000002,tyreWidthMm:35.0000002,headAngleDeg:72,seatAngleDeg:73.7,forkOffsetMm:50.5,trailMm:59.323372572544486,forkAxleToLowerSteeringInterfaceMm:403.28465381675755,seatTubeTopInterfaceMm:520},comparisonToR539Ek75M:{exactOrNearMatch:[`wheelbase`,`chainstay`,`bbDrop`,`headAngle`,`seatAngle`,`forkOffset`,`fork A-C study`],reviewRequired:[{item:`seatTubeTopInterface`,developmentReferenceMm:520,controlledBaselineMm:505,deltaMm:15,note:`Treat as a datum/definition discrepancy until the top-interface convention is reconciled; do not declare a geometry nonconformance from this value alone.`}]},analysisBoundary:{geometryInspection:`ALLOWED`,topologyInspection:`ALLOWED`,clearanceScreening:`ALLOWED_DEVELOPMENT`,cadPatchMapping:`ALLOWED_IF_BOUND_TO_THIS_SHA`,laminateClt:`REQUIRES_CONTROLLED_PLY_BOOK_AND_MATERIAL_CARD`,fea:`REQUIRES_CONTROLLED_MESH_LOADS_BOUNDARIES_AND_MATERIAL`,cfd:`REQUIRES_CONTROLLED_FLOW_CASE`,physicalValidation:`REQUIRES_TEST_EVIDENCE`,releaseAuthority:`BLOCKED`}}]};function m(e){return String(e||``).trim().toUpperCase()}function h(e){return String(e||``).trim().toLowerCase()}function g(e,t){let n=e?.sizes?.[m(t)];if(!n)throw Error(`unsupported CAD authority size: `+t);return n}function _({manifest:e,size:t,fileName:n,componentClasses:r=[],liveBaseline:i=!0,geometryFingerprint:a=null,developmentReferences:o=[]}){let s=g(e,t),c=new Set((r||[]).map(m)),l=(e.requiredComponentClasses||[]).filter(e=>!c.has(m(e))),u=String(n||``)===String(s.expectedFile||``),d=a&&(o||[]).find(e=>h(e?.sha256)===h(a)&&(!e?.size||m(e.size)===m(t)))||null,f=u&&i&&l.length===0,p=!!d&&!f;return{status:f?`MATCHING_CONTROLLED_ASSEMBLY`:p?`RECOGNIZED_DEVELOPMENT_REFERENCE`:n?i?u?`COMPONENT_CLASS_INCOMPLETE`:`WRONG_FILE`:`GEOMETRY_OVERRIDE`:`MISSING`,exactName:u,liveBaseline:!!i,expectedFile:s.expectedFile,actualFile:n||null,geometryFingerprint:a||null,missingComponentClasses:l,canBePrimary:f,canBeAnalysisReference:f||p,releaseEligible:f,developmentReference:p?d:null,authority:f?e.releaseBoundary||`DEVELOPMENT_CAD_EVIDENCE_ONLY`:p?`DEVELOPMENT_REFERENCE_ONLY`:e.releaseBoundary||`DEVELOPMENT_CAD_EVIDENCE_ONLY`}}function v(e){return e?.status===`SOLVED`?e?.evidence?.cadAuthority?.releaseEligible===!0?`PASS`:`BLOCKED`:e?.status||`BLOCKED`}var y=[`geometry`,`cad`,`clearance`,`mesh`,`fea`,`plyStress`,`failure`,`laminate`,`manufacturing`,`validation`];function b(){return Object.fromEntries(y.map((e,t)=>[e,{status:t===0?`LIVE`:`UNSOLVED`,revision:0,evidence:null}]))}function x(e,t,n=`upstream change`){let r=y.indexOf(t);if(r<0)throw Error(`Unknown state node: `+t);for(let i=r+1;i<y.length;i++){let r=y[i];e[r]={...e[r],status:`STALE`,evidence:{reason:n,invalidatedBy:t,at:new Date().toISOString()}}}return e[t]={...e[t],status:`LIVE`,revision:(e[t].revision||0)+1},e}function S(e,t,n){if(!y.includes(t))throw Error(`Unknown state node: `+t);return e[t]={...e[t],status:`SOLVED`,revision:(e[t].revision||0)+1,evidence:n},e}var C=e=>e*Math.PI/180;function w({bsd:e=622,inflatedHeight:t}){return e/2+Number(t)}function T({headAngleDeg:e,forkOffset:t,wheelRadius:n}){let r=C(e);return(n*Math.cos(r)-t)/Math.sin(r)}function E({chainstay:e,bbDrop:t}){let n=e*e-t*t;if(n<=0)throw Error(`chainstay must exceed BB drop`);return Math.sqrt(n)}function D({wheelbase:e,chainstay:t,bbDrop:n}){return e-E({chainstay:t,bbDrop:n})}function O({wheelRadius:e,bbDrop:t}){return e-t}function k({wheelRadius:e,bbDrop:t,crankLength:n,pedalThickness:r=0}){return O({wheelRadius:e,bbDrop:t})-n-r}function A(e,t){let n=[...e].sort((e,t)=>e[0]-t[0]);if(t<=n[0][0])return n[0].slice(1);if(t>=n.at(-1)[0])return n.at(-1).slice(1);for(let e=0;e<n.length-1;e++){let r=n[e],i=n[e+1];if(t>=r[0]&&t<=i[0]){let e=(t-r[0])/(i[0]-r[0]);return r.slice(1).map((t,n)=>t+(i[n+1]-t)*e)}}throw Error(`station interpolation failed`)}function j(e,t){let[n,r]=A(e.k75.section_morph,t);return{s:t,length:n,thickness:r,relief:A(e.k75.wheel_relief_mm,t)[0]||0,lambda:e.k75.lambda}}function ee(e){let t=w(e.tyre);return{wheelRadius:t,tyreOD:2*t,trail:T({headAngleDeg:e.headAngleDeg,forkOffset:e.forkOffset,wheelRadius:t}),rearCentreHorizontal:E({chainstay:e.chainstay,bbDrop:e.bbDrop}),frontCentre:D({wheelbase:e.wheelbase,chainstay:e.chainstay,bbDrop:e.bbDrop}),bbHeight:O({wheelRadius:t,bbDrop:e.bbDrop}),crankGroundClearance:k({wheelRadius:t,bbDrop:e.bbDrop,crankLength:e.crankLength,pedalThickness:e.pedalThickness||0})}}var M=-.1036;function te(e,t){let n=Number(e);if(!Number.isFinite(n))throw Error(`${t} must be finite`);return n}function ne(e,t){let n=te(e,t);if(n<=0)throw Error(`${t} must be > 0`);return n}function re(e){let t=0;for(let n=0;n<e.length;n++){let r=e[n],i=e[(n+1)%e.length];t+=r.x*i.y-i.x*r.y}return Math.abs(t)/2}function ie(e){let t=0;for(let n=0;n<e.length;n++){let r=e[n],i=e[(n+1)%e.length];t+=Math.hypot(i.x-r.x,i.y-r.y)}return t}function ae(e){let t=0,n=0,r=0;for(let i=0;i<e.length;i++){let a=e[i],o=e[(i+1)%e.length],s=a.x*o.y-o.x*a.y;t+=s,n+=(a.x+o.x)*s,r+=(a.y+o.y)*s}if(Math.abs(t)<1e-12)return{x:0,y:0};let i=1/(3*t);return{x:n*i,y:r*i}}function oe({xNorm:e,thicknessRatio:t,parentChord:n}){let r=te(e,`xNorm`),i=ne(t,`thicknessRatio`),a=ne(n,`parentChord`);if(r<0||r>1)throw Error(`xNorm must be between 0 and 1`);let o=5*i*a*(.2969*Math.sqrt(r)-.126*r-.3516*r*r+.2843*r*r*r+M*r*r*r*r);return Math.max(0,o)}function se({retainedChord:e,maxThickness:t,lambda:n=.75,samples:r=96}){let i=ne(e,`retainedChord`),a=ne(t,`maxThickness`),o=te(n,`lambda`),s=Math.max(16,Math.min(400,Math.round(te(r,`samples`))));if(o<=0||o>1)throw Error(`lambda must be > 0 and <= 1`);let c=i/o,l=a/c;if(l>=1)throw Error(`maxThickness must be smaller than the parent chord`);let u=[];for(let e=0;e<=s;e++){let t=o*e/s;u.push({x:t*c,y:oe({xNorm:t,thicknessRatio:l,parentChord:c})})}let d=[];for(let e=s;e>=0;e--){let t=o*e/s;d.push({x:t*c,y:-oe({xNorm:t,thicknessRatio:l,parentChord:c})})}let f=[...u,...d.slice(0,-1)],p=2*oe({xNorm:o,thicknessRatio:l,parentChord:c}),m=re(f),h=ie(f),g=ae(f),_=0,v=0;for(let e=0;e<=1e3;e++){let t=e/1e3,n=2*oe({xNorm:t,thicknessRatio:l,parentChord:c});n>_&&(_=n,v=t*c)}return{family:`NACA_00XX_SYMMETRIC_TRUNCATED`,closedTrailingEdgeParent:!0,retainedChord:i,parentChord:c,lambda:o,removedChord:c-i,maxThicknessInput:a,computedMaxThickness:_,maxThicknessX:v,thicknessRatio:l,tailThickness:p,tailThicknessRatio:p/a,area:m,perimeter:h,centroid:g,upper:u,lower:d,points:f}}function ce(e,t){let n=Number(e);if(!Number.isFinite(n))throw Error(`${t} must be finite`);return n}function le(e,t){let n=ce(e,t);if(n<=0)throw Error(`${t} must be > 0`);return n}function N(e){if(!Array.isArray(e)||e.length<3)throw Error(`profile requires at least three points`);let t=e.map(e=>({x:ce(e.x,`point.x`),y:ce(e.y,`point.y`)})),n=0;for(let e=0;e<t.length;e++){let r=t[e],i=t[(e+1)%t.length];n+=r.x*i.y-i.x*r.y}if(Math.abs(n)<1e-9)throw Error(`profile area is zero`);return n<0?t.reverse():t}function ue(e){let t=N(e),n=0,r=0,i=0,a=0,o=0,s=0,c=0,l=1/0,u=-1/0,d=1/0,f=-1/0;for(let e=0;e<t.length;e++){let p=t[e],m=t[(e+1)%t.length],h=p.x*m.y-m.x*p.y;n+=h,r+=(p.x+m.x)*h,i+=(p.y+m.y)*h,a+=(p.y*p.y+p.y*m.y+m.y*m.y)*h,o+=(p.x*p.x+p.x*m.x+m.x*m.x)*h,s+=(2*p.x*p.y+p.x*m.y+m.x*p.y+2*m.x*m.y)*h,c+=Math.hypot(m.x-p.x,m.y-p.y),l=Math.min(l,p.x),u=Math.max(u,p.x),d=Math.min(d,p.y),f=Math.max(f,p.y)}let p=n/2,m={x:r/(6*p),y:i/(6*p)};a/=12,o/=12,s/=24;let h=a-p*m.y*m.y,g=o-p*m.x*m.x,_=s-p*m.x*m.y,v=(h+g)/2,y=Math.hypot((h-g)/2,_),b=v+y,x=v-y,S=.5*Math.atan2(-2*_,g-h)*180/Math.PI;return{points:t,area:p,perimeter:c,centroid:m,ix:h,iy:g,ixy:_,i1:b,i2:x,principalAngleDeg:S,polarCentroid:h+g,bounds:{minX:l,maxX:u,minY:d,maxY:f,width:u-l,height:f-d}}}function de(e,t,n=160){let r=le(e,`chord`),i=le(t,`thickness`),a=Math.max(24,Math.min(480,Math.round(n))),o=r/2,s=i/2,c=[];for(let e=0;e<a;e++){let t=2*Math.PI*e/a;c.push({x:o+o*Math.cos(t),y:s*Math.sin(t)})}return c}function fe(e,t,n=2.5,r=200){let i=le(e,`chord`),a=le(t,`thickness`),o=ce(n,`exponent`);if(o<1.2||o>8)throw Error(`superellipse exponent must be between 1.2 and 8`);let s=Math.max(32,Math.min(480,Math.round(r))),c=i/2,l=a/2,u=[];for(let e=0;e<s;e++){let t=2*Math.PI*e/s,n=Math.cos(t),r=Math.sin(t);u.push({x:c+c*Math.sign(n)*Math.abs(n)**(2/o),y:l*Math.sign(r)*Math.abs(r)**(2/o)})}return u}function pe(e,t){let n=ce(t,`rotationDeg`)*Math.PI/180;if(Math.abs(n)<1e-12)return e.map(e=>({...e}));let r=ue(e).centroid,i=Math.cos(n),a=Math.sin(n);return e.map(e=>{let t=e.x-r.x,n=e.y-r.y;return{x:r.x+t*i-n*a,y:r.y+t*a+n*i}})}var me={K75_CONTROLLED:{label:`K75 controlled`,status:`CONTROLLED_REFERENCE`,family:`KAMM_NACA`,chord:62,thickness:17.7,lambda:.75,exponent:2.5,rotationDeg:0},KAMM_SLENDER_DEV:{label:`Kamm slender DEV`,status:`DEVELOPMENT_ONLY`,family:`KAMM_NACA`,chord:64,thickness:18,lambda:.72,exponent:2.5,rotationDeg:0},SUPERELLIPSE_STRUCTURAL_DEV:{label:`Superellipse structural DEV`,status:`DEVELOPMENT_ONLY`,family:`SUPERELLIPSE`,chord:58,thickness:28,lambda:.75,exponent:2.8,rotationDeg:0},ELLIPSE_COMFORT_DEV:{label:`Ellipse comfort DEV`,status:`DEVELOPMENT_ONLY`,family:`ELLIPSE`,chord:52,thickness:30,lambda:.75,exponent:2,rotationDeg:0}};function he({family:e=`KAMM_NACA`,chord:t,thickness:n,lambda:r=.75,exponent:i=2.5,rotationDeg:a=0,samples:o=160}){let s=le(t,`chord`),c=le(n,`thickness`),l,u={};if(e===`KAMM_NACA`){let e=se({retainedChord:s,maxThickness:c,lambda:r,samples:o});l=e.points,u={parentChord:e.parentChord,lambda:e.lambda,removedChord:e.removedChord,tailThickness:e.tailThickness,tailThicknessRatio:e.tailThicknessRatio,thicknessRatio:e.thicknessRatio,maxThicknessX:e.maxThicknessX}}else if(e===`ELLIPSE`)l=de(s,c,o),u={parentChord:s,lambda:1,removedChord:0,tailThickness:0,tailThicknessRatio:0,thicknessRatio:c/s,maxThicknessX:s/2};else if(e===`SUPERELLIPSE`)l=fe(s,c,i,o),u={parentChord:s,lambda:1,removedChord:0,tailThickness:0,tailThicknessRatio:0,thicknessRatio:c/s,maxThicknessX:s/2,exponent:Number(i)};else throw Error(`unsupported profile family`);let d=ue(pe(l,a));return{schema:`veloxis.tube-profile.v1`,family:e,chord:s,thickness:c,rotationDeg:Number(a),exponent:Number(i),...u,...d,rawPoints:N(l)}}function ge(e,{wallThicknessMm:t,densityGcm3:n=1.55}){let r=le(t,`wallThicknessMm`),i=le(n,`densityGcm3`),a=e.perimeter*r;return{approximation:`THIN_WALL_UNIFORM`,wallThicknessMm:r,densityGcm3:i,wallAreaMm2:a,massPerMetreG:a*i}}function _e(e,t){if(!e||!t)throw Error(`two profiles are required`);let n=(e,t)=>Math.abs(e)<1e-12?null:(t-e)/e*100;return{areaDeltaMm2:t.area-e.area,areaDeltaPct:n(e.area,t.area),perimeterDeltaMm:t.perimeter-e.perimeter,perimeterDeltaPct:n(e.perimeter,t.perimeter),ixDeltaPct:n(e.ix,t.ix),iyDeltaPct:n(e.iy,t.iy),polarDeltaPct:n(e.polarCentroid,t.polarCentroid),widthDeltaMm:t.bounds.width-e.bounds.width,heightDeltaMm:t.bounds.height-e.bounds.height}}function ve(e){let t=[`index,x_mm,y_mm`];return e.points.forEach((e,n)=>t.push([n,e.x.toFixed(6),e.y.toFixed(6)].join(`,`))),t.join(`
`)+`
`}function ye(e){let t=[`0`,`SECTION`,`2`,`ENTITIES`,`0`,`LWPOLYLINE`,`8`,`VELOXIS_TUBE_PROFILE`,`90`,String(e.points.length),`70`,`1`];for(let n of e.points)t.push(`10`,n.x.toFixed(6),`20`,n.y.toFixed(6));return t.push(`0`,`ENDSEC`,`0`,`EOF`),t.join(`
`)+`
`}function be(e,{margin:t=8}={}){let n=e.bounds,r=n.width+t*2,i=n.height+t*2,a=e.points.map(e=>`${(e.x-n.minX+t).toFixed(4)},${(n.maxY-e.y+t).toFixed(4)}`).join(` `);return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r.toFixed(4)} ${i.toFixed(4)}" width="${r.toFixed(4)}mm" height="${i.toFixed(4)}mm"><polyline points="${a}" fill="none" stroke="black" stroke-width="0.25"/><line x1="${t}" y1="${(n.maxY+t).toFixed(4)}" x2="${(r-t).toFixed(4)}" y2="${(n.maxY+t).toFixed(4)}" stroke="gray" stroke-width="0.1"/></svg>\n`}function xe(e,t={}){let n={...e};return delete n.rawPoints,JSON.stringify({schema:`veloxis.tube-profile.export.v1`,generated_at:new Date().toISOString(),meta:t,profile:n},null,2)}function Se(e,t){let n=Number(e);if(!Number.isFinite(n))throw Error(`${t} must be finite`);return n}function Ce(e,t,n=2,r=400){let i=Math.round(Se(e,t));if(i<n||i>r)throw Error(`${t} must be between ${n} and ${r}`);return i}function P(e,t){return{x:t.x-e.x,y:t.y-e.y,z:t.z-e.z}}function we(e,t){return{x:e.x+t.x,y:e.y+t.y,z:e.z+t.z}}function F(e,t){return{x:e.x*t,y:e.y*t,z:e.z*t}}function Te(e,t){return{x:e.y*t.z-e.z*t.y,y:e.z*t.x-e.x*t.z,z:e.x*t.y-e.y*t.x}}function I(e,t){return e.x*t.x+e.y*t.y+e.z*t.z}function Ee(e){return Math.hypot(e.x,e.y,e.z)}function L(e){let t=Ee(e);if(t<1e-12)throw Error(`zero-length vector`);return F(e,1/t)}function R(e,t,n){return .5*Ee(Te(P(e,t),P(e,n)))}function De(e,t){return e.x*t.y-e.y*t.x}function z(e,t=`C2`){let n=Math.max(0,Math.min(1,Se(e,`t`)));if(t===`LINEAR`)return n;if(t===`C1`)return n*n*(3-2*n);if(t===`C2`)return n*n*n*(n*(n*6-15)+10);throw Error(`continuity must be LINEAR, C1 or C2`)}function Oe(e,t,n){let r={x:Math.cos(n),y:Math.sin(n)},i=1/0;for(let n=0;n<e.length;n++){let a={x:e[n].x-t.x,y:e[n].y-t.y},o=e[(n+1)%e.length],s={x:o.x-t.x,y:o.y-t.y},c={x:s.x-a.x,y:s.y-a.y},l=De(r,c);if(Math.abs(l)<1e-12)continue;let u=De(a,c)/l,d=De(a,r)/l;u>=-1e-9&&d>=-1e-9&&d<=1+1e-9&&(i=Math.min(i,Math.max(0,u)))}if(!Number.isFinite(i))throw Error(`profile radial resampling failed`);return i}function ke(e,t=72){let n=Ce(t,`profile point count`,24,360),r=e.centroid&&e.points?e:ue(e.points||e),i=r.points||e.points,a=r.centroid,o=[];for(let e=0;e<n;e++){let t=2*Math.PI*e/n,r=Oe(i,a,t);o.push({x:r*Math.cos(t),y:r*Math.sin(t)})}return o}function Ae(e,t){return e.k75.section_morph.map(n=>{let[r,i,a]=n;return{station:Number(r),authority:`CONTROLLED_REFERENCE`,profile:he({family:`KAMM_NACA`,chord:Number(i),thickness:Number(a),lambda:Number(e.k75.lambda),rotationDeg:0,samples:Math.max(180,t*2)})}})}function je(e,t,n){let r=Ae(e,t);if(!n)return r;let i=Se(n.station,`override station`);if(i<0||i>1)throw Error(`override station must be between 0 and 1`);let a={station:i,authority:n.authorityMatch?`CONTROLLED_REFERENCE`:`DEVELOPMENT_OVERRIDE`,profile:n.profile},o=r.findIndex(e=>Math.abs(e.station-i)<1e-8);return o>=0?r[o]=a:r.push(a),r.sort((e,t)=>e.station-t.station)}function Me(e,t){return e.map(e=>({...e,radial:ke(e.profile,t)}))}function Ne(e,t,n){if(t<=e[0].station)return e[0].radial.map(e=>({...e}));if(t>=e.at(-1).station)return e.at(-1).radial.map(e=>({...e}));for(let r=0;r<e.length-1;r++){let i=e[r],a=e[r+1];if(t>=i.station&&t<=a.station){let e=z((t-i.station)/(a.station-i.station),n);return i.radial.map((t,n)=>({x:t.x+(a.radial[n].x-t.x)*e,y:t.y+(a.radial[n].y-t.y)*e}))}}throw Error(`loft station interpolation failed`)}function Pe(e,t,n,r){if(Math.abs(r)<1e-12)return{normal:e,transverse:t};let i=Math.cos(r),a=Math.sin(r),o=we(F(e,i),F(t,a)),s=we(F(t,i),F(e,-a));if(Math.abs(I(o,n))>1e-7||Math.abs(I(s,n))>1e-7)throw Error(`loft basis rotation lost orthogonality`);return{normal:o,transverse:s}}function Fe({baseline:e,start:t,end:n,continuity:r=`C2`,ringCount:i=41,pointsPerRing:a=72,twistDeg:o=0,override:s=null}){if(!e?.k75?.section_morph)throw Error(`baseline K75 section morph is required`);let c=Ce(i,`ringCount`,3,240),l=Ce(a,`pointsPerRing`,24,240),u={x:Se(t.x,`start.x`),y:Se(t.y,`start.y`),z:Se(t.z,`start.z`)},d={x:Se(n.x,`end.x`),y:Se(n.y,`end.y`),z:Se(n.z,`end.z`)},f=P(u,d),p=Ee(f);if(p<1)throw Error(`loft path must be at least 1 mm`);let m=L(f),h={x:0,y:1,z:0};if(Math.abs(I(m,h))>.98)throw Error(`loft path is too close to transverse Y axis`);let g=L(Te(m,h)),_=Se(o,`twistDeg`)*Math.PI/180,v=Me(je(e,l,s),l),y=[],b=[],x=1/0,S=-1/0,C=1/0,w=-1/0;for(let e=0;e<c;e++){let t=e/(c-1),n=Ne(v,t,r),i=ue(n),a=n.map(e=>({x:e.x-i.centroid.x,y:e.y-i.centroid.y})),o=ue(a);x=Math.min(x,o.area),S=Math.max(S,o.area),C=Math.min(C,o.perimeter),w=Math.max(w,o.perimeter);let s=we(u,F(f,t)),l=Pe(g,h,m,_*z(t,r)),d=[];for(let e of a){let t=we(s,we(F(l.normal,e.x),F(l.transverse,e.y)));d.push(t),y.push(t.x,t.y,t.z)}b.push({station:t,center:s,centroid:{...s},areaMm2:o.area,perimeterMm:o.perimeter,points:d})}let T=[],E=0;for(let e=0;e<c-1;e++)for(let t=0;t<l;t++){let n=(t+1)%l,r=e*l+t,i=e*l+n,a=(e+1)*l+n,o=(e+1)*l+t;T.push(r,i,a,r,a,o);let s=b[e].points[t],c=b[e].points[n],u=b[e+1].points[n],d=b[e+1].points[t];E+=R(s,c,u)+R(s,u,d)}let D=v.some(e=>e.authority===`DEVELOPMENT_OVERRIDE`);return{schema:`veloxis.tube-loft.v1`,family:`K75_MULTI_STATION_LOFT`,status:`DEVELOPMENT_NOT_RELEASED`,continuity:r,continuityOrder:r===`C2`?2:+(r===`C1`),cadContinuityCertified:!1,path:{start:u,end:d,lengthMm:p,tangent:m},ringCount:c,pointsPerRing:l,twistDeg:Number(o),controls:v.map(e=>({station:e.station,authority:e.authority,family:e.profile.family,chordMm:e.profile.chord,thicknessMm:e.profile.thickness,lambda:e.profile.lambda??null})),authorityMatch:!D,developmentOverride:D,sectionEnvelope:{minAreaMm2:x,maxAreaMm2:S,minPerimeterMm:C,maxPerimeterMm:w},surfaceAreaMm2:E,vertices:y,indices:T,rings:b}}function Ie(e){let t=[`# VELOXIS VAEA tube loft`,`o VELOXIS_K75_LOFT`];for(let n=0;n<e.vertices.length;n+=3)t.push(`v ${e.vertices[n].toFixed(6)} ${e.vertices[n+1].toFixed(6)} ${e.vertices[n+2].toFixed(6)}`);for(let n=0;n<e.indices.length;n+=3)t.push(`f ${e.indices[n]+1} ${e.indices[n+1]+1} ${e.indices[n+2]+1}`);return t.join(`
`)+`
`}function Le(e){let t=t=>({x:e.vertices[t*3],y:e.vertices[t*3+1],z:e.vertices[t*3+2]}),n=[`solid VELOXIS_K75_LOFT`];for(let r=0;r<e.indices.length;r+=3){let i=t(e.indices[r]),a=t(e.indices[r+1]),o=t(e.indices[r+2]),s=L(Te(P(i,a),P(i,o)));n.push(`  facet normal ${s.x.toExponential(8)} ${s.y.toExponential(8)} ${s.z.toExponential(8)}`),n.push(`    outer loop`);for(let e of[i,a,o])n.push(`      vertex ${e.x.toFixed(6)} ${e.y.toFixed(6)} ${e.z.toFixed(6)}`);n.push(`    endloop`,`  endfacet`)}return n.push(`endsolid VELOXIS_K75_LOFT`),n.join(`
`)+`
`}function Re(e,t={}){return JSON.stringify({schema:`veloxis.tube-loft.export.v1`,generated_at:new Date().toISOString(),meta:t,loft:{family:e.family,status:e.status,continuity:e.continuity,continuity_order:e.continuityOrder,cad_continuity_certified:e.cadContinuityCertified,authority_match:e.authorityMatch,development_override:e.developmentOverride,path:e.path,ring_count:e.ringCount,points_per_ring:e.pointsPerRing,twist_deg:e.twistDeg,controls:e.controls,section_envelope:e.sectionEnvelope,surface_area_mm2:e.surfaceAreaMm2,vertices_xyz_mm:e.vertices,triangle_indices:e.indices}},null,2)}var ze=e=>Math.max(0,Math.min(1,Number(e))),Be=Object.freeze({DOWN_TUBE:Object.freeze({label:`Down tube`,shortLabel:`DT`,surfaceIds:[`DOWN_TUBE`],authority:`CONTROLLED_K75_SECTION_FAMILY`,sections:null}),TOP_TUBE:Object.freeze({label:`Top tube`,shortLabel:`TT`,surfaceIds:[`TOP_TUBE`],authority:`DEVELOPMENT_SURFACE`,sections:[{station:0,family:`SUPERELLIPSE`,chord:70.4,thickness:22,exponent:2.7,rotationDeg:0},{station:1,family:`SUPERELLIPSE`,chord:80,thickness:25,exponent:2.8,rotationDeg:0}]}),SEAT_TUBE:Object.freeze({label:`Seat tube`,shortLabel:`ST`,surfaceIds:[`SEAT_TUBE`],authority:`DEVELOPMENT_SURFACE`,sections:[{station:0,family:`KAMM_NACA`,chord:84,thickness:28,lambda:.75,exponent:2.5,rotationDeg:0},{station:1,family:`KAMM_NACA`,chord:66,thickness:22,lambda:.75,exponent:2.5,rotationDeg:0}]}),HEAD_TUBE:Object.freeze({label:`Head tube`,shortLabel:`HT`,surfaceIds:[`HEAD_TUBE`],authority:`DEVELOPMENT_SURFACE`,sections:[{station:0,family:`ELLIPSE`,chord:50,thickness:46,lambda:1,exponent:2,rotationDeg:0},{station:1,family:`ELLIPSE`,chord:48,thickness:44,lambda:1,exponent:2,rotationDeg:0}]}),CHAINSTAY:Object.freeze({label:`Chainstay pair`,shortLabel:`CS`,surfaceIds:[`CHAINSTAY_L`,`CHAINSTAY_R`],authority:`DEVELOPMENT_SURFACE`,sections:[{station:0,family:`SUPERELLIPSE`,chord:17,thickness:11,exponent:2.6,rotationDeg:0},{station:1,family:`SUPERELLIPSE`,chord:25,thickness:16,exponent:2.8,rotationDeg:0}]}),SEATSTAY:Object.freeze({label:`Seatstay pair`,shortLabel:`SS`,surfaceIds:[`SEATSTAY_L`,`SEATSTAY_R`],authority:`DEVELOPMENT_SURFACE`,sections:[{station:0,family:`SUPERELLIPSE`,chord:14,thickness:9,exponent:2.5,rotationDeg:0},{station:1,family:`SUPERELLIPSE`,chord:20,thickness:12,exponent:2.7,rotationDeg:0}]}),FORK:Object.freeze({label:`Fork blades`,shortLabel:`FK`,surfaceIds:[`FORK_BLADE_L`,`FORK_BLADE_R`,`FORK_CROWN`],authority:`DEVELOPMENT_SURFACE`,sections:[{station:0,family:`SUPERELLIPSE`,chord:30,thickness:17,exponent:2.7,rotationDeg:0},{station:.6,family:`SUPERELLIPSE`,chord:24,thickness:14,exponent:2.6,rotationDeg:0},{station:1,family:`SUPERELLIPSE`,chord:18,thickness:11,exponent:2.5,rotationDeg:0}]}),SEATPOST:Object.freeze({label:`Seatpost`,shortLabel:`SP`,surfaceIds:[`SEATPOST`],authority:`COMPONENT_ENVELOPE`,sections:[{station:0,family:`ELLIPSE`,chord:27.2,thickness:27.2,lambda:1,exponent:2,rotationDeg:0},{station:1,family:`ELLIPSE`,chord:27.2,thickness:27.2,lambda:1,exponent:2,rotationDeg:0}]})}),Ve=new Map(Object.entries(Be).flatMap(([e,t])=>t.surfaceIds.map(t=>[t,e])));function B(e){let t=String(e||``).toUpperCase();return Be[t]?t:Ve.get(t)||t}function He(e){return Be[B(e)]?.label||String(e||`Frame member`)}function Ue(e,t,n){return Number(e)+(Number(t)-Number(e))*n}function We(e){return{station:ze(e.station),family:e.family||`ELLIPSE`,chord:Number(e.chord),thickness:Number(e.thickness),lambda:Number(e.lambda??.75),exponent:Number(e.exponent??2.5),rotationDeg:Number(e.rotationDeg??0)}}function Ge(e,t,n=`C2`){let r=e.map(We).sort((e,t)=>e.station-t.station),i=ze(t);if(i<=r[0].station)return{...r[0],station:i};if(i>=r.at(-1).station)return{...r.at(-1),station:i};for(let e=0;e<r.length-1;e++){let t=r[e],a=r[e+1];if(i>=t.station&&i<=a.station){let e=(i-t.station)/(a.station-t.station),r=n===`LINEAR`?e:z(e,`C2`);return{station:i,family:e<.5?t.family:a.family,chord:Ue(t.chord,a.chord,r),thickness:Ue(t.thickness,a.thickness,r),lambda:Ue(t.lambda,a.lambda,r),exponent:Ue(t.exponent,a.exponent,r),rotationDeg:Ue(t.rotationDeg,a.rotationDeg,r)}}}throw Error(`member section interpolation failed`)}function Ke(e,t,n){let r=B(e),i=ze(t);if(r===`DOWN_TUBE`){if(!n?.k75?.section_morph?.length)throw Error(`K75 baseline section controls unavailable`);return Ge(n.k75.section_morph.map(e=>({station:Number(e[0]),family:`KAMM_NACA`,chord:Number(e[1]),thickness:Number(e[2]),lambda:Number(n.k75.lambda),exponent:2.5,rotationDeg:0})),i,`LINEAR`)}let a=Be[r];if(!a?.sections)throw Error(`unsupported frame member: `+r);return Ge(a.sections,i)}function qe(e,t=.35){return Object.fromEntries(Object.keys(Be).map(n=>[n,{member:n,station:ze(t),profile:Ke(n,t,e),dirty:!1}]))}function Je(e,t,n){let r=B(t);if(!Be[r])throw Error(`unsupported frame member: `+r);let i=e?.[r]||{},a=n||{},o=a.profile??i.profile;if(!o)throw Error(`member draft profile unavailable: `+r);return{...e||{},[r]:{...i,...a,member:r,station:ze(a.station??i.station??0),profile:{...o}}}}function V(e,t,n){if(!n?.profile)return t.map(e=>({...e}));let r=B(e),i=ze(n.station),a=n.profile,o={station:i,family:a.family,chord:Number(a.chord),thickness:Number(a.thickness),lambda:Number(a.lambda??.75),exponent:Number(a.exponent??2.5),rotationDeg:Number(a.rotationDeg??0),authority:n.authorityMatch?`CONTROLLED_REFERENCE`:`DEVELOPMENT_OVERRIDE`,member:r};return[...t.filter(e=>Math.abs(Number(e.station)-i)>1e-7).map(e=>({...e})),o].sort((e,t)=>e.station-t.station)}function Ye(e,t,n=.02){if(!e||!t||e.family!==t.family)return!1;let r=(e,t,r=n)=>Math.abs(Number(e)-Number(t))<=r;return r(e.chord,t.chord)&&r(e.thickness,t.thickness)&&r(e.lambda??.75,t.lambda??.75,.001)&&r(e.exponent??2.5,t.exponent??2.5,.01)&&r(e.rotationDeg??0,t.rotationDeg??0,.01)}var Xe=e=>Math.max(0,Math.min(1,Number(e))),Ze=(e,t)=>({x:e.x+t.x,y:e.y+t.y,z:e.z+t.z}),Qe=(e,t)=>({x:e.x-t.x,y:e.y-t.y,z:e.z-t.z}),$e=(e,t)=>({x:e.x*t,y:e.y*t,z:e.z*t}),et=e=>Math.hypot(e.x,e.y,e.z),tt=e=>{let t=et(e);if(t<1e-9)throw Error(`zero-length vector`);return $e(e,1/t)},nt=(e,t)=>({x:e.y*t.z-e.z*t.y,y:e.z*t.x-e.x*t.z,z:e.x*t.y-e.y*t.x}),rt=(e,t,n)=>.5*et(nt(Qe(t,e),Qe(n,e)));function it(e,t){let n=Xe(t);if(e.length===2)return Ze(e[0],$e(Qe(e[1],e[0]),n));if(e.length===3){let t=(1-n)*(1-n),r=2*(1-n)*n,i=n*n;return Ze(Ze($e(e[0],t),$e(e[1],r)),$e(e[2],i))}if(e.length===4){let t=(1-n)**3,r=3*(1-n)**2*n,i=3*(1-n)*n*n,a=n**3;return Ze(Ze($e(e[0],t),$e(e[1],r)),Ze($e(e[2],i),$e(e[3],a)))}throw Error(`surface path requires 2-4 control points`)}function at(e,t){let n=Xe(t);if(e.length===2)return tt(Qe(e[1],e[0]));if(e.length===3)return tt(Ze($e(Qe(e[1],e[0]),2*(1-n)),$e(Qe(e[2],e[1]),2*n)));if(e.length===4){let t=$e(Qe(e[1],e[0]),3*(1-n)*(1-n)),r=$e(Qe(e[2],e[1]),6*(1-n)*n),i=$e(Qe(e[3],e[2]),3*n*n);return tt(Ze(Ze(t,r),i))}throw Error(`surface path requires 2-4 control points`)}function ot(e,t=0,n=0){let r=e.map(e=>({...e}));return t&&(r[0]=Ze(r[0],$e(at(e,0),-Number(t)))),n&&(r[r.length-1]=Ze(r.at(-1),$e(at(e,1),Number(n)))),r}function st(e,t){return he({family:e.family||`ELLIPSE`,chord:Number(e.chord),thickness:Number(e.thickness),lambda:Number(e.lambda??.75),exponent:Number(e.exponent??2.5),rotationDeg:Number(e.rotationDeg??0),samples:t})}function ct(e,t){if(!Array.isArray(e)||e.length<2)throw Error(`surface requires at least two section controls`);return e.map(e=>({...e,station:Xe(e.station),radial:ke(st(e,Math.max(160,t*2)),t)})).sort((e,t)=>e.station-t.station)}function lt(e,t,n){if(t<=e[0].station)return e[0].radial.map(e=>({...e}));if(t>=e.at(-1).station)return e.at(-1).radial.map(e=>({...e}));for(let r=0;r<e.length-1;r++){let i=e[r],a=e[r+1];if(t>=i.station&&t<=a.station){let e=z((t-i.station)/(a.station-i.station),n);return i.radial.map((t,n)=>({x:t.x+(a.radial[n].x-t.x)*e,y:t.y+(a.radial[n].y-t.y)*e}))}}throw Error(`section interpolation failed`)}function ut(e){let t=tt(nt(e,Math.abs(e.y)<.88?{x:0,y:1,z:0}:{x:0,y:0,z:1}));return{normal:t,transverse:tt(nt(t,e))}}function dt(e,t,n){let r=Number(n||0)*Math.PI/180;if(Math.abs(r)<1e-12)return e;let i=Math.cos(r),a=Math.sin(r);return{normal:Ze($e(e.normal,i),$e(e.transverse,a)),transverse:Ze($e(e.transverse,i),$e(e.normal,-a)),tangent:t}}function ft({id:e,memberGroup:t=e,path:n,sections:r,continuity:i=`C2`,ringCount:a=21,pointsPerRing:o=48,twistDeg:s=0,authority:c=`DEVELOPMENT_SURFACE`,role:l=`MEMBER_SURFACE`,relatedMembers:u=[]}){let d=Math.max(3,Math.min(160,Math.round(Number(a)))),f=Math.max(24,Math.min(160,Math.round(Number(o)))),p=ct(r,f),m=[],h=[],g=0,_=1/0,v=-1/0;for(let e=0;e<d;e++){let t=e/(d-1),r=it(n,t),a=at(n,t),o=dt(ut(a),a,Number(s||0)*z(t,i)),c=lt(p,t,i),l=ue(c),u=c.map(e=>({x:e.x-l.centroid.x,y:e.y-l.centroid.y})),f=ue(u);_=Math.min(_,f.area),v=Math.max(v,f.area);let g=[];for(let e of u){let t=Ze(r,Ze($e(o.normal,e.x),$e(o.transverse,e.y)));g.push(t),m.push(t.x,t.y,t.z)}h.push({station:t,center:r,tangent:a,points:g,areaMm2:f.area})}let y=[];for(let e=0;e<d-1;e++)for(let t=0;t<f;t++){let n=(t+1)%f,r=e*f+t,i=e*f+n,a=(e+1)*f+n,o=(e+1)*f+t;y.push(r,i,a,r,a,o);let s=h[e].points[t],c=h[e].points[n],l=h[e+1].points[n],u=h[e+1].points[t];g+=rt(s,c,l)+rt(s,l,u)}return{schema:`veloxis.frame-member-surface.v2`,id:e,memberGroup:B(t),role:l,relatedMembers:u.map(B),authority:c,continuity:i,ringCount:d,pointsPerRing:f,path:n,controls:p.map(e=>({station:e.station,family:e.family||`ELLIPSE`,chordMm:Number(e.chord),thicknessMm:Number(e.thickness),lambda:e.lambda??null,exponent:e.exponent??null,rotationDeg:e.rotationDeg??0,authority:e.authority??null})),sectionAreaEnvelopeMm2:{min:_,max:v},surfaceAreaMm2:g,vertices:m,indices:y}}function pt({id:e,center:t,radii:n,relatedMembers:r,stacks:i=12,slices:a=36}){let o=Math.max(6,Math.round(i)),s=Math.max(20,Math.round(a)),c=[],l=[],u=Number(n.x),d=Number(n.y),f=Number(n.z);for(let e=0;e<=o;e++){let n=-Math.PI/2+Math.PI*e/o,r=Math.cos(n),i=Math.sin(n);for(let e=0;e<s;e++){let n=2*Math.PI*e/s,a=Math.cos(n),o=Math.sin(n);c.push(t.x+u*r*a,t.y+d*r*o,t.z+f*i)}}for(let e=0;e<o;e++)for(let t=0;t<s;t++){let n=(t+1)%s,r=e*s+t,i=e*s+n,a=(e+1)*s+n,o=(e+1)*s+t;l.push(r,i,a,r,a,o)}return{schema:`veloxis.frame-member-surface.v2`,id:e,memberGroup:`MONOCOQUE`,role:`JUNCTION_BLEND`,relatedMembers:r.map(B),authority:`DEVELOPMENT_BLEND_ENVELOPE`,continuity:`G2_VISUAL_ENVELOPE`,ringCount:o+1,pointsPerRing:s,path:[t],controls:[],sectionAreaEnvelopeMm2:{min:0,max:0},surfaceAreaMm2:4*Math.PI*((u*d)**1.6+(u*f)**1.6+(d*f)**1.6)**(1/1.6)/3**(1/1.6),vertices:c,indices:l}}function mt(e){return{schema:`veloxis.frame-member-surface.v2`,id:`DOWN_TUBE`,memberGroup:`DOWN_TUBE`,role:`MEMBER_SURFACE`,relatedMembers:[],authority:e.authorityMatch?`CONTROLLED_K75_SURFACE`:`DEVELOPMENT_OVERRIDE`,continuity:e.continuity,ringCount:e.ringCount,pointsPerRing:e.pointsPerRing,path:[e.path.start,e.path.end],controls:e.controls,sectionAreaEnvelopeMm2:{min:e.sectionEnvelope.minAreaMm2,max:e.sectionEnvelope.maxAreaMm2},surfaceAreaMm2:e.surfaceAreaMm2,vertices:e.vertices,indices:e.indices}}function ht(e,t=0){return{x:e.x,y:e.y+t,z:e.z}}function gt(e,t){let n=Be[e].sections;return V(e,n,t?.[e])}function _t({baseline:e,preview:t,downTubeOverride:n=null,memberOverrides:r={},continuity:i=`C2`,downTubeRingCount:a=41,downTubePoints:o=72,downTubeTwistDeg:s=0}){let c=t.nodes,l=[],u=r.DOWN_TUBE||n,d=Fe({baseline:e,start:c.bb,end:c.junction,continuity:i,ringCount:a,pointsPerRing:o,twistDeg:s,override:u});l.push(mt(d)),l.push(ft({id:`TOP_TUBE`,memberGroup:`TOP_TUBE`,path:ot([c.seatTop,c.headTop],18,22),continuity:`C2`,sections:gt(`TOP_TUBE`,r)})),l.push(ft({id:`SEAT_TUBE`,memberGroup:`SEAT_TUBE`,path:ot([c.bb,c.seatTop],20,24),continuity:`C2`,sections:gt(`SEAT_TUBE`,r)})),l.push(ft({id:`HEAD_TUBE`,memberGroup:`HEAD_TUBE`,path:ot([c.headBottom,c.headTop],30,24),continuity:`C2`,sections:gt(`HEAD_TUBE`,r)}));let f=ht(c.rear,-64),p=ht(c.rear,64),m=ht(c.bb,-37),h=ht(c.bb,37),g=ht(c.seatstayAttach,-16),_=ht(c.seatstayAttach,16),v={x:(f.x+m.x)/2,y:-48,z:(f.z+m.z)/2-8},y={x:(p.x+h.x)/2,y:48,z:(p.z+h.z)/2-8},b={x:(f.x+g.x)/2+16,y:-39,z:(f.z+g.z)/2+8},x={x:(p.x+_.x)/2+16,y:39,z:(p.z+_.z)/2+8};for(let[e,t]of[[`CHAINSTAY_L`,[f,v,m]],[`CHAINSTAY_R`,[p,y,h]]])l.push(ft({id:e,memberGroup:`CHAINSTAY`,path:ot(t,10,18),continuity:`C2`,ringCount:25,pointsPerRing:40,sections:gt(`CHAINSTAY`,r)}));for(let[e,t]of[[`SEATSTAY_L`,[f,b,g]],[`SEATSTAY_R`,[p,x,_]]])l.push(ft({id:e,memberGroup:`SEATSTAY`,path:ot(t,10,0),continuity:`C2`,ringCount:25,pointsPerRing:40,sections:gt(`SEATSTAY`,r)}));let S=ht(c.headBottom,-24),C=ht(c.headBottom,24),w=ht(c.forkMid,-36),T=ht(c.forkMid,36),E=ht(c.front,-50),D=ht(c.front,50);for(let[e,t]of[[`FORK_BLADE_L`,[S,w,E]],[`FORK_BLADE_R`,[C,T,D]]])l.push(ft({id:e,memberGroup:`FORK`,path:ot(t,16,12),continuity:`C2`,ringCount:31,pointsPerRing:44,sections:gt(`FORK`,r)}));l.push(ft({id:`FORK_CROWN`,memberGroup:`FORK`,path:ot([S,C],10,10),continuity:`C1`,ringCount:13,pointsPerRing:40,sections:[{station:0,family:`SUPERELLIPSE`,chord:26,thickness:19,exponent:2.8},{station:.5,family:`SUPERELLIPSE`,chord:34,thickness:22,exponent:2.9},{station:1,family:`SUPERELLIPSE`,chord:26,thickness:19,exponent:2.8}]})),l.push(ft({id:`BB_SHELL`,memberGroup:`MONOCOQUE`,path:[ht(c.bb,-42.75),ht(c.bb,42.75)],continuity:`C1`,ringCount:9,pointsPerRing:48,role:`JUNCTION_STRUCTURE`,relatedMembers:[`DOWN_TUBE`,`SEAT_TUBE`,`CHAINSTAY`],sections:[{station:0,family:`ELLIPSE`,chord:48,thickness:48},{station:1,family:`ELLIPSE`,chord:48,thickness:48}]}));let O=tt(Qe(c.seatTop,c.bb));l.push(ft({id:`SEATPOST`,memberGroup:`SEATPOST`,path:[Ze(c.seatTop,$e(O,-95)),Ze(c.seatTop,$e(O,180))],continuity:`C1`,ringCount:17,pointsPerRing:40,authority:`COMPONENT_ENVELOPE`,sections:gt(`SEATPOST`,r)}));let k={x:(c.headBottom.x+c.junction.x)/2,y:(c.headBottom.y+c.junction.y)/2,z:(c.headBottom.z+c.junction.z)/2};for(let e of[{id:`MONOCOQUE_BB_BLEND`,center:c.bb,radii:{x:55,y:48,z:43},relatedMembers:[`DOWN_TUBE`,`SEAT_TUBE`,`CHAINSTAY`]},{id:`MONOCOQUE_SEAT_CLUSTER`,center:c.seatTop,radii:{x:38,y:29,z:40},relatedMembers:[`TOP_TUBE`,`SEAT_TUBE`,`SEATSTAY`]},{id:`MONOCOQUE_DSS_CLUSTER`,center:c.seatstayAttach,radii:{x:29,y:31,z:34},relatedMembers:[`SEAT_TUBE`,`SEATSTAY`]},{id:`MONOCOQUE_HEAD_LOWER`,center:k,radii:{x:46,y:32,z:51},relatedMembers:[`DOWN_TUBE`,`HEAD_TUBE`,`FORK`]},{id:`MONOCOQUE_HEAD_UPPER`,center:c.headTop,radii:{x:39,y:30,z:37},relatedMembers:[`TOP_TUBE`,`HEAD_TUBE`]},{id:`MONOCOQUE_REAR_L`,center:f,radii:{x:22,y:18,z:21},relatedMembers:[`CHAINSTAY`,`SEATSTAY`]},{id:`MONOCOQUE_REAR_R`,center:p,radii:{x:22,y:18,z:21},relatedMembers:[`CHAINSTAY`,`SEATSTAY`]}])l.push(pt(e));return{schema:`veloxis.vaea-frame-surfaces.v2`,status:`DEVELOPMENT_NOT_RELEASED`,authorityNote:`The cyan model is a continuous visual development envelope. Exact monocoque B-rep closure is supplied only by the matching frame/fork/seatpost STEP assembly.`,jointStrategy:`extended member lofts plus overlapping G2 visual junction envelopes`,exactCadSource:`MATCHING_FRAME_FORK_SEATPOST_STEP_REQUIRED`,architecture:{id:`VAEA_DEVELOPMENT_ARCHITECTURE`,authority:`DEVELOPMENT_NOT_RELEASED`,downTube:`K75 / KVF ~3.5:1 controlled station family`,topTube:`3.2:1 aero superellipse development surface`,seatTube:`3.0:1 KVF development surface`,seatstay:`DSS+ dropped-seatstay development architecture`,seatstayDropMm:Number(t.dimensions?.seatstayDropMm||0)},surfaces:l}}var vt=e=>e*Math.PI/180,yt=[{id:`rear`,label:`Rear axle`},{id:`front`,label:`Front axle`},{id:`bb`,label:`BB centre`},{id:`seatTop`,label:`Seat-tube top`},{id:`headTop`,label:`Head-tube top`},{id:`headBottom`,label:`Head-tube lower`},{id:`seatstayAttach`,label:`DSS+ seatstay attach`},{id:`forkMid`,label:`Fork development control`}];function bt(e,t,n){let r=t*t-4*e*n;return r<0?null:[(-t+Math.sqrt(r))/(2*e),(-t-Math.sqrt(r))/(2*e)].filter(e=>Number.isFinite(e)&&e>0).sort((e,t)=>e-t).at(-1)??null}function xt(e,t){let n=t||{};return{x:e.x+Number(n.x||0),y:e.y+Number(n.y||0),z:e.z+Number(n.z||0)}}function St(e,t){let n=t.x-e.x,r=t.y-e.y,i=t.z-e.z,a=Math.hypot(n,r,i);return a<1e-9?{x:0,y:0,z:0}:{x:n/a,y:r/a,z:i/a}}function Ct({size:e,inputs:t}){let n=t.datumOverrides||{},r=311+Number(t.tyre.inflatedHeight),i={x:0,y:0,z:r},a={x:Math.sqrt(Math.max(0,t.chainstay**2-t.bbDrop**2)),y:0,z:r-t.bbDrop},o={x:t.wheelbase,y:0,z:r},s=xt(i,n.rear),c=xt(a,n.bb),l=xt(o,n.front),u=Number(t.headAngleDeg??e.ha),d=vt(u),f=vt(e.sa),p={x:a.x+e.reach,y:0,z:a.z+e.stack},m={x:p.x+e.ht*Math.cos(d),y:0,z:p.z-e.ht*Math.sin(d)},h=xt(p,n.headTop),g=xt(m,n.headBottom),_={x:-Math.cos(f),y:0,z:Math.sin(f)},v=Number(t.seatTubeLength),y=Number(t.seatstay),b;if(Number.isFinite(v)&&v>0)b=v;else if(Number.isFinite(y)&&y>0){let t=a.x-i.x,n=a.y-i.y,r=a.z-i.z,o=bt(1,2*(t*_.x+n*_.y+r*_.z),t*t+n*n+r*r-y*y);b=Number.isFinite(o)&&o>0?o:Number(e.seat_tube||500)}else b=Number(e.seat_tube||500);let x=xt({x:a.x+_.x*b,y:0,z:a.z+_.z*b},n.seatTop),S=Math.max(0,Number(t.seatstayDropMm||0)),C=Math.hypot(x.x-c.x,x.y-c.y,x.z-c.z),w=Math.min(S,Math.max(0,C*.75)),T=St(x,c),E=xt({x:x.x+T.x*w,y:x.y+T.y*w,z:x.z+T.z*w},n.seatstayAttach),D=Math.hypot(E.x-s.x,E.y-s.y,E.z-s.z),O={x:g.x+Number(t.junctionDeltaX||0),y:g.y+Number(t.junctionDeltaY||0),z:g.z+Number(t.junctionDeltaZ||0)},k=vt(-62),A={x:c.x+t.crankLength*Math.cos(k),y:c.y,z:c.z+t.crankLength*Math.sin(k)},j={x:g.x+(l.x-g.x)*.56,y:g.y+(l.y-g.y)*.56,z:g.z+(l.z-g.z)*.56},ee=Number(t.forkOffset)-Number(e.fork_offset),M={x:Math.sin(d),z:-Math.cos(d)},te=xt({x:j.x+M.x*ee*1.4,y:j.y,z:j.z+M.z*ee*1.4},n.forkMid);return{wheelRadius:r,nodes:{rear:s,front:l,bb:c,headTop:h,headBottom:g,seatTop:x,seatstayAttach:E,junction:O,crankEnd:A,forkMid:te},tubes:[{id:`CHAINSTAY`,a:s,b:c,r:8},{id:`SEATSTAY`,a:s,b:E,r:6},{id:`SEAT_TUBE`,a:c,b:x,r:14},{id:`TOP_TUBE`,a:x,b:h,r:13},{id:`DOWN_TUBE`,a:c,b:O,r:18},{id:`HEAD_TUBE`,a:g,b:h,r:19},{id:`FORK_UPPER`,a:g,b:te,r:10},{id:`FORK_LOWER`,a:te,b:l,r:8}],dimensions:{wheelbase:t.wheelbase,bbDrop:t.bbDrop,chainstay:t.chainstay,seatstay:D,seatTubeLength:b,crank:t.crankLength,forkOffset:t.forkOffset,headAngleDeg:u,seatstayDropMm:w,junctionDeltaX:t.junctionDeltaX||0,junctionDeltaY:t.junctionDeltaY||0,junctionDeltaZ:t.junctionDeltaZ||0,datumOverrides:JSON.parse(JSON.stringify(n))}}}var wt={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},Tt={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},Et=1e3,Dt=1001,Ot=1002,kt=1003,At=1004,jt=1005,Mt=1006,Nt=1007,Pt=1008,Ft=1009,It=1010,Lt=1011,Rt=1012,zt=1013,Bt=1014,Vt=1015,Ht=1016,Ut=1017,Wt=1018,Gt=1020,Kt=35902,qt=35899,Jt=1021,Yt=1022,Xt=1023,Zt=1026,Qt=1027,$t=1028,en=1029,tn=1030,nn=1031,rn=1033,an=33776,on=33777,sn=33778,cn=33779,ln=35840,un=35841,dn=35842,fn=35843,pn=36196,mn=37492,hn=37496,gn=37488,_n=37489,vn=37490,yn=37491,bn=37808,xn=37809,Sn=37810,Cn=37811,wn=37812,Tn=37813,En=37814,Dn=37815,On=37816,kn=37817,An=37818,jn=37819,Mn=37820,Nn=37821,Pn=36492,Fn=36494,In=36495,Ln=36283,Rn=36284,zn=36285,Bn=36286,Vn=2300,Hn=2301,Un=2302,Wn=2303,Gn=2400,Kn=2401,qn=2402,Jn=3200,Yn=`srgb`,Xn=`srgb-linear`,Zn=`linear`,Qn=`srgb`,$n=7680,er=35044,tr=2e3;function nr(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function rr(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function ir(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function ar(){let e=ir(`canvas`);return e.style.display=`block`,e}var or={};function sr(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function cr(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function H(...e){e=cr(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function U(...e){e=cr(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function lr(...e){let t=e.join(` `);t in or||(or[t]=!0,H(...e))}function ur(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var dr={0:1,2:6,4:7,3:5,1:0,6:2,7:4,5:3},fr=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},pr=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),mr=1234567,hr=Math.PI/180,gr=180/Math.PI;function _r(){let e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0,r=Math.random()*4294967295|0;return(pr[e&255]+pr[e>>8&255]+pr[e>>16&255]+pr[e>>24&255]+`-`+pr[t&255]+pr[t>>8&255]+`-`+pr[t>>16&15|64]+pr[t>>24&255]+`-`+pr[n&63|128]+pr[n>>8&255]+`-`+pr[n>>16&255]+pr[n>>24&255]+pr[r&255]+pr[r>>8&255]+pr[r>>16&255]+pr[r>>24&255]).toLowerCase()}function vr(e,t,n){return Math.max(t,Math.min(n,e))}function yr(e,t){return(e%t+t)%t}function br(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)}function xr(e,t,n){return e===t?0:(n-e)/(t-e)}function Sr(e,t,n){return(1-n)*e+n*t}function Cr(e,t,n,r){return Sr(e,t,1-Math.exp(-n*r))}function wr(e,t=1){return t-Math.abs(yr(e,t*2)-t)}function Tr(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*(3-2*e))}function Er(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*e*(e*(e*6-15)+10))}function Dr(e,t){return e+Math.floor(Math.random()*(t-e+1))}function Or(e,t){return e+Math.random()*(t-e)}function kr(e){return e*(.5-Math.random())}function Ar(e){e!==void 0&&(mr=e);let t=mr+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function jr(e){return e*hr}function Mr(e){return e*gr}function Nr(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e}function Pr(e){return 2**Math.ceil(Math.log(e)/Math.LN2)}function Fr(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function Ir(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:H(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}}function Lr(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return e/4294967295;case Uint16Array:return e/65535;case Uint8Array:case Uint8ClampedArray:return e/255;case Int32Array:return Math.max(e/2147483647,-1);case Int16Array:return Math.max(e/32767,-1);case Int8Array:return Math.max(e/127,-1);default:throw Error(`THREE.MathUtils: Invalid component type.`)}}function Rr(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return Math.round(e*4294967295);case Uint16Array:return Math.round(e*65535);case Uint8Array:case Uint8ClampedArray:return Math.round(e*255);case Int32Array:return Math.round(e*2147483647);case Int16Array:return Math.round(e*32767);case Int8Array:return Math.round(e*127);default:throw Error(`THREE.MathUtils: Invalid component type.`)}}var zr={DEG2RAD:hr,RAD2DEG:gr,generateUUID:_r,clamp:vr,euclideanModulo:yr,mapLinear:br,inverseLerp:xr,lerp:Sr,damp:Cr,pingpong:wr,smoothstep:Tr,smootherstep:Er,randInt:Dr,randFloat:Or,randFloatSpread:kr,seededRandom:Ar,degToRad:jr,radToDeg:Mr,isPowerOfTwo:Nr,ceilPowerOfTwo:Pr,floorPowerOfTwo:Fr,setQuaternionFromProperEuler:Ir,normalize:Rr,denormalize:Lr},W=class e{static{e.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=vr(this.x,e.x,t.x),this.y=vr(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=vr(this.x,e,t),this.y=vr(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(vr(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(vr(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Br=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:H(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(vr(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},G=class e{static{e.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Hr.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Hr.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=vr(this.x,e.x,t.x),this.y=vr(this.y,e.y,t.y),this.z=vr(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=vr(this.x,e,t),this.y=vr(this.y,e,t),this.z=vr(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(vr(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Vr.copy(this).projectOnVector(e),this.sub(Vr)}reflect(e){return this.sub(Vr.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(vr(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Vr=new G,Hr=new Br,K=class e{static{e.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return lr(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(Ur.makeScale(e,t)),this}rotate(e){return lr(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(Ur.makeRotation(-e)),this}translate(e,t){return lr(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(Ur.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Ur=new K,Wr=new K().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Gr=new K().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Kr(){let e={enabled:!0,workingColorSpace:Xn,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n?e:(this.spaces[t].transfer===`srgb`&&(e.r=Jr(e.r),e.g=Jr(e.g),e.b=Jr(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=Yr(e.r),e.g=Yr(e.g),e.b=Yr(e.b)),e)},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?Zn:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[t].toXYZ).multiply(this.spaces[n].fromXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(t,n){return lr(`ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace().`),e.workingToColorSpace(t,n)},toWorkingColorSpace:function(t,n){return lr(`ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking().`),e.colorSpaceToWorking(t,n)}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[Xn]:{primaries:t,whitePoint:r,transfer:Zn,toXYZ:Wr,fromXYZ:Gr,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:Yn},outputColorSpaceConfig:{drawingBufferColorSpace:Yn}},[Yn]:{primaries:t,whitePoint:r,transfer:Qn,toXYZ:Wr,fromXYZ:Gr,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:Yn}}}),e}var qr=Kr();function Jr(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function Yr(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var Xr,Zr=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Xr===void 0&&(Xr=ir(`canvas`)),Xr.width=e.width,Xr.height=e.height;let t=Xr.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=Xr}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=ir(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=Jr(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(Jr(t[e]/255)*255):t[e]=Jr(t[e]);return{data:t,width:e.width,height:e.height}}return H(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},Qr=0,$r=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Qr++}),this.uuid=_r(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width,t.height,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(ei(r[t].image)):e.push(ei(r[t]))}else e=ei(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function ei(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?Zr.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(H(`Texture: Unable to serialize Texture.`),{})}var ti=0,ni=new G,ri=class e extends fr{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=Dt,i=Dt,a=Mt,o=Pt,s=Xt,c=Ft,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:ti++}),this.uuid=_r(),this.name=``,this.source=new $r(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new W(0,0),this.repeat=new W(1,1),this.center=new W(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new K,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.normalized=!1}get width(){return this.source.getSize(ni).x}get height(){return this.source.getSize(ni).y}get depth(){return this.source.getSize(ni).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){H(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];if(r===void 0){H(`Texture.setValues(): property '${t}' does not exist.`);continue}r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Et:e.x-=Math.floor(e.x);break;case Dt:e.x=e.x<0?0:1;break;case Ot:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case Et:e.y-=Math.floor(e.y);break;case Dt:e.y=e.y<0?0:1;break;case Ot:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};ri.DEFAULT_IMAGE=null,ri.DEFAULT_MAPPING=300,ri.DEFAULT_ANISOTROPY=1;var ii=class e{static{e.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,r=.707106781,i=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(n=.707106781,r=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=vr(this.x,e.x,t.x),this.y=vr(this.y,e.y,t.y),this.z=vr(this.z,e.z,t.z),this.w=vr(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=vr(this.x,e,t),this.y=vr(this.y,e,t),this.z=vr(this.z,e,t),this.w=vr(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(vr(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},ai=class extends fr{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Mt,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new ii(0,0,e,t),this.scissorTest=!1,this.viewport=new ii(0,0,e,t),this.textures=[];let r=new ri({width:e,height:t,depth:n.depth}),i=n.count;for(let e=0;e<i;e++)this.textures[e]=r.clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Mt,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new $r(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},oi=class extends ai{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},si=class extends ri{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=kt,this.minFilter=kt,this.wrapR=Dt,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},ci=class extends ri{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=kt,this.minFilter=kt,this.wrapR=Dt,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},li=class e{static{e.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/ui.setFromMatrixColumn(e,0).length(),i=1/ui.setFromMatrixColumn(e,1).length(),a=1/ui.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(fi,e,pi)}lookAt(e,t,n){let r=this.elements;return gi.subVectors(e,t),gi.lengthSq()===0&&(gi.z=1),gi.normalize(),mi.crossVectors(n,gi),mi.lengthSq()===0&&(Math.abs(n.z)===1?gi.x+=1e-4:gi.z+=1e-4,gi.normalize(),mi.crossVectors(n,gi)),mi.normalize(),hi.crossVectors(gi,mi),r[0]=mi.x,r[4]=hi.x,r[8]=gi.x,r[1]=mi.y,r[5]=hi.y,r[9]=gi.y,r[2]=mi.z,r[6]=hi.z,r[10]=gi.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],ee=r[14],M=r[3],te=r[7],ne=r[11],re=r[15];return i[0]=a*x+o*T+s*k+c*M,i[4]=a*S+o*E+s*A+c*te,i[8]=a*C+o*D+s*j+c*ne,i[12]=a*w+o*O+s*ee+c*re,i[1]=l*x+u*T+d*k+f*M,i[5]=l*S+u*E+d*A+f*te,i[9]=l*C+u*D+d*j+f*ne,i[13]=l*w+u*O+d*ee+f*re,i[2]=p*x+m*T+h*k+g*M,i[6]=p*S+m*E+h*A+g*te,i[10]=p*C+m*D+h*j+g*ne,i[14]=p*w+m*O+h*ee+g*re,i[3]=_*x+v*T+y*k+b*M,i[7]=_*S+v*E+y*A+b*te,i[11]=_*C+v*D+y*j+b*ne,i[15]=_*w+v*O+y*ee+b*re,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=ui.set(r[0],r[1],r[2]).length(),o=ui.set(r[4],r[5],r[6]).length(),s=ui.set(r[8],r[9],r[10]).length();i<0&&(a=-a),di.copy(this);let c=1/a,l=1/o,u=1/s;return di.elements[0]*=c,di.elements[1]*=c,di.elements[2]*=c,di.elements[4]*=l,di.elements[5]*=l,di.elements[6]*=l,di.elements[8]*=u,di.elements[9]*=u,di.elements[10]*=u,t.setFromRotationMatrix(di),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=tr,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=tr,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},ui=new G,di=new li,fi=new G(0,0,0),pi=new G(1,1,1),mi=new G,hi=new G,gi=new G,_i=new li,vi=new Br,yi=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(vr(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-vr(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(vr(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-vr(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(vr(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-vr(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:H(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return _i.makeRotationFromQuaternion(e),this.setFromRotationMatrix(_i,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return vi.setFromEuler(this),this.setFromQuaternion(vi,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};yi.DEFAULT_ORDER=`XYZ`;var bi=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&(1<<e|0))}},xi=0,Si=new G,Ci=new Br,wi=new li,Ti=new G,Ei=new G,Di=new G,Oi=new Br,ki=new G(1,0,0),Ai=new G(0,1,0),ji=new G(0,0,1),Mi={type:`added`},Ni={type:`removed`},Pi={type:`childadded`,child:null},Fi={type:`childremoved`,child:null},Ii=class e extends fr{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:xi++}),this.uuid=_r(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new G,n=new yi,r=new Br,i=new G(1,1,1);function a(){r.setFromEuler(n,!1)}function o(){n.setFromQuaternion(r,void 0,!1)}n._onChange(a),r._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new li},normalMatrix:{value:new K}}),this.matrix=new li,this.matrixWorld=new li,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new bi,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Ci.setFromAxisAngle(e,t),this.quaternion.multiply(Ci),this}rotateOnWorldAxis(e,t){return Ci.setFromAxisAngle(e,t),this.quaternion.premultiply(Ci),this}rotateX(e){return this.rotateOnAxis(ki,e)}rotateY(e){return this.rotateOnAxis(Ai,e)}rotateZ(e){return this.rotateOnAxis(ji,e)}translateOnAxis(e,t){return Si.copy(e).applyQuaternion(this.quaternion),this.position.add(Si.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ki,e)}translateY(e){return this.translateOnAxis(Ai,e)}translateZ(e){return this.translateOnAxis(ji,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(wi.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Ti.copy(e):Ti.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),Ei.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?wi.lookAt(Ei,Ti,this.up):wi.lookAt(Ti,Ei,this.up),this.quaternion.setFromRotationMatrix(wi),r&&(wi.extractRotation(r.matrixWorld),Ci.setFromRotationMatrix(wi),this.quaternion.premultiply(Ci.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(U(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Mi),Pi.child=e,this.dispatchEvent(Pi),Pi.child=null):U(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Ni),Fi.child=e,this.dispatchEvent(Fi),Fi.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),wi.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),wi.multiply(e.parent.matrixWorld)),e.applyMatrix4(wi),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Mi),Pi.child=e,this.dispatchEvent(Pi),Pi.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ei,e,Di),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ei,Oi,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};Ii.DEFAULT_UP=new G(0,1,0),Ii.DEFAULT_MATRIX_AUTO_UPDATE=!0,Ii.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Li=class extends Ii{constructor(){super(),this.isGroup=!0,this.type=`Group`}},Ri={type:`move`},zi=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Li,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Li,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new G,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new G),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Li,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new G,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new G,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.rotation,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n),i!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.rotation,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,n),r===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Ri)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new Li;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Bi={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Vi={h:0,s:0,l:0},Hi={h:0,s:0,l:0};function Ui(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<1/2?t:n<2/3?e+(t-e)*6*(2/3-n):e}var q=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Yn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,qr.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=qr.workingColorSpace){return this.r=e,this.g=t,this.b=n,qr.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=qr.workingColorSpace){if(e=yr(e,1),t=vr(t,0,1),n=vr(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=Ui(i,r,e+1/3),this.g=Ui(i,r,e),this.b=Ui(i,r,e-1/3)}return qr.colorSpaceToWorking(this,r),this}setStyle(e,t=Yn){function n(t){t!==void 0&&parseFloat(t)<1&&H(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseInt(i[1],10))/100,Math.min(100,parseInt(i[2],10))/100,Math.min(100,parseInt(i[3],10))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:H(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);H(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Yn){let n=Bi[e.toLowerCase()];return n===void 0?H(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Jr(e.r),this.g=Jr(e.g),this.b=Jr(e.b),this}copyLinearToSRGB(e){return this.r=Yr(e.r),this.g=Yr(e.g),this.b=Yr(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Yn){return qr.workingToColorSpace(Wi.copy(this),e),Math.round(vr(Wi.r*255,0,255))*65536+Math.round(vr(Wi.g*255,0,255))*256+Math.round(vr(Wi.b*255,0,255))}getHexString(e=Yn){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=qr.workingColorSpace){qr.workingToColorSpace(Wi.copy(this),t);let n=Wi.r,r=Wi.g,i=Wi.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)s=0,c=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=qr.workingColorSpace){return qr.workingToColorSpace(Wi.copy(this),t),e.r=Wi.r,e.g=Wi.g,e.b=Wi.b,e}getStyle(e=Yn){qr.workingToColorSpace(Wi.copy(this),e);let t=Wi.r,n=Wi.g,r=Wi.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(Vi),this.setHSL(Vi.h+e,Vi.s+t,Vi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Vi),e.getHSL(Hi);let n=Sr(Vi.h,Hi.h,t),r=Sr(Vi.s,Hi.s,t),i=Sr(Vi.l,Hi.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Wi=new q;q.NAMES=Bi;var Gi=class extends Ii{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new yi,this.environmentIntensity=1,this.environmentRotation=new yi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Ki=new G,qi=new G,Ji=new G,Yi=new G,Xi=new G,Zi=new G,Qi=new G,$i=new G,ea=new G,ta=new G,na=new ii,ra=new ii,ia=new ii,aa=class e{constructor(e=new G,t=new G,n=new G){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),Ki.subVectors(e,t),r.cross(Ki);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){Ki.subVectors(r,t),qi.subVectors(n,t),Ji.subVectors(e,t);let a=Ki.dot(Ki),o=Ki.dot(qi),s=Ki.dot(Ji),c=qi.dot(qi),l=qi.dot(Ji),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,Yi)!==null&&Yi.x>=0&&Yi.y>=0&&Yi.x+Yi.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,Yi)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,Yi.x),s.addScaledVector(a,Yi.y),s.addScaledVector(o,Yi.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return na.setScalar(0),ra.setScalar(0),ia.setScalar(0),na.fromBufferAttribute(e,t),ra.fromBufferAttribute(e,n),ia.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(na,i.x),a.addScaledVector(ra,i.y),a.addScaledVector(ia,i.z),a}static isFrontFacing(e,t,n,r){return Ki.subVectors(n,t),qi.subVectors(e,t),Ki.cross(qi).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Ki.subVectors(this.c,this.b),qi.subVectors(this.a,this.b),Ki.cross(qi).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;Xi.subVectors(r,n),Zi.subVectors(i,n),$i.subVectors(e,n);let s=Xi.dot($i),c=Zi.dot($i);if(s<=0&&c<=0)return t.copy(n);ea.subVectors(e,r);let l=Xi.dot(ea),u=Zi.dot(ea);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0)return a=s/(s-l),t.copy(n).addScaledVector(Xi,a);ta.subVectors(e,i);let f=Xi.dot(ta),p=Zi.dot(ta);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(Zi,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return Qi.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(Qi,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(Xi,a).addScaledVector(Zi,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},oa=class{constructor(e=new G(1/0,1/0,1/0),t=new G(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(ca.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(ca.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=ca.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,ca):ca.fromBufferAttribute(r,t),ca.applyMatrix4(e.matrixWorld),this.expandByPoint(ca);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),la.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),la.copy(e.boundingBox)),la.applyMatrix4(e.matrixWorld),this.union(la)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,ca),ca.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(ga),_a.subVectors(this.max,ga),ua.subVectors(e.a,ga),da.subVectors(e.b,ga),fa.subVectors(e.c,ga),pa.subVectors(da,ua),ma.subVectors(fa,da),ha.subVectors(ua,fa);let t=[0,-pa.z,pa.y,0,-ma.z,ma.y,0,-ha.z,ha.y,pa.z,0,-pa.x,ma.z,0,-ma.x,ha.z,0,-ha.x,-pa.y,pa.x,0,-ma.y,ma.x,0,-ha.y,ha.x,0];return!ba(t,ua,da,fa,_a)||(t=[1,0,0,0,1,0,0,0,1],!ba(t,ua,da,fa,_a))?!1:(va.crossVectors(pa,ma),t=[va.x,va.y,va.z],ba(t,ua,da,fa,_a))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ca).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(ca).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(sa[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),sa[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),sa[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),sa[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),sa[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),sa[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),sa[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),sa[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(sa),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},sa=[new G,new G,new G,new G,new G,new G,new G,new G],ca=new G,la=new oa,ua=new G,da=new G,fa=new G,pa=new G,ma=new G,ha=new G,ga=new G,_a=new G,va=new G,ya=new G;function ba(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){ya.fromArray(e,a);let o=i.x*Math.abs(ya.x)+i.y*Math.abs(ya.y)+i.z*Math.abs(ya.z),s=t.dot(ya),c=n.dot(ya),l=r.dot(ya);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var xa=new G,Sa=new W,Ca=0,wa=class extends fr{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Ca++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=er,this.updateRanges=[],this.gpuType=Vt,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Sa.fromBufferAttribute(this,t),Sa.applyMatrix3(e),this.setXY(t,Sa.x,Sa.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)xa.fromBufferAttribute(this,t),xa.applyMatrix3(e),this.setXYZ(t,xa.x,xa.y,xa.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)xa.fromBufferAttribute(this,t),xa.applyMatrix4(e),this.setXYZ(t,xa.x,xa.y,xa.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)xa.fromBufferAttribute(this,t),xa.applyNormalMatrix(e),this.setXYZ(t,xa.x,xa.y,xa.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)xa.fromBufferAttribute(this,t),xa.transformDirection(e),this.setXYZ(t,xa.x,xa.y,xa.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=Lr(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=Rr(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=Lr(t,this.array)),t}setX(e,t){return this.normalized&&(t=Rr(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=Lr(t,this.array)),t}setY(e,t){return this.normalized&&(t=Rr(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=Lr(t,this.array)),t}setZ(e,t){return this.normalized&&(t=Rr(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=Lr(t,this.array)),t}setW(e,t){return this.normalized&&(t=Rr(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=Rr(t,this.array),n=Rr(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=Rr(t,this.array),n=Rr(n,this.array),r=Rr(r,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=Rr(t,this.array),n=Rr(n,this.array),r=Rr(r,this.array),i=Rr(i,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}},Ta=class extends wa{constructor(e,t,n){super(new Uint16Array(e),t,n)}},Ea=class extends wa{constructor(e,t,n){super(new Uint32Array(e),t,n)}},Da=class extends wa{constructor(e,t,n){super(new Float32Array(e),t,n)}},Oa=new oa,ka=new G,Aa=new G,ja=class{constructor(e=new G,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?Oa.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;ka.subVectors(e,this.center);let t=ka.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(ka,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Aa.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(ka.copy(e.center).add(Aa)),this.expandByPoint(ka.copy(e.center).sub(Aa))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},Ma=0,Na=new li,Pa=new Ii,Fa=new G,Ia=new oa,La=new oa,Ra=new G,za=class e extends fr{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Ma++}),this.uuid=_r(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(nr(e)?Ea:Ta)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new K().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Na.makeRotationFromQuaternion(e),this.applyMatrix4(Na),this}rotateX(e){return Na.makeRotationX(e),this.applyMatrix4(Na),this}rotateY(e){return Na.makeRotationY(e),this.applyMatrix4(Na),this}rotateZ(e){return Na.makeRotationZ(e),this.applyMatrix4(Na),this}translate(e,t,n){return Na.makeTranslation(e,t,n),this.applyMatrix4(Na),this}scale(e,t,n){return Na.makeScale(e,t,n),this.applyMatrix4(Na),this}lookAt(e){return Pa.lookAt(e),Pa.updateMatrix(),this.applyMatrix4(Pa.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Fa).negate(),this.translate(Fa.x,Fa.y,Fa.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new Da(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&H(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new oa);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){U(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new G(-1/0,-1/0,-1/0),new G(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Ia.setFromBufferAttribute(n),this.morphTargetsRelative?(Ra.addVectors(this.boundingBox.min,Ia.min),this.boundingBox.expandByPoint(Ra),Ra.addVectors(this.boundingBox.max,Ia.max),this.boundingBox.expandByPoint(Ra)):(this.boundingBox.expandByPoint(Ia.min),this.boundingBox.expandByPoint(Ia.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&U(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ja);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){U(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new G,1/0);return}if(e){let n=this.boundingSphere.center;if(Ia.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];La.setFromBufferAttribute(n),this.morphTargetsRelative?(Ra.addVectors(Ia.min,La.min),Ia.expandByPoint(Ra),Ra.addVectors(Ia.max,La.max),Ia.expandByPoint(Ra)):(Ia.expandByPoint(La.min),Ia.expandByPoint(La.max))}Ia.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)Ra.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(Ra));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)Ra.fromBufferAttribute(a,t),o&&(Fa.fromBufferAttribute(e,t),Ra.add(Fa)),r=Math.max(r,n.distanceToSquared(Ra))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&U(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){U(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new wa(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[];for(let e=0;e<n.count;e++)o[e]=new G,s[e]=new G;let c=new G,l=new G,u=new G,d=new W,f=new W,p=new W,m=new G,h=new G;function g(e,t,r){c.fromBufferAttribute(n,e),l.fromBufferAttribute(n,t),u.fromBufferAttribute(n,r),d.fromBufferAttribute(i,e),f.fromBufferAttribute(i,t),p.fromBufferAttribute(i,r),l.sub(c),u.sub(c),f.sub(d),p.sub(d);let a=1/(f.x*p.y-p.x*f.y);isFinite(a)&&(m.copy(l).multiplyScalar(p.y).addScaledVector(u,-f.y).multiplyScalar(a),h.copy(u).multiplyScalar(f.x).addScaledVector(l,-p.x).multiplyScalar(a),o[e].add(m),o[t].add(m),o[r].add(m),s[e].add(h),s[t].add(h),s[r].add(h))}let _=this.groups;_.length===0&&(_=[{start:0,count:e.count}]);for(let t=0,n=_.length;t<n;++t){let n=_[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)g(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let v=new G,y=new G,b=new G,x=new G;function S(e){b.fromBufferAttribute(r,e),x.copy(b);let t=o[e];v.copy(t),v.sub(b.multiplyScalar(b.dot(t))).normalize(),y.crossVectors(x,t);let n=y.dot(s[e])<0?-1:1;a.setXYZW(e,v.x,v.y,v.z,n)}for(let t=0,n=_.length;t<n;++t){let n=_[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)S(e.getX(t+0)),S(e.getX(t+1)),S(e.getX(t+2))}this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new wa(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new G,i=new G,a=new G,o=new G,s=new G,c=new G,l=new G,u=new G;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Ra.fromBufferAttribute(e,t),Ra.normalize(),e.setXYZ(t,Ra.x,Ra.y,Ra.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new wa(a,r,i)}if(this.index===null)return H(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=i[e],o=t(a,r);n.setAttribute(e,o)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=o[e],a=t(n,r);i.push(a)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},Ba=new G,Va=new G,Ha=new K,Ua=class{constructor(e=new G(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=Ba.subVectors(n,t).cross(Va.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(Ba),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||Ha.getNormalMatrix(e),r=this.coplanarPoint(Ba).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},Wa=0,Ga=class extends fr{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Wa++}),this.uuid=_r(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new q(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=$n,this.stencilZFail=$n,this.stencilZPass=$n,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){H(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];if(r===void 0){H(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new q().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessRange=e.iridescenceThicknessRange),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new Ua().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new W().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new W().fromArray(e.clearcoatNormalScale)),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},Ka=new G,qa=new G,Ja=new G,Ya=new G,Xa=class{constructor(e=new G,t=new G(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Ka)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=Ka.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Ka.copy(this.origin).addScaledVector(this.direction,t),Ka.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){qa.copy(e).add(t).multiplyScalar(.5),Ja.copy(t).sub(e).normalize(),Ya.copy(this.origin).sub(qa);let i=e.distanceTo(t)*.5,a=-this.direction.dot(Ja),o=Ya.dot(this.direction),s=-Ya.dot(Ja),c=Ya.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(qa).addScaledVector(Ja,d),f}intersectSphere(e,t){if(e.radius<0)return null;Ka.subVectors(e.center,this.origin);let n=Ka.dot(this.direction),r=Ka.dot(Ka)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,Ka)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,ee,M;if(y>=b&&y>=x?(w=s,D=u,A=p,M=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,ee=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,ee=_)):b>=x?(w=c,D=d,A=m,M=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,ee=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,ee=v)):(w=l,D=f,A=h,M=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,ee=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,ee=g)),w===0)return null;let te=S/w,ne=C/w,re=1/w,ie=T-te*D,ae=E-ne*D,oe=O-te*A,se=k-ne*A,ce=j-te*M,le=ee-ne*M,N=ce*se-le*oe,ue=ie*le-ae*ce,de=oe*ae-se*ie;if(r){if(N<0||ue<0||de<0)return null}else if((N<0||ue<0||de<0)&&(N>0||ue>0||de>0))return null;let fe=N+ue+de;if(fe===0)return null;let pe=re*(N*D+ue*A+de*M);return(fe>0?pe<0:pe>0)?null:this.at(pe/fe,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Za=class extends Ga{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new q(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new yi,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},Qa=new li,$a=new Xa,eo=new ja,to=new G,no=new G,ro=new G,io=new G,ao=new G,oo=new G,so=new G,co=new G,lo=class extends Ii{constructor(e=new za,t=new Za){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){oo.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(ao.fromBufferAttribute(s,e),a?oo.addScaledVector(ao,r):oo.addScaledVector(ao.sub(t),r))}t.add(oo)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),eo.copy(n.boundingSphere),eo.applyMatrix4(i),$a.copy(e.ray).recast(e.near),!(eo.containsPoint($a.origin)===!1&&($a.intersectSphere(eo,to)===null||$a.origin.distanceToSquared(to)>(e.far-e.near)**2))&&(Qa.copy(i).invert(),$a.copy(e.ray).applyMatrix4(Qa),(n.boundingBox===null||$a.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,$a)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);r=fo(this,p,e,n,c,l,u,a,d,f),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);r=fo(this,a,e,n,c,l,u,i,s,f),r&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;r=fo(this,p,e,n,c,l,u,a,s,d),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;r=fo(this,a,e,n,c,l,u,i,o,d),r&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function uo(e,t,n,r,i,a,o,s){let c;if(c=t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s),c===null)return null;co.copy(s),co.applyMatrix4(e.matrixWorld);let l=n.ray.origin.distanceTo(co);return l<n.near||l>n.far?null:{distance:l,point:co.clone(),object:e}}function fo(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,no),e.getVertexPosition(c,ro),e.getVertexPosition(l,io);let u=uo(e,t,n,r,no,ro,io,so);if(u){let e=new G;aa.getBarycoord(so,no,ro,io,e),i&&(u.uv=aa.getInterpolatedAttribute(i,s,c,l,e,new W)),a&&(u.uv1=aa.getInterpolatedAttribute(a,s,c,l,e,new W)),o&&(u.normal=aa.getInterpolatedAttribute(o,s,c,l,e,new G),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new G,materialIndex:0};aa.getNormal(no,ro,io,t.normal),u.face=t,u.barycoord=e}return u}var po=class extends ri{constructor(e=null,t=1,n=1,r,i,a,o,s,c=kt,l=kt,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},mo=new ja,ho=new W(.5,.5),go=new G,_o=class{constructor(e=new Ua,t=new Ua,n=new Ua,r=new Ua,i=new Ua,a=new Ua){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=tr,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),mo.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),mo.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(mo)}intersectsSprite(e){return mo.center.set(0,0,0),mo.radius=.7071067811865476+ho.distanceTo(e.center),mo.applyMatrix4(e.matrixWorld),this.intersectsSphere(mo)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(go.x=r.normal.x>0?e.max.x:e.min.x,go.y=r.normal.y>0?e.max.y:e.min.y,go.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(go)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},vo=class extends Ga{constructor(e){super(),this.isLineBasicMaterial=!0,this.type=`LineBasicMaterial`,this.color=new q(16777215),this.map=null,this.linewidth=1,this.linecap=`round`,this.linejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},yo=new G,bo=new G,xo=new li,So=new Xa,Co=new ja,wo=new G,To=new G,Eo=class extends Ii{constructor(e=new za,t=new vo){super(),this.isLine=!0,this.type=`Line`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let e=1,r=t.count;e<r;e++)yo.fromBufferAttribute(t,e-1),bo.fromBufferAttribute(t,e),n[e]=n[e-1],n[e]+=yo.distanceTo(bo);e.setAttribute(`lineDistance`,new Da(n,1))}else H(`Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Co.copy(n.boundingSphere),Co.applyMatrix4(r),Co.radius+=i,e.ray.intersectsSphere(Co)===!1)return;xo.copy(r).invert(),So.copy(e.ray).applyMatrix4(xo);let o=i/((this.scale.x+this.scale.y+this.scale.z)/3),s=o*o,c=this.isLineSegments?2:1,l=n.index,u=n.attributes.position;if(l!==null){let n=Math.max(0,a.start),r=Math.min(l.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=l.getX(i),r=l.getX(i+1),a=Do(this,e,So,s,n,r,i);a&&t.push(a)}if(this.isLineLoop){let i=l.getX(r-1),a=l.getX(n),o=Do(this,e,So,s,i,a,r-1);o&&t.push(o)}}else{let n=Math.max(0,a.start),r=Math.min(u.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=Do(this,e,So,s,i,i+1,i);n&&t.push(n)}if(this.isLineLoop){let i=Do(this,e,So,s,r-1,n,r-1);i&&t.push(i)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function Do(e,t,n,r,i,a,o){let s=e.geometry.attributes.position;if(yo.fromBufferAttribute(s,i),bo.fromBufferAttribute(s,a),n.distanceSqToSegment(yo,bo,wo,To)>r)return;wo.applyMatrix4(e.matrixWorld);let c=t.ray.origin.distanceTo(wo);if(!(c<t.near||c>t.far))return{distance:c,point:To.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}var Oo=new G,ko=new G,Ao=class extends Eo{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type=`LineSegments`}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let e=0,r=t.count;e<r;e+=2)Oo.fromBufferAttribute(t,e),ko.fromBufferAttribute(t,e+1),n[e]=e===0?0:n[e-1],n[e+1]=n[e]+Oo.distanceTo(ko);e.setAttribute(`lineDistance`,new Da(n,1))}else H(`LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}},jo=class extends ri{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Mo=class extends ri{constructor(e,t,n=Bt,r,i,a,o=kt,s=kt,c,l=Zt,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new $r(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},No=class extends Mo{constructor(e,t=Bt,n=301,r,i,a=kt,o=kt,s,c=Zt){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Po=class extends ri{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Fo=class e extends za{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new Da(c,3)),this.setAttribute(`normal`,new Da(l,3)),this.setAttribute(`uv`,new Da(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new G;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Io=class e extends za{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;_(),a===!1&&(e>0&&v(!0),t>0&&v(!1)),this.setIndex(l),this.setAttribute(`position`,new Da(u,3)),this.setAttribute(`normal`,new Da(d,3)),this.setAttribute(`uv`,new Da(f,2));function _(){let a=new G,_=new G,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v}function v(n){let i=p,a=new W,m=new G,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Lo=class e extends za{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new Da(p,3)),this.setAttribute(`normal`,new Da(m,3)),this.setAttribute(`uv`,new Da(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},Ro=class e extends za{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new G,d=new G,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new Da(p,3)),this.setAttribute(`normal`,new Da(m,3)),this.setAttribute(`uv`,new Da(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},zo=class e extends za{constructor(e=1,t=.4,n=12,r=48,i=Math.PI*2,a=0,o=Math.PI*2){super(),this.type=`TorusGeometry`,this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:r,arc:i,thetaStart:a,thetaLength:o},n=Math.floor(n),r=Math.floor(r);let s=[],c=[],l=[],u=[],d=new G,f=new G,p=new G;for(let s=0;s<=n;s++){let m=a+s/n*o;for(let a=0;a<=r;a++){let o=a/r*i;f.x=(e+t*Math.cos(m))*Math.cos(o),f.y=(e+t*Math.cos(m))*Math.sin(o),f.z=t*Math.sin(m),c.push(f.x,f.y,f.z),d.x=e*Math.cos(o),d.y=e*Math.sin(o),p.subVectors(f,d).normalize(),l.push(p.x,p.y,p.z),u.push(a/r),u.push(s/n)}}for(let e=1;e<=n;e++)for(let t=1;t<=r;t++){let n=(r+1)*e+t-1,i=(r+1)*(e-1)+t-1,a=(r+1)*(e-1)+t,o=(r+1)*e+t;s.push(n,i,o),s.push(i,a,o)}this.setIndex(s),this.setAttribute(`position`,new Da(c,3)),this.setAttribute(`normal`,new Da(l,3)),this.setAttribute(`uv`,new Da(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}},Bo=class extends za{constructor(e=null){if(super(),this.type=`WireframeGeometry`,this.parameters={geometry:e},e!==null){let t=[],n=new Set,r=new G,i=new G;if(e.index!==null){let a=e.attributes.position,o=e.index,s=e.groups;s.length===0&&(s=[{start:0,count:o.count,materialIndex:0}]);for(let e=0,c=s.length;e<c;++e){let c=s[e],l=c.start,u=c.count;for(let e=l,s=l+u;e<s;e+=3)for(let s=0;s<3;s++){let c=o.getX(e+s),l=o.getX(e+(s+1)%3);r.fromBufferAttribute(a,c),i.fromBufferAttribute(a,l),Vo(r,i,n)===!0&&(t.push(r.x,r.y,r.z),t.push(i.x,i.y,i.z))}}}else{let a=e.attributes.position;for(let e=0,o=a.count/3;e<o;e++)for(let o=0;o<3;o++){let s=3*e+o,c=3*e+(o+1)%3;r.fromBufferAttribute(a,s),i.fromBufferAttribute(a,c),Vo(r,i,n)===!0&&(t.push(r.x,r.y,r.z),t.push(i.x,i.y,i.z))}}this.setAttribute(`position`,new Da(t,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}};function Vo(e,t,n){let r=`${e.x},${e.y},${e.z}-${t.x},${t.y},${t.z}`,i=`${t.x},${t.y},${t.z}-${e.x},${e.y},${e.z}`;return n.has(r)===!0||n.has(i)===!0?!1:(n.add(r),n.add(i),!0)}function Ho(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(Wo(i))i.isRenderTargetTexture?(H(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(Wo(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function Uo(e){let t={};for(let n=0;n<e.length;n++){let r=Ho(e[n]);for(let e in r)t[e]=r[e]}return t}function Wo(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function Go(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function Ko(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:qr.workingColorSpace}var qo={clone:Ho,merge:Uo},Jo=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Yo=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Xo=class extends Ga{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Jo,this.fragmentShader=Yo,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Ho(e.uniforms),this.uniformsGroups=Go(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new q().setHex(r.value);break;case`v2`:this.uniforms[n].value=new W().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new G().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new ii().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new K().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new li().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Zo=class extends Xo{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},Qo=class extends Ga{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new q(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new W(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new yi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},$o=class extends Qo{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:``,PHYSICAL:``},this.type=`MeshPhysicalMaterial`,this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new W(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return vr(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(e){this.ior=(1+.4*e)/(1-.4*e)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new q(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new q(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new q(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}copy(e){return super.copy(e),this.defines={STANDARD:``,PHYSICAL:``},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessRange=[...e.iridescenceThicknessRange],this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},es=class extends Ga{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=Jn,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},ts=class extends Ga{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function ns(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function rs(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var is=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];validate_interval:{seek:{let a;linear_scan:{forward_scan:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break forward_scan;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break seek}a=t.length;break linear_scan}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break seek}a=n,n=0;break linear_scan}break validate_interval}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],i=t[n-1],i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},as=class extends is{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Gn,endingEnd:Gn}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case Kn:i=e,o=2*t-n;break;case qn:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case Kn:a=e,s=2*n-t;break;case qn:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},os=class extends is{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},ss=class extends is{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},cs=class extends is{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=ds(n,t,g,y,r);i[p]=ls(x,o,_,b,m)}return i}};function ls(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function us(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function ds(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=ls(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=us(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var fs=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=ns(t,this.TimeBufferType),this.values=ns(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:ns(e.times,Array),values:ns(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),rs(e.settings)&&(n.settings={inTangents:ns(e.settings.inTangents,Array),outTangents:ns(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new ss(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new os(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new as(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new cs(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Vn:t=this.InterpolantFactoryMethodDiscrete;break;case Hn:t=this.InterpolantFactoryMethodLinear;break;case Un:t=this.InterpolantFactoryMethodSmooth;break;case Wn:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return H(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Vn;case this.InterpolantFactoryMethodLinear:return Hn;case this.InterpolantFactoryMethodSmooth:return Un;case this.InterpolantFactoryMethodBezier:return Wn}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;rs(this.settings)&&(ps(this.settings.inTangents,e),ps(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(U(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(U(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){U(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){U(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&rr(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){U(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===Un,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,r=new n(this.name,e,t);return r.createInterpolant=this.createInterpolant,rs(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function ps(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}fs.prototype.ValueTypeName=``,fs.prototype.TimeBufferType=Float32Array,fs.prototype.ValueBufferType=Float32Array,fs.prototype.DefaultInterpolation=Hn;var ms=class extends fs{constructor(e,t,n){super(e,t,n)}};ms.prototype.ValueTypeName=`bool`,ms.prototype.ValueBufferType=Array,ms.prototype.DefaultInterpolation=Vn,ms.prototype.InterpolantFactoryMethodLinear=void 0,ms.prototype.InterpolantFactoryMethodSmooth=void 0;var hs=class extends fs{constructor(e,t,n,r){super(e,t,n,r)}};hs.prototype.ValueTypeName=`color`;var gs=class extends fs{constructor(e,t,n,r){super(e,t,n,r)}};gs.prototype.ValueTypeName=`number`;var _s=class extends is{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)Br.slerpFlat(i,0,a,c-o,a,c,s);return i}},vs=class extends fs{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new _s(this.times,this.values,this.getValueSize(),e)}};vs.prototype.ValueTypeName=`quaternion`,vs.prototype.InterpolantFactoryMethodSmooth=void 0;var ys=class extends fs{constructor(e,t,n){super(e,t,n)}};ys.prototype.ValueTypeName=`string`,ys.prototype.ValueBufferType=Array,ys.prototype.DefaultInterpolation=Vn,ys.prototype.InterpolantFactoryMethodLinear=void 0,ys.prototype.InterpolantFactoryMethodSmooth=void 0;var bs=class extends fs{constructor(e,t,n,r){super(e,t,n,r)}};bs.prototype.ValueTypeName=`vector`;var xs=class extends Ii{constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new q(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Ss=class extends xs{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(Ii.DEFAULT_UP),this.updateMatrix(),this.groundColor=new q(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Cs=new li,ws=new G,Ts=new G,Es=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new W(512,512),this.mapType=Ft,this.map=null,this.mapPass=null,this.matrix=new li,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new _o,this._frameExtents=new W(1,1),this._viewportCount=1,this._viewports=[new ii(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;ws.setFromMatrixPosition(e.matrixWorld),t.position.copy(ws),Ts.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Ts),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){Cs.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Cs,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Cs)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Ds=new G,Os=new Br,ks=new G,As=class extends Ii{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new li,this.projectionMatrix=new li,this.projectionMatrixInverse=new li,this.coordinateSystem=tr,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Ds,Os,ks),ks.x===1&&ks.y===1&&ks.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Ds,Os,ks.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Ds,Os,ks),ks.x===1&&ks.y===1&&ks.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Ds,Os,ks.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},js=new G,Ms=new W,Ns=new W,Ps=class extends As{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=gr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(hr*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return gr*2*Math.atan(Math.tan(hr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){js.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(js.x,js.y).multiplyScalar(-e/js.z),js.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(js.x,js.y).multiplyScalar(-e/js.z)}getViewSize(e,t){return this.getViewBounds(e,Ms,Ns),t.subVectors(Ns,Ms)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(hr*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Fs=class extends As{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Is=class extends Es{constructor(){super(new Fs(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Ls=class extends xs{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(Ii.DEFAULT_UP),this.updateMatrix(),this.target=new Ii,this.shadow=new Is}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},Rs=-90,zs=1,Bs=class extends Ii{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new Ps(Rs,zs,e,t);r.layers=this.layers,this.add(r);let i=new Ps(Rs,zs,e,t);i.layers=this.layers,this.add(i);let a=new Ps(Rs,zs,e,t);a.layers=this.layers,this.add(a);let o=new Ps(Rs,zs,e,t);o.layers=this.layers,this.add(o);let s=new Ps(Rs,zs,e,t);s.layers=this.layers,this.add(s);let c=new Ps(Rs,zs,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.generateMipmaps;n.texture.generateMipmaps=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.generateMipmaps=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},Vs=class extends Ps{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}},Hs=`\\[\\]\\.:\\/`,Us=RegExp(`[\\[\\]\\.:\\/]`,`g`),Ws=`[^\\[\\]\\.:\\/]`,Gs=`[^`+Hs.replace(`\\.`,``)+`]`,Ks=`((?:WC+[\\/:])*)`.replace(`WC`,Ws),qs=`(WCOD+)?`.replace(`WCOD`,Gs),Js=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,Ws),Ys=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,Ws),Xs=RegExp(`^`+Ks+qs+Js+Ys+`$`),Zs=[`material`,`materials`,`bones`,`map`],Qs=class{constructor(e,t,n){let r=n||$s.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},$s=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(Us,``)}static parseTrackName(e){let t=Xs.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);Zs.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){H(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){U(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){U(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){U(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){U(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){U(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){U(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){U(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){let e=n.nodeName;U(`PropertyBinding: Trying to update property for track: `+e+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){U(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){U(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};$s.Composite=Qs,$s.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},$s.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},$s.prototype.GetterByBindingType=[$s.prototype._getValue_direct,$s.prototype._getValue_array,$s.prototype._getValue_arrayElement,$s.prototype._getValue_toArray],$s.prototype.SetterByBindingTypeAndVersioning=[[$s.prototype._setValue_direct,$s.prototype._setValue_direct_setNeedsUpdate,$s.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[$s.prototype._setValue_array,$s.prototype._setValue_array_setNeedsUpdate,$s.prototype._setValue_array_setMatrixWorldNeedsUpdate],[$s.prototype._setValue_arrayElement,$s.prototype._setValue_arrayElement_setNeedsUpdate,$s.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[$s.prototype._setValue_fromArray,$s.prototype._setValue_fromArray_setNeedsUpdate,$s.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var ec=new li,tc=class{constructor(e,t,n=0,r=1/0){this.ray=new Xa(e,t),this.near=n,this.far=r,this.camera=null,this.layers=new bi,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):U(`Raycaster: Unsupported camera type: `+t.type)}setFromXRController(e){return ec.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(ec),this}intersectObject(e,t=!0,n=[]){return rc(e,this,n,t),n.sort(nc),n}intersectObjects(e,t=!0,n=[]){for(let r=0,i=e.length;r<i;r++)rc(e[r],this,n,t);return n.sort(nc),n}};function nc(e,t){return e.distance-t.distance}function rc(e,t,n,r){let i=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(i=!1),i===!0&&r===!0){let r=e.children;for(let e=0,i=r.length;e<i;e++)rc(r[e],t,n,!0)}}var ic=class{constructor(e=1,t=0,n=0){this.radius=e,this.phi=t,this.theta=n}set(e,t,n){return this.radius=e,this.phi=t,this.theta=n,this}copy(e){return this.radius=e.radius,this.phi=e.phi,this.theta=e.theta,this}makeSafe(){let e=1e-6;return this.phi=vr(this.phi,e,Math.PI-e),this}setFromVector3(e){return this.setFromCartesianCoords(e.x,e.y,e.z)}setFromCartesianCoords(e,t,n){return this.radius=Math.sqrt(e*e+t*t+n*n),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(e,n),this.phi=Math.acos(vr(t/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}};(class e{static{e.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}});var ac=class extends Ao{constructor(e=10,t=10,n=4473924,r=8947848){n=new q(n),r=new q(r);let i=t/2,a=e/t,o=e/2,s=[],c=[];for(let e=0,l=0,u=-o;e<=t;e++,u+=a){s.push(-o,0,u,o,0,u),s.push(u,0,-o,u,0,o);let t=e===i?n:r;t.toArray(c,l),l+=3,t.toArray(c,l),l+=3,t.toArray(c,l),l+=3,t.toArray(c,l),l+=3}let l=new za;l.setAttribute(`position`,new Da(s,3)),l.setAttribute(`color`,new Da(c,3));let u=new vo({vertexColors:!0,toneMapped:!1});super(l,u),this.type=`GridHelper`}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}},oc=class extends Ao{constructor(e=1){let t=[0,0,0,e,0,0,0,0,0,0,e,0,0,0,0,0,0,e],n=[1,0,0,1,.6,0,0,1,0,.6,1,0,0,0,1,0,.6,1],r=new za;r.setAttribute(`position`,new Da(t,3)),r.setAttribute(`color`,new Da(n,3));let i=new vo({vertexColors:!0,toneMapped:!1});super(r,i),this.type=`AxesHelper`}setColors(e,t,n){let r=new q,i=this.geometry.attributes.color.array;return r.set(e),r.toArray(i,0),r.toArray(i,3),r.set(t),r.toArray(i,6),r.toArray(i,9),r.set(n),r.toArray(i,12),r.toArray(i,15),this.geometry.attributes.color.needsUpdate=!0,this}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}},sc=class extends fr{constructor(e,t=null){super(),this.object=e,this.domElement=t,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(e){this.domElement!==null&&this.disconnect(),this.domElement=e}disconnect(){}dispose(){}update(){}};function cc(e,t,n,r){let i=lc(r);switch(n){case Jt:return e*t;case $t:return e*t/i.components*i.byteLength;case en:return e*t/i.components*i.byteLength;case tn:return e*t*2/i.components*i.byteLength;case nn:return e*t*2/i.components*i.byteLength;case Yt:return e*t*3/i.components*i.byteLength;case Xt:return e*t*4/i.components*i.byteLength;case rn:return e*t*4/i.components*i.byteLength;case an:case on:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case sn:case cn:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case un:case fn:return Math.max(e,16)*Math.max(t,8)/4;case ln:case dn:return Math.max(e,8)*Math.max(t,8)/2;case pn:case mn:case gn:case _n:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case hn:case vn:case yn:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case bn:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case xn:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case Sn:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case Cn:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case wn:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case Tn:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case En:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case Dn:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case On:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case kn:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case An:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case jn:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Mn:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Nn:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case Pn:case Fn:case In:return Math.ceil(e/4)*Math.ceil(t/4)*16;case Ln:case Rn:return Math.ceil(e/4)*Math.ceil(t/4)*8;case zn:case Bn:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function lc(e){switch(e){case Ft:case It:return{byteLength:1,components:1};case Rt:case Lt:case Ht:return{byteLength:2,components:1};case Ut:case Wt:return{byteLength:2,components:4};case Bt:case zt:case Vt:return{byteLength:4,components:1};case Kt:case qt:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`186`}})),typeof window<`u`&&(window.__THREE__?H(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`186`);function uc(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function dc(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var J={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,cube_uv_reflection_fragment:`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureCubeUV( envMap, envMapRotation * retroVec, roughness );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_CUBE_UV
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#ifdef USE_LIGHT_PROBES_GRID
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		irradiance += getLightProbeGridIrradiance( probeWorldPos, probeWorldNormal );
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#ifdef USE_LIGHT_PROBES_GRID
uniform highp sampler3D probesSH;
uniform vec3 probesMin;
uniform vec3 probesMax;
uniform vec3 probesResolution;
vec3 getLightProbeGridIrradiance( vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 resMinusOne = res - 1.0;
	vec3 probeSpacing = gridRange / resMinusOne;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.0, 1.0 );
	uvw = uvw * resMinusOne / res + 0.5 / res;
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				float radius = shadowRadius * texelSize.x;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float dp = ( shadowCameraNear * ( shadowCameraFar - viewSpaceZ ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp -= shadowBias;
			#else
				float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp += shadowBias;
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			vec2 sample0 = vogelDiskSample( 0, 5, phi );
			vec2 sample1 = vogelDiskSample( 1, 5, phi );
			vec2 sample2 = vogelDiskSample( 2, 5, phi );
			vec2 sample3 = vogelDiskSample( 3, 5, phi );
			vec2 sample4 = vogelDiskSample( 4, 5, phi );
			shadow = (
				texture( shadowMap, vec4( bd3D + ( tangent * sample0.x + bitangent * sample0.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample1.x + bitangent * sample1.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample2.x + bitangent * sample2.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample3.x + bitangent * sample3.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample4.x + bitangent * sample4.y ) * texelSize, dp ) )
			) * 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},Y={common:{diffuse:{value:new q(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new K},alphaMap:{value:null},alphaMapTransform:{value:new K},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new K}},envmap:{envMap:{value:null},envMapRotation:{value:new K},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new K}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new K}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new K},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new K},normalScale:{value:new W(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new K},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new K}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new K}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new K}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new q(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new G},probesMax:{value:new G},probesResolution:{value:new G}},points:{diffuse:{value:new q(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new K},alphaTest:{value:0},uvTransform:{value:new K}},sprite:{diffuse:{value:new q(16777215)},opacity:{value:1},center:{value:new W(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new K},alphaMap:{value:null},alphaMapTransform:{value:new K},alphaTest:{value:0}}},fc={basic:{uniforms:Uo([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.fog]),vertexShader:J.meshbasic_vert,fragmentShader:J.meshbasic_frag},lambert:{uniforms:Uo([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new q(0)},envMapIntensity:{value:1}}]),vertexShader:J.meshlambert_vert,fragmentShader:J.meshlambert_frag},phong:{uniforms:Uo([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new q(0)},specular:{value:new q(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:J.meshphong_vert,fragmentShader:J.meshphong_frag},standard:{uniforms:Uo([Y.common,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.roughnessmap,Y.metalnessmap,Y.fog,Y.lights,{emissive:{value:new q(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag},toon:{uniforms:Uo([Y.common,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.gradientmap,Y.fog,Y.lights,{emissive:{value:new q(0)}}]),vertexShader:J.meshtoon_vert,fragmentShader:J.meshtoon_frag},matcap:{uniforms:Uo([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,{matcap:{value:null}}]),vertexShader:J.meshmatcap_vert,fragmentShader:J.meshmatcap_frag},points:{uniforms:Uo([Y.points,Y.fog]),vertexShader:J.points_vert,fragmentShader:J.points_frag},dashed:{uniforms:Uo([Y.common,Y.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:J.linedashed_vert,fragmentShader:J.linedashed_frag},depth:{uniforms:Uo([Y.common,Y.displacementmap]),vertexShader:J.depth_vert,fragmentShader:J.depth_frag},normal:{uniforms:Uo([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,{opacity:{value:1}}]),vertexShader:J.meshnormal_vert,fragmentShader:J.meshnormal_frag},sprite:{uniforms:Uo([Y.sprite,Y.fog]),vertexShader:J.sprite_vert,fragmentShader:J.sprite_frag},background:{uniforms:{uvTransform:{value:new K},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:J.background_vert,fragmentShader:J.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new K}},vertexShader:J.backgroundCube_vert,fragmentShader:J.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:J.cube_vert,fragmentShader:J.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:J.equirect_vert,fragmentShader:J.equirect_frag},distance:{uniforms:Uo([Y.common,Y.displacementmap,{referencePosition:{value:new G},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:J.distance_vert,fragmentShader:J.distance_frag},shadow:{uniforms:Uo([Y.lights,Y.fog,{color:{value:new q(0)},opacity:{value:1}}]),vertexShader:J.shadow_vert,fragmentShader:J.shadow_frag}};fc.physical={uniforms:Uo([fc.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new K},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new K},clearcoatNormalScale:{value:new W(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new K},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new K},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new K},sheen:{value:0},sheenColor:{value:new q(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new K},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new K},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new K},transmissionSamplerSize:{value:new W},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new K},attenuationDistance:{value:0},attenuationColor:{value:new q(0)},specularColor:{value:new q(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new K},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new K},anisotropyVector:{value:new W},anisotropyMap:{value:null},anisotropyMapTransform:{value:new K}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag};var pc={r:0,b:0,g:0},mc=new li,hc=new K;hc.set(-1,0,0,0,1,0,0,0,1);function gc(e,t,n,r,i,a){let o=new q(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&(i.isCubeTexture||i.mapping===306)?(l===void 0&&(l=new lo(new Fo(1,1,1),new Xo({name:`BackgroundCubeMaterial`,uniforms:Ho(fc.backgroundCube.uniforms),vertexShader:fc.backgroundCube.vertexShader,fragmentShader:fc.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(mc.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isCubeTexture&&i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(hc),l.material.toneMapped=qr.getTransfer(i.colorSpace)!==Qn,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new lo(new Lo(2,2),new Xo({name:`BackgroundMaterial`,uniforms:Ho(fc.background.uniforms),vertexShader:fc.background.vertexShader,fragmentShader:fc.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=qr.getTransfer(i.colorSpace)!==Qn,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(pc,Ko(e)),n.buffers.color.setClear(pc.r,pc.g,pc.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function _c(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.stride,p=s.offset;if(t.isInstancedInterleavedBuffer){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function vc(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function yc(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(H(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.logarithmicDepthBuffer===!0,f=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`);n.reversedDepthBuffer===!0&&f===!1&&H(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function bc(e){let t=this,n=null,r=0,i=!1,a=!1,o=new Ua,s=new K,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var xc=4,Sc=6,Cc=20,wc=256,Tc=new Fs,Ec=new q,Dc=null,Oc=0,kc=0,Ac=!1,jc=new G,Mc=new G,Nc=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=jc}=i;Dc=this._renderer.getRenderTarget(),Oc=this._renderer.getActiveCubeFace(),kc=this._renderer.getActiveMipmapLevel(),Ac=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);let s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(e,n,r,s,o),t>0&&this._blur(s,0,0,t),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Bc(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=zc(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=2**this._lodMax}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(Dc,Oc,kc),this._renderer.xr.enabled=Ac,e.scissorTest=!1,Ic(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Dc=this._renderer.getRenderTarget(),Oc=this._renderer.getActiveCubeFace(),kc=this._renderer.getActiveMipmapLevel(),Ac=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:Mt,minFilter:Mt,generateMipmaps:!1,type:Ht,format:Xt,colorSpace:Xn,depthBuffer:!1},r=Fc(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Fc(e,t,n);let{_lodMax:r}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods}=Pc(r)),this._blurMaterial=Rc(r,e,t),this._ggxMaterial=Lc(r,e,t)}return r}_compileMaterial(e){let t=new lo(new za,e);this._renderer.compile(t,Tc)}_sceneToCubeUV(e,t,n,r,i){let a=new Ps(90,1,t,n),o=[1,-1,1,1,1,1],s=[1,1,1,-1,-1,-1],c=this._renderer,l=c.autoClear,u=c.toneMapping;c.getClearColor(Ec),c.toneMapping=0,c.autoClear=!1,c.state.buffers.depth.getReversed()&&(c.setRenderTarget(r),c.clearDepth(),c.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new lo(new Fo,new Za({name:`PMREM.Background`,side:1,depthWrite:!1,depthTest:!1})));let d=this._backgroundBox,f=d.material,p=!1,m=e.background;m?m.isColor&&(f.color.copy(m),e.background=null,p=!0):(f.color.copy(Ec),p=!0);for(let t=0;t<6;t++){let n=t%3;n===0?(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x+s[t],i.y,i.z)):n===1?(a.up.set(0,0,o[t]),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y+s[t],i.z)):(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y,i.z+s[t]));let l=this._cubeSize;Ic(r,n*l,t>2?l:0,l,l),c.setRenderTarget(r),p&&c.render(d,a),c.render(e,a)}c.toneMapping=u,c.autoClear=l,e.background=m}_textureToCubeUV(e,t){let n=this._renderer,r=e.mapping===301||e.mapping===302;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=Bc()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=zc());let i=r?this._cubemapMaterial:this._equirectMaterial,a=this._lodMeshes[0];a.material=i;let o=i.uniforms;o.envMap.value=e;let s=this._cubeSize;Ic(t,0,0,3*s,2*s),n.setRenderTarget(t),n.render(a,Tc)}_applyPMREM(e){let t=this._renderer,n=t.autoClear;t.autoClear=!1;let r=this._lodMeshes.length;for(let t=1;t<r;t++)this._applyGGXFilter(e,t-1,t);t.autoClear=n}_applyGGXFilter(e,t,n){let r=this._renderer,i=this._pingPongRenderTarget,a=this._ggxMaterial,o=this._lodMeshes[n];o.material=a;let s=a.uniforms,c=n/(this._lodMeshes.length-1),l=t/(this._lodMeshes.length-1),u=Math.sqrt(c*c-l*l)*(c*1.25),{_lodMax:d}=this,f=this._sizeLods[n],p=3*f*(n>d-xc?n-d+xc:0),m=4*(this._cubeSize-f);s.envMap.value=e.texture,s.roughness.value=u,s.mipInt.value=d-t,Ic(i,p,m,3*f,2*f),r.setRenderTarget(i),r.render(o,Tc),s.envMap.value=i.texture,s.roughness.value=0,s.mipInt.value=d-n,Ic(e,p,m,3*f,2*f),r.setRenderTarget(e),r.render(o,Tc)}_blur(e,t,n,r){let i=this._pingPongRenderTarget,a=Math.min(r,Math.PI)/Math.SQRT2;this._blurPass(e,i,t,n,a),this._blurPass(i,e,n,n,a)}_blurPass(e,t,n,r,i){let a=this._renderer,o=this._blurMaterial,s=this._lodMeshes[r];s.material=o;let c=o.uniforms;c.envMap.value=e.texture,c.sigma.value=i,c.mipInt.value=this._lodMax-n;let l=this._sizeLods[r];Ic(t,3*l*(r>this._lodMax-xc?r-this._lodMax+xc:0),4*(this._cubeSize-l),3*l,2*l),a.setRenderTarget(t),a.render(s,Tc)}};function Pc(e){let t=[],n=[],r=e,i=e-xc+1+Sc;for(let e=0;e<i;e++){let e=2**r;t.push(e);let i=1/(e-2),a=-i,o=1+i,s=[a,a,o,a,o,o,a,a,o,o,a,o],c=new Float32Array(108),l=new Float32Array(108);for(let e=0;e<6;e++){let t=e%3*2/3-1,n=e>2?0:-1,r=[t,n,0,t+2/3,n,0,t+2/3,n+1,0,t,n,0,t+2/3,n+1,0,t,n+1,0];c.set(r,18*e);for(let t=0;t<6;t++){let n=s[t*2]*2-1,r=s[t*2+1]*2-1;e===0?Mc.set(1,r,n):e===1?Mc.set(-n,1,-r):e===2?Mc.set(-n,r,1):e===3?Mc.set(-1,r,-n):e===4?Mc.set(-n,-1,r):Mc.set(n,r,-1),Mc.toArray(l,(e*6+t)*3)}}let u=new za;u.setAttribute(`position`,new wa(c,3)),u.setAttribute(`outputDirection`,new wa(l,3)),n.push(new lo(u,null)),r>xc&&r--}return{lodMeshes:n,sizeLods:t}}function Fc(e,t,n){let r=new oi(e,t,n);return r.texture.mapping=306,r.texture.name=`PMREM.cubeUv`,r.scissorTest=!0,r}function Ic(e,t,n,r,i){e.viewport.set(t,n,r,i),e.scissor.set(t,n,r,i)}function Lc(e,t,n){return new Xo({name:`PMREMGGXConvolution`,defines:{GGX_SAMPLES:wc,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:Vc(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float roughness;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359

			// Van der Corput radical inverse
			float radicalInverse_VdC(uint bits) {
				bits = (bits << 16u) | (bits >> 16u);
				bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
				bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
				bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
				bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
				return float(bits) * 2.3283064365386963e-10; // / 0x100000000
			}

			// Hammersley sequence
			vec2 hammersley(uint i, uint N) {
				return vec2(float(i) / float(N), radicalInverse_VdC(i));
			}

			// GGX VNDF importance sampling (Eric Heitz 2018)
			// "Sampling the GGX Distribution of Visible Normals"
			// https://jcgt.org/published/0007/04/01/
			vec3 importanceSampleGGX_VNDF(vec2 Xi, vec3 V, float roughness) {
				float alpha = roughness * roughness;

				// Section 4.1: Orthonormal basis
				vec3 T1 = vec3(1.0, 0.0, 0.0);
				vec3 T2 = cross(V, T1);

				// Section 4.2: Parameterization of projected area
				float r = sqrt(Xi.x);
				float phi = 2.0 * PI * Xi.y;
				float t1 = r * cos(phi);
				float t2 = r * sin(phi);
				float s = 0.5 * (1.0 + V.z);
				t2 = (1.0 - s) * sqrt(1.0 - t1 * t1) + s * t2;

				// Section 4.3: Reprojection onto hemisphere
				vec3 Nh = t1 * T1 + t2 * T2 + sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2)) * V;

				// Section 3.4: Transform back to ellipsoid configuration
				return normalize(vec3(alpha * Nh.x, alpha * Nh.y, max(0.0, Nh.z)));
			}

			void main() {
				vec3 N = normalize(vOutputDirection);
				vec3 V = N; // Assume view direction equals normal for pre-filtering

				vec3 prefilteredColor = vec3(0.0);
				float totalWeight = 0.0;

				// For very low roughness, just sample the environment directly
				if (roughness < 0.001) {
					gl_FragColor = vec4(bilinearCubeUV(envMap, N, mipInt), 1.0);
					return;
				}

				// Tangent space basis for VNDF sampling
				vec3 up = abs(N.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
				vec3 tangent = normalize(cross(up, N));
				vec3 bitangent = cross(N, tangent);

				for(uint i = 0u; i < uint(GGX_SAMPLES); i++) {
					vec2 Xi = hammersley(i, uint(GGX_SAMPLES));

					// For PMREM, V = N, so in tangent space V is always (0, 0, 1)
					vec3 H_tangent = importanceSampleGGX_VNDF(Xi, vec3(0.0, 0.0, 1.0), roughness);

					// Transform H back to world space
					vec3 H = normalize(tangent * H_tangent.x + bitangent * H_tangent.y + N * H_tangent.z);
					vec3 L = normalize(2.0 * dot(V, H) * H - V);

					float NdotL = max(dot(N, L), 0.0);

					if(NdotL > 0.0) {
						// Sample environment at fixed mip level
						// VNDF importance sampling handles the distribution filtering
						vec3 sampleColor = bilinearCubeUV(envMap, L, mipInt);

						// Weight by NdotL for the split-sum approximation
						// VNDF PDF naturally accounts for the visible microfacet distribution
						prefilteredColor += sampleColor * NdotL;
						totalWeight += NdotL;
					}
				}

				if (totalWeight > 0.0) {
					prefilteredColor = prefilteredColor / totalWeight;
				}

				gl_FragColor = vec4(prefilteredColor, 1.0);
			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Rc(e,t,n){return new Xo({name:`SphericalGaussianBlur`,defines:{SAMPLES:Cc,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},sigma:{value:0},mipInt:{value:0}},vertexShader:Vc(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float sigma;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359
			#define GOLDEN_ANGLE 2.39996322973

			void main() {

				if ( sigma == 0.0 ) {

					gl_FragColor = vec4( bilinearCubeUV( envMap, vOutputDirection, mipInt ), 1.0 );
					return;

				}

				vec3 outputDirection = normalize( vOutputDirection );

				vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, outputDirection ) );
				vec3 bitangent = cross( outputDirection, tangent );

				// Truncate the kernel at three standard deviations or at the antipode.
				float thetaMax = min( 3.0 * sigma, PI );
				float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

				vec3 accumColor = vec3( 0.0 );
				float accumWeight = 0.0;

				for ( int i = 0; i < SAMPLES; i ++ ) {

					// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
					float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
					float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
					float phi = float( i ) * GOLDEN_ANGLE;

					vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
					vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

					// Correct the planar sample density to solid angle.
					float weight = sin( theta ) / theta;

					accumColor += weight * bilinearCubeUV( envMap, sampleDirection, mipInt );
					accumWeight += weight;

				}

				gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function zc(){return new Xo({name:`EquirectangularToCubeUV`,uniforms:{envMap:{value:null}},vertexShader:Vc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Bc(){return new Xo({name:`CubemapToCubeUV`,uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Vc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Vc(){return`

		precision mediump float;
		precision mediump int;

		attribute vec3 outputDirection;

		varying vec3 vOutputDirection;

		void main() {

			vOutputDirection = outputDirection;
			gl_Position = vec4( position, 1.0 );

		}
	`}var Hc=class extends oi{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new jo(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Fo(5,5,5),i=new Xo({name:`CubemapFromEquirect`,uniforms:Ho(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new lo(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=Mt),new Bs(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}};function Uc(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new Hc(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new Nc(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new Nc(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function Wc(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&lr(`WebGLRenderer: `+e+` extension not supported.`),t}}}function Gc(e,t,n,r){let i={},a=new WeakMap;function o(e){let s=e.target;s.index!==null&&t.remove(s.index);for(let e in s.attributes)t.remove(s.attributes[e]);s.removeEventListener(`dispose`,o),delete i[s.id];let c=a.get(s);c&&(t.remove(c),a.delete(s)),r.releaseStatesOfGeometry(s),s.isInstancedBufferGeometry===!0&&delete s._maxInstanceCount,n.memory.geometries--}function s(e,t){return i[t.id]===!0?t:(t.addEventListener(`dispose`,o),i[t.id]=!0,n.memory.geometries++,t)}function c(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function l(e){let n=[],r=e.index,i=e.attributes.position,o=0;if(i===void 0)return;if(r!==null){let e=r.array;o=r.version;for(let t=0,r=e.length;t<r;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];n.push(r,i,i,a,a,r)}}else{let e=i.array;o=i.version;for(let t=0,r=e.length/3-1;t<r;t+=3){let e=t+0,r=t+1,i=t+2;n.push(e,r,r,i,i,e)}}let s=new(i.count>=65535?Ea:Ta)(n,1);s.version=o;let c=a.get(e);c&&t.remove(c),a.set(e,s)}function u(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)}return{get:s,update:c,getWireframeAttribute:u}}function Kc(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function qc(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:U(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function Jc(e,t,n){let r=new WeakMap,i=new ii;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new si(h,p,m,u);g.type=Vt,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new W(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function Yc(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var Xc={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Zc(e,t,n,r,i,a){let o=new oi(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=new za;l.setAttribute(`position`,new Da([-1,3,0,-1,-1,0,3,-1,0],3)),l.setAttribute(`uv`,new Da([0,2,0,0,2,0],2));let u=new Zo({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),d=new lo(l,u),f=new Fs(-1,1,1,-1,0,1),p=null,m=null,h=!1,g,_=null,v=[],y=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<v.length;n++){let r=v[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){v=e,y=v.length>0&&v[0].isRenderPass===!0;let t=o.width,n=o.height;v.length>0&&s===null&&(s=new oi(t,n,{type:Ht,depthBuffer:!1,stencilBuffer:!1}),c=new oi(t,n,{type:Ht,depthBuffer:!1,stencilBuffer:!1}));for(let e=0;e<v.length;e++){let r=v[e];r.setSize&&r.setSize(t,n)}},this.begin=function(e,t){if(h||e.toneMapping===0&&v.length===0)return!1;if(_=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return y===!1&&e.setRenderTarget(o),g=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return y},this.end=function(e,t){e.toneMapping=g,h=!0;let n=o,r=s;for(let i=0;i<v.length;i++){let a=v[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(p!==e.outputColorSpace||m!==e.toneMapping){p=e.outputColorSpace,m=e.toneMapping,u.defines={},qr.getTransfer(p)===`srgb`&&(u.defines.SRGB_TRANSFER=``);let t=Xc[m];t&&(u.defines[t]=``),u.needsUpdate=!0}u.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(_),e.render(d,f),_=null,h=!1},this.isCompositing=function(){return h},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l.dispose(),u.dispose()}}var Qc=new ri,$c=new Mo(1,1),el=new si,tl=new ci,nl=new jo,rl=[],il=[],al=new Float32Array(16),ol=new Float32Array(9),sl=new Float32Array(4);function cl(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=rl[i];if(a===void 0&&(a=new Float32Array(i),rl[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function ll(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function ul(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function dl(e,t){let n=il[t];n===void 0&&(n=new Int32Array(t),il[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function fl(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function pl(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ll(n,t))return;e.uniform2fv(this.addr,t),ul(n,t)}}function ml(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(ll(n,t))return;e.uniform3fv(this.addr,t),ul(n,t)}}function hl(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ll(n,t))return;e.uniform4fv(this.addr,t),ul(n,t)}}function gl(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ll(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),ul(n,t)}else{if(ll(n,r))return;sl.set(r),e.uniformMatrix2fv(this.addr,!1,sl),ul(n,r)}}function _l(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ll(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),ul(n,t)}else{if(ll(n,r))return;ol.set(r),e.uniformMatrix3fv(this.addr,!1,ol),ul(n,r)}}function vl(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ll(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),ul(n,t)}else{if(ll(n,r))return;al.set(r),e.uniformMatrix4fv(this.addr,!1,al),ul(n,r)}}function yl(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function bl(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ll(n,t))return;e.uniform2iv(this.addr,t),ul(n,t)}}function xl(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ll(n,t))return;e.uniform3iv(this.addr,t),ul(n,t)}}function Sl(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ll(n,t))return;e.uniform4iv(this.addr,t),ul(n,t)}}function Cl(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function wl(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ll(n,t))return;e.uniform2uiv(this.addr,t),ul(n,t)}}function Tl(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ll(n,t))return;e.uniform3uiv(this.addr,t),ul(n,t)}}function El(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ll(n,t))return;e.uniform4uiv(this.addr,t),ul(n,t)}}function Dl(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;this.type===e.SAMPLER_2D_SHADOW?($c.compareFunction=n.isReversedDepthBuffer()?518:515,a=$c):a=Qc,n.setTexture2D(t||a,i)}function Ol(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||tl,i)}function kl(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTextureCube(t||nl,i)}function Al(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||el,i)}function jl(e){switch(e){case 5126:return fl;case 35664:return pl;case 35665:return ml;case 35666:return hl;case 35674:return gl;case 35675:return _l;case 35676:return vl;case 5124:case 35670:return yl;case 35667:case 35671:return bl;case 35668:case 35672:return xl;case 35669:case 35673:return Sl;case 5125:return Cl;case 36294:return wl;case 36295:return Tl;case 36296:return El;case 35678:case 36198:case 36298:case 36306:case 35682:return Dl;case 35679:case 36299:case 36307:return Ol;case 35680:case 36300:case 36308:case 36293:return kl;case 36289:case 36303:case 36311:case 36292:return Al}}function Ml(e,t){e.uniform1fv(this.addr,t)}function Nl(e,t){let n=cl(t,this.size,2);e.uniform2fv(this.addr,n)}function Pl(e,t){let n=cl(t,this.size,3);e.uniform3fv(this.addr,n)}function Fl(e,t){let n=cl(t,this.size,4);e.uniform4fv(this.addr,n)}function Il(e,t){let n=cl(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function Ll(e,t){let n=cl(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function Rl(e,t){let n=cl(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function zl(e,t){e.uniform1iv(this.addr,t)}function Bl(e,t){e.uniform2iv(this.addr,t)}function Vl(e,t){e.uniform3iv(this.addr,t)}function Hl(e,t){e.uniform4iv(this.addr,t)}function Ul(e,t){e.uniform1uiv(this.addr,t)}function Wl(e,t){e.uniform2uiv(this.addr,t)}function Gl(e,t){e.uniform3uiv(this.addr,t)}function Kl(e,t){e.uniform4uiv(this.addr,t)}function ql(e,t,n){let r=this.cache,i=t.length,a=dl(n,i);ll(r,a)||(e.uniform1iv(this.addr,a),ul(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?$c:Qc;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function Jl(e,t,n){let r=this.cache,i=t.length,a=dl(n,i);ll(r,a)||(e.uniform1iv(this.addr,a),ul(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||tl,a[e])}function Yl(e,t,n){let r=this.cache,i=t.length,a=dl(n,i);ll(r,a)||(e.uniform1iv(this.addr,a),ul(r,a));for(let e=0;e!==i;++e)n.setTextureCube(t[e]||nl,a[e])}function Xl(e,t,n){let r=this.cache,i=t.length,a=dl(n,i);ll(r,a)||(e.uniform1iv(this.addr,a),ul(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||el,a[e])}function Zl(e){switch(e){case 5126:return Ml;case 35664:return Nl;case 35665:return Pl;case 35666:return Fl;case 35674:return Il;case 35675:return Ll;case 35676:return Rl;case 5124:case 35670:return zl;case 35667:case 35671:return Bl;case 35668:case 35672:return Vl;case 35669:case 35673:return Hl;case 5125:return Ul;case 36294:return Wl;case 36295:return Gl;case 36296:return Kl;case 35678:case 36198:case 36298:case 36306:case 35682:return ql;case 35679:case 36299:case 36307:return Jl;case 35680:case 36300:case 36308:case 36293:return Yl;case 36289:case 36303:case 36311:case 36292:return Xl}}var Ql=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=jl(t.type)}},$l=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Zl(t.type)}},eu=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},tu=/(\w+)(\])?(\[|\.)?/g;function nu(e,t){e.seq.push(t),e.map[t.id]=t}function ru(e,t,n){let r=e.name,i=r.length;for(tu.lastIndex=0;;){let a=tu.exec(r),o=tu.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){nu(n,l===void 0?new Ql(s,e,t):new $l(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new eu(s),nu(n,e)),n=e}}}var iu=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);ru(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function au(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var ou=37297,su=0;function cu(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var lu=new K;function uu(e){qr._getMatrix(lu,qr.workingColorSpace,e);let t=`mat3( ${lu.elements.map(e=>e.toFixed(4))} )`;switch(qr.getTransfer(e)){case Zn:return[t,`LinearTransferOETF`];case Qn:return[t,`sRGBTransferOETF`];default:return H(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function du(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+cu(e.getShaderSource(t),r)}return i}function fu(e,t){let n=uu(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,`}`].join(`
`)}var pu={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function mu(e,t){let n=pu[t];return n===void 0?(H(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var hu=new G;function gu(){return qr.getLuminanceCoefficients(hu),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${hu.x.toFixed(4)}, ${hu.y.toFixed(4)}, ${hu.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function _u(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(bu).join(`
`)}function vu(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function yu(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function bu(e){return e!==``}function xu(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Su(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Cu=/^[ \t]*#include +<([\w\d./]+)>/gm;function wu(e){return e.replace(Cu,Eu)}var Tu=new Map;function Eu(e,t){let n=J[t];if(n===void 0){let e=Tu.get(t);if(e!==void 0)n=J[e],H(`WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.`,t,e);else throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`)}return wu(n)}var Du=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Ou(e){return e.replace(Du,ku)}function ku(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function Au(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var ju={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function Mu(e){return ju[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var Nu={301:`ENVMAP_TYPE_CUBE`,302:`ENVMAP_TYPE_CUBE`,306:`ENVMAP_TYPE_CUBE_UV`};function Pu(e){return e.envMap===!1?`ENVMAP_TYPE_CUBE`:Nu[e.envMapMode]||`ENVMAP_TYPE_CUBE`}var Fu={302:`ENVMAP_MODE_REFRACTION`};function Iu(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:Fu[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var Lu={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function Ru(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:Lu[e.combine]||`ENVMAP_BLENDING_NONE`}function zu(e){let t=e.envMapCubeUVHeight;if(t===null)return null;let n=Math.log2(t)-2,r=1/t;return{texelWidth:1/(3*Math.max(2**n,112)),texelHeight:r,maxMip:n}}function Bu(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=Mu(n),l=Pu(n),u=Iu(n),d=Ru(n),f=zu(n),p=_u(n),m=vu(a),h=i.createProgram(),g,_,v=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(bu).join(`
`),g.length>0&&(g+=`
`),_=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(bu).join(`
`),_.length>0&&(_+=`
`)):(g=[Au(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(bu).join(`
`),_=[Au(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,f?`#define CUBEUV_TEXEL_WIDTH `+f.texelWidth:``,f?`#define CUBEUV_TEXEL_HEIGHT `+f.texelHeight:``,f?`#define CUBEUV_MAX_MIP `+f.maxMip+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.numLightProbeGrids>0?`#define USE_LIGHT_PROBES_GRID`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:J.tonemapping_pars_fragment,n.toneMapping===0?``:mu(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,J.colorspace_pars_fragment,fu(`linearToOutputTexel`,n.outputColorSpace),gu(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(bu).join(`
`)),o=wu(o),o=xu(o,n),o=Su(o,n),s=wu(s),s=xu(s,n),s=Su(s,n),o=Ou(o),s=Ou(s),n.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,g=[p,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+g,_=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+_);let y=v+g+o,b=v+_+s,x=au(i,i.VERTEX_SHADER,y),S=au(i,i.FRAGMENT_SHADER,b);i.attachShader(h,x),i.attachShader(h,S),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(h,0,`position`):i.bindAttribLocation(h,0,n.index0AttributeName),i.linkProgram(h);function C(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(h)||``,r=i.getShaderInfoLog(x)||``,a=i.getShaderInfoLog(S)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(h,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,h,x,S);else{let e=du(i,x,`vertex`),n=du(i,S,`fragment`);U(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(h,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):H(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:g},fragmentShader:{log:c,prefix:_}})}i.deleteShader(x),i.deleteShader(S),w=new iu(i,h),T=yu(i,h)}let w;this.getUniforms=function(){return w===void 0&&C(this),w};let T;this.getAttributes=function(){return T===void 0&&C(this),T};let E=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return E===!1&&(E=i.getProgramParameter(h,ou)),E},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(h),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=su++,this.cacheKey=t,this.usedTimes=1,this.program=h,this.vertexShader=x,this.fragmentShader=S,this}var Vu=0,Hu=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Uu(e),t.set(e,n)),n}},Uu=class{constructor(e){this.id=Vu++,this.code=e,this.usedTimes=0}};function Wu(e){return e===1030||e===37490||e===36285}function Gu(e,t,n,r,i,a){let o=new bi,s=new Hu,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f=r.precision,p={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function m(e){return c.add(e),e===0?`uv`:`uv${e}`}function h(i,o,l,u,h,g){let _=u.fog,v=h.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=x&&x.mapping===306?x.image.height:null,C=p[i.type];i.precision!==null&&(f=r.getMaxPrecision(i.precision),f!==i.precision&&H(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,f,`instead.`));let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0;v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3);let D,O,k,A;if(C){let e=fc[C];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),ee=e.state.buffers.depth.getReversed(),M=h.isInstancedMesh===!0,te=h.isBatchedMesh===!0,ne=!!i.map,re=!!i.matcap,ie=!!x,ae=!!i.aoMap,oe=!!i.lightMap,se=!!i.bumpMap&&i.wireframe===!1,ce=!!i.normalMap,le=!!i.displacementMap,N=!!i.emissiveMap,ue=!!i.metalnessMap,de=!!i.roughnessMap,fe=i.anisotropy>0,pe=i.clearcoat>0,me=i.dispersion>0,he=i.retroreflectivity>0,ge=i.iridescence>0,_e=i.sheen>0,ve=i.transmission>0,ye=fe&&!!i.anisotropyMap,be=pe&&!!i.clearcoatMap,xe=pe&&!!i.clearcoatNormalMap,Se=pe&&!!i.clearcoatRoughnessMap,Ce=ge&&!!i.iridescenceMap,P=ge&&!!i.iridescenceThicknessMap,we=_e&&!!i.sheenColorMap,F=_e&&!!i.sheenRoughnessMap,Te=!!i.specularMap,I=!!i.specularColorMap,Ee=!!i.specularIntensityMap,L=ve&&!!i.transmissionMap,R=ve&&!!i.thicknessMap,De=!!i.gradientMap,z=!!i.alphaMap,Oe=i.alphaTest>0,ke=!!i.alphaHash,Ae=!!i.extensions,je=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(je=e.toneMapping);let Me={shaderID:C,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:f,batching:te,batchingColor:te&&h._colorsTexture!==null,instancing:M,instancingColor:M&&h.instanceColor!==null,instancingMorph:M&&h.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:qr.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ne,matcap:re,envMap:ie,envMapMode:ie&&x.mapping,envMapCubeUVHeight:S,aoMap:ae,lightMap:oe,bumpMap:se,normalMap:ce,displacementMap:le,emissiveMap:N,normalMapObjectSpace:ce&&i.normalMapType===1,normalMapTangentSpace:ce&&i.normalMapType===0,packedNormalMap:ce&&i.normalMapType===0&&Wu(i.normalMap.format),metalnessMap:ue,roughnessMap:de,anisotropy:fe,anisotropyMap:ye,clearcoat:pe,clearcoatMap:be,clearcoatNormalMap:xe,clearcoatRoughnessMap:Se,dispersion:me,retroreflection:he,iridescence:ge,iridescenceMap:Ce,iridescenceThicknessMap:P,sheen:_e,sheenColorMap:we,sheenRoughnessMap:F,specularMap:Te,specularColorMap:I,specularIntensityMap:Ee,transmission:ve,transmissionMap:L,thicknessMap:R,gradientMap:De,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:z,alphaTest:Oe,alphaHash:ke,combine:i.combine,mapUv:ne&&m(i.map.channel),aoMapUv:ae&&m(i.aoMap.channel),lightMapUv:oe&&m(i.lightMap.channel),bumpMapUv:se&&m(i.bumpMap.channel),normalMapUv:ce&&m(i.normalMap.channel),displacementMapUv:le&&m(i.displacementMap.channel),emissiveMapUv:N&&m(i.emissiveMap.channel),metalnessMapUv:ue&&m(i.metalnessMap.channel),roughnessMapUv:de&&m(i.roughnessMap.channel),anisotropyMapUv:ye&&m(i.anisotropyMap.channel),clearcoatMapUv:be&&m(i.clearcoatMap.channel),clearcoatNormalMapUv:xe&&m(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Se&&m(i.clearcoatRoughnessMap.channel),iridescenceMapUv:Ce&&m(i.iridescenceMap.channel),iridescenceThicknessMapUv:P&&m(i.iridescenceThicknessMap.channel),sheenColorMapUv:we&&m(i.sheenColorMap.channel),sheenRoughnessMapUv:F&&m(i.sheenRoughnessMap.channel),specularMapUv:Te&&m(i.specularMap.channel),specularColorMapUv:I&&m(i.specularColorMap.channel),specularIntensityMapUv:Ee&&m(i.specularIntensityMap.channel),transmissionMapUv:L&&m(i.transmissionMap.channel),thicknessMapUv:R&&m(i.thicknessMap.channel),alphaMapUv:z&&m(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(ce||fe),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:h.isPoints===!0&&!!v.attributes.uv&&(ne||z),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&ce===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ee,skinning:h.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:g.length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:je,decodeVideoTexture:ne&&i.map.isVideoTexture===!0&&qr.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:N&&i.emissiveMap.isVideoTexture===!0&&qr.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Ae&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Ae&&i.extensions.multiDraw===!0||te)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Me.vertexUv1s=c.has(1),Me.vertexUv2s=c.has(2),Me.vertexUv3s=c.has(3),c.clear(),Me}function g(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(_(n,t),v(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function _(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapCubeUVHeight),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.morphAttributeCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function v(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function y(e){let t=p[e.type],n;if(t){let e=fc[t];n=qo.clone(e.uniforms)}else n=e.uniforms;return n}function b(t,n){let r=u.get(n);return r===void 0?(r=new Bu(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function x(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function S(e){s.remove(e)}function C(){s.dispose()}return{getParameters:h,getProgramCacheKey:g,getUniforms:y,acquireProgram:b,releaseProgram:x,releaseShaderCache:S,programs:l,dispose:C}}function Ku(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function qu(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Ju(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Yu(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||qu),r.length>1&&r.sort(t||Ju),i.length>1&&i.sort(t||Ju)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function Xu(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new Yu,e.set(t,[i])):n>=r.length?(i=new Yu,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function Zu(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new G,color:new q};break;case`SpotLight`:n={position:new G,direction:new G,color:new q,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new G,color:new q,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new G,skyColor:new q,groundColor:new q};break;case`RectAreaLight`:n={color:new q,position:new G,halfWidth:new G,halfHeight:new G}}return e[t.id]=n,n}}}function Qu(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new W};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new W};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new W,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var $u=0;function ed(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function td(e){let t=new Zu,n=Qu(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new G);let i=new G,a=new li,o=new li;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(ed);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Y.LTC_FLOAT_1,r.rectAreaLTC2=Y.LTC_FLOAT_2):(r.rectAreaLTC1=Y.LTC_HALF_1,r.rectAreaLTC2=Y.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=$u++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function nd(e){let t=new td(e),n=[],r=[],i=[];function a(e){d.camera=e,n.length=0,r.length=0,i.length=0}function o(e){n.push(e)}function s(e){r.push(e)}function c(e){i.push(e)}function l(){t.setup(n)}function u(e){t.setupView(n,e)}let d={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:d,setupLights:l,setupLightsView:u,pushLight:o,pushShadow:s,pushLightProbeGrid:c}}function rd(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new nd(e),t.set(n,[a])):r>=i.length?(a=new nd(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var id=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,ad=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,od=[new G(1,0,0),new G(-1,0,0),new G(0,1,0),new G(0,-1,0),new G(0,0,1),new G(0,0,-1)],sd=[new G(0,-1,0),new G(0,-1,0),new G(0,0,1),new G(0,0,-1),new G(0,-1,0),new G(0,-1,0)],cd=new li,ld=new G,ud=new G;function dd(e,t,n){let r=new _o,i=new W,a=new W,o=new ii,s=new es,c=new ts,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new Xo({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new W},radius:{value:4}},vertexShader:id,fragmentShader:ad}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new za;m.setAttribute(`position`,new wa(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new lo(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(H(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){H(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){H(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new oi(i.x,i.y,{format:tn,type:Ht,minFilter:Mt,magFilter:Mt,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new Mo(i.x,i.y,Vt),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=Zt,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=kt,d.map.depthTexture.magFilter=kt}else l.isPointLight?(d.map=new Hc(i.x),d.map.depthTexture=new No(i.x,Bt)):(d.map=new oi(i.x,i.y),d.map.depthTexture=new Mo(i.x,i.y,Bt)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=Zt,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=Mt,d.map.depthTexture.magFilter=Mt):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=kt,d.map.depthTexture.magFilter=kt);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),ld.setFromMatrixPosition(l.matrixWorld),e.position.copy(ld),ud.copy(e.position),ud.add(od[t]),e.up.copy(sd[t]),e.lookAt(ud),e.updateMatrixWorld(),n.makeTranslation(-ld.x,-ld.y,-ld.z),cd.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(cd,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new oi(i.x,i.y,{format:tn,type:Ht}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s){if(n.visible===!1)return;if(n.layers.test(i.layers)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&s===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),c=n.material;if(Array.isArray(c)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=c[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,s);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(c.visible){let t=y(n,c,o,s);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let c=n.children;for(let e=0,t=c.length;e<t;e++)b(c[e],i,a,o,s)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function fd(e,t){function n(){let t=!1,n=new ii,r=null,i=new ii(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ue(e.DEPTH_TEST):de(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=dr[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ue(e.STENCIL_TEST):de(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c=new WeakMap,l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new q(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,ee=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),M=!1,te=0,ne=e.getParameter(e.VERSION);ne.indexOf(`WebGL`)===-1?ne.indexOf(`OpenGL ES`)!==-1&&(te=parseFloat(/^OpenGL ES (\d)/.exec(ne)[1]),M=te>=2):(te=parseFloat(/^WebGL (\d)/.exec(ne)[1]),M=te>=1);let re=null,ie={},ae=e.getParameter(e.SCISSOR_BOX),oe=e.getParameter(e.VIEWPORT),se=new ii().fromArray(ae),ce=new ii().fromArray(oe);function le(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let N={};N[e.TEXTURE_2D]=le(e.TEXTURE_2D,e.TEXTURE_2D,1),N[e.TEXTURE_CUBE_MAP]=le(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),N[e.TEXTURE_2D_ARRAY]=le(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),N[e.TEXTURE_3D]=le(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),ue(e.DEPTH_TEST),o.setFunc(3),ye(!1),be(1),ue(e.CULL_FACE),_e(0);function ue(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function de(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function fe(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function pe(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function me(t){return h!==t&&(e.useProgram(t),h=t,!0)}let he={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};he[103]=e.MIN,he[104]=e.MAX;let ge={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function _e(t,n,r,i,a,o,s,c,l,u){if(t===0){g===!0&&(de(e.BLEND),g=!1);return}if(g===!1&&(ue(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:U(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:U(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:U(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:U(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}return}a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(he[n],he[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(ge[r],ge[i],ge[o],ge[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function ve(t,n){t.side===2?de(e.CULL_FACE):ue(e.CULL_FACE);let r=t.side===1;n&&(r=!r),ye(r),t.blending===1&&t.transparent===!1?_e(0):_e(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),Se(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ue(e.SAMPLE_ALPHA_TO_COVERAGE):de(e.SAMPLE_ALPHA_TO_COVERAGE)}function ye(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function be(t){t===0?de(e.CULL_FACE):(ue(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function xe(t){t!==k&&(M&&e.lineWidth(t),k=t)}function Se(t,n,r){t?(ue(e.POLYGON_OFFSET_FILL),(A!==n||j!==r)&&(A=n,j=r,o.getReversed()&&(n=-n),e.polygonOffset(n,r))):de(e.POLYGON_OFFSET_FILL)}function Ce(t){t?ue(e.SCISSOR_TEST):de(e.SCISSOR_TEST)}function P(t){t===void 0&&(t=e.TEXTURE0+ee-1),re!==t&&(e.activeTexture(t),re=t)}function we(t,n,r){r===void 0&&(r=re===null?e.TEXTURE0+ee-1:re);let i=ie[r];i===void 0&&(i={type:void 0,texture:void 0},ie[r]=i),(i.type!==t||i.texture!==n)&&(re!==r&&(e.activeTexture(r),re=r),e.bindTexture(t,n||N[t]),i.type=t,i.texture=n)}function F(){let t=ie[re];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function Te(){try{e.compressedTexImage2D(...arguments)}catch(e){U(`WebGLState:`,e)}}function I(){try{e.compressedTexImage3D(...arguments)}catch(e){U(`WebGLState:`,e)}}function Ee(){try{e.texSubImage2D(...arguments)}catch(e){U(`WebGLState:`,e)}}function L(){try{e.texSubImage3D(...arguments)}catch(e){U(`WebGLState:`,e)}}function R(){try{e.compressedTexSubImage2D(...arguments)}catch(e){U(`WebGLState:`,e)}}function De(){try{e.compressedTexSubImage3D(...arguments)}catch(e){U(`WebGLState:`,e)}}function z(){try{e.texStorage2D(...arguments)}catch(e){U(`WebGLState:`,e)}}function Oe(){try{e.texStorage3D(...arguments)}catch(e){U(`WebGLState:`,e)}}function ke(){try{e.texImage2D(...arguments)}catch(e){U(`WebGLState:`,e)}}function Ae(){try{e.texImage3D(...arguments)}catch(e){U(`WebGLState:`,e)}}function je(t){return d[t]===void 0?e.getParameter(t):d[t]}function Me(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function Ne(t){se.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),se.copy(t))}function Pe(t){ce.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ce.copy(t))}function Fe(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),r.set(t,i))}function Ie(t,n){let r=l.get(n).get(t);c.get(n)!==r&&(e.uniformBlockBinding(n,r,t.__bindingPointIndex),c.set(n,r))}function Le(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},re=null,ie={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new q(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,se.set(0,0,e.canvas.width,e.canvas.height),ce.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:ue,disable:de,bindFramebuffer:fe,drawBuffers:pe,useProgram:me,setBlending:_e,setMaterial:ve,setFlipSided:ye,setCullFace:be,setLineWidth:xe,setPolygonOffset:Se,setScissorTest:Ce,activeTexture:P,bindTexture:we,unbindTexture:F,compressedTexImage2D:Te,compressedTexImage3D:I,texImage2D:ke,texImage3D:Ae,pixelStorei:Me,getParameter:je,updateUBOMapping:Fe,uniformBlockBinding:Ie,texStorage2D:z,texStorage3D:Oe,texSubImage2D:Ee,texSubImage3D:L,compressedTexSubImage2D:R,compressedTexSubImage3D:De,scissor:Ne,viewport:Pe,reset:Le}}function pd(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new W,u=new WeakMap,d=new Set,f,p=new WeakMap,m=!1;try{m=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function h(e,t){return m?new OffscreenCanvas(e,t):ir(`canvas`)}function g(e,t,n){let r=1,i=Te(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=h(n,a));let o=t?h(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),H(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&H(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function _(e){return e.generateMipmaps}function v(t){e.generateMipmap(t)}function y(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function b(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];H(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||H(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?Zn:qr.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function x(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,H(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function S(e,t){return _(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps!==void 0&&e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function C(e){let t=e.target;t.removeEventListener(`dispose`,C),T(t),t.isVideoTexture&&u.delete(t),t.isHTMLTexture&&d.delete(t)}function w(e){let t=e.target;t.removeEventListener(`dispose`,w),D(t)}function T(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&E(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function E(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function D(t){let n=r.get(t);if(t.depthTexture&&(t.depthTexture.dispose(),r.remove(t.depthTexture)),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let i=t.textures;for(let t=0,n=i.length;t<n;t++){let n=r.get(i[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(i[t])}r.remove(t)}let O=0;function k(){O=0}function A(){return O}function j(e){O=e}function ee(){let e=O;return e>=i.maxTextures&&H(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),O+=1,e}function M(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function te(t,i){let a=r.get(t);if(t.isVideoTexture&&we(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)H(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)H(`WebGLRenderer: Texture marked for update but image is incomplete`);else{de(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function ne(t,i){let a=r.get(t);if(t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version){de(a,t,i);return}t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i)}function re(t,i){let a=r.get(t);if(t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version){de(a,t,i);return}n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function ie(t,i){let a=r.get(t);if(t.isCubeDepthTexture!==!0&&t.version>0&&a.__version!==t.version){fe(a,t,i);return}n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let ae={[Et]:e.REPEAT,[Dt]:e.CLAMP_TO_EDGE,[Ot]:e.MIRRORED_REPEAT},oe={[kt]:e.NEAREST,[At]:e.NEAREST_MIPMAP_NEAREST,[jt]:e.NEAREST_MIPMAP_LINEAR,[Mt]:e.LINEAR,[Nt]:e.LINEAR_MIPMAP_NEAREST,[Pt]:e.LINEAR_MIPMAP_LINEAR},se={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ce(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&H(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,ae[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,ae[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,ae[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,oe[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,oe[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,se[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function le(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,C));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=M(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&E(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function N(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ue(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=N(n.start,r.width,4),c=N(t.start,r.width,4);n.start<=i+1&&a===c&&N(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function de(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=le(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=qr.getPrimaries(qr.workingColorSpace),r=o.colorSpace===``?null:qr.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=g(o.image,!1,i.maxTextureSize);t=F(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=b(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);ce(c,o);let h,y=o.mipmaps,C=o.isVideoTexture!==!0,w=f.__version===void 0||l===!0,T=u.dataReady,E=S(o,t);if(o.isDepthTexture)m=x(o.format===Qt,o.type),w&&(C?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(y.length>0){C&&w&&n.texStorage2D(e.TEXTURE_2D,E,m,y[0].width,y[0].height);for(let t=0,i=y.length;t<i;t++)h=y[t],C?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else C?(w&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&ue(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){C&&w&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,y[0].width,y[0].height,t.depth);for(let i=0,a=y.length;i<a;i++)if(h=y[i],o.format!==1023){if(r!==null){if(C){if(T){if(o.layerUpdates.size>0){let t=cc(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else H(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else C?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{C&&w&&n.texStorage2D(e.TEXTURE_2D,E,m,y[0].width,y[0].height);for(let t=0,i=y.length;t<i;t++)h=y[t],o.format===1023?C?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?H(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):C?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(C){if(w&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(o.layerUpdates.size>0){let i=cc(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)C?(w&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(w){if(C)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(y.length>0){if(C&&w){let t=Te(y[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=y.length;t<i;t++)h=y[t],C?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(C){if(w){let r=Te(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);_(o)&&v(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function fe(t,o,s){if(o.image.length!==6)return;let c=le(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=qr.getPrimaries(qr.workingColorSpace),r=o.colorSpace===``?null:qr.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=g(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=F(o,m[e]);let h=m[0],y=a.convert(o.format,o.colorSpace),x=a.convert(o.type),C=b(o.internalFormat,y,x,o.normalized,o.colorSpace),w=o.isVideoTexture!==!0,T=u.__version===void 0||c===!0,E=l.dataReady,D=S(o,h);ce(e.TEXTURE_CUBE_MAP,o);let O;if(f){w&&T&&n.texStorage2D(e.TEXTURE_CUBE_MAP,D,C,h.width,h.height);for(let t=0;t<6;t++){O=m[t].mipmaps;for(let r=0;r<O.length;r++){let i=O[r];o.format===1023?w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,y,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,C,i.width,i.height,0,y,x,i.data):y===null?H(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):w?E&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,y,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,C,i.width,i.height,0,i.data)}}}else{if(O=o.mipmaps,w&&T){O.length>0&&D++;let t=Te(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,D,C,t.width,t.height)}for(let t=0;t<6;t++)if(p){w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,y,x,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,m[t].width,m[t].height,0,y,x,m[t].data);for(let r=0;r<O.length;r++){let i=O[r].image[t].image;w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,y,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,C,i.width,i.height,0,y,x,i.data)}}else{w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,y,x,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,y,x,m[t]);for(let r=0;r<O.length;r++){let i=O[r];w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,y,x,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,C,y,x,i.image[t])}}}_(o)&&v(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function pe(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=b(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),P(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,Ce(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function me(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=x(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;P(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Ce(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Ce(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=b(o.internalFormat,c,l,o.normalized,o.colorSpace);P(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Ce(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Ce(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function he(t,i,o){let c=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let l=r.get(i.depthTexture);if(l.__renderTarget=i,(!l.__webglTexture||i.depthTexture.image.width!==i.width||i.depthTexture.image.height!==i.height)&&(i.depthTexture.image.width=i.width,i.depthTexture.image.height=i.height,i.depthTexture.needsUpdate=!0),c){if(l.__webglInit===void 0&&(l.__webglInit=!0,i.depthTexture.addEventListener(`dispose`,C)),l.__webglTexture===void 0){l.__webglTexture=e.createTexture(),n.bindTexture(e.TEXTURE_CUBE_MAP,l.__webglTexture),ce(e.TEXTURE_CUBE_MAP,i.depthTexture);let t=a.convert(i.depthTexture.format),r=a.convert(i.depthTexture.type),o;i.depthTexture.format===1026?o=e.DEPTH_COMPONENT24:i.depthTexture.format===1027&&(o=e.DEPTH24_STENCIL8);for(let n=0;n<6;n++)e.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0,o,i.width,i.height,0,t,r,null)}}else te(i.depthTexture,0);let u=l.__webglTexture,d=Ce(i),f=c?e.TEXTURE_CUBE_MAP_POSITIVE_X+o:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)P(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)P(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function ge(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)he(i.__webglFramebuffer[e],t,e);else{let e=t.texture.mipmaps;e&&e.length>0?he(i.__webglFramebuffer[0],t,0):he(i.__webglFramebuffer,t,0)}}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),me(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else{let r=t.texture.mipmaps;if(r&&r.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),me(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}}n.bindFramebuffer(e.FRAMEBUFFER,null)}function _e(t,n,i){let a=r.get(t);n!==void 0&&pe(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&ge(t)}function ve(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,w);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&P(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=b(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=Ce(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),me(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ce(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps&&i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)pe(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else pe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);_(i)&&v(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ce(c,a),pe(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),_(a)&&v(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ce(r,i),i.mipmaps&&i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)pe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else pe(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);_(i)&&v(r),n.unbindTexture()}t.depthBuffer&&ge(t)}function ye(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(_(a)){let t=y(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),v(t),n.unbindTexture()}}}let be=[],xe=[];function Se(t){if(t.samples>0){if(P(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer);let f=t.texture.mipmaps;f&&f.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(be.length=0,xe.length=0,be.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&(be.push(l),xe.push(l),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,xe)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,be))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function Ce(e){return Math.min(i.maxSamples,e.samples)}function P(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function we(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function F(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(qr.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&H(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):U(`WebGLTextures: Unsupported texture color space:`,n)),t}function Te(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=ee,this.resetTextureUnits=k,this.getTextureUnits=A,this.setTextureUnits=j,this.setTexture2D=te,this.setTexture2DArray=ne,this.setTexture3D=re,this.setTextureCube=ie,this.rebindTextures=_e,this.setupRenderTarget=ve,this.updateRenderTargetMipmap=ye,this.updateMultisampleRenderTarget=Se,this.setupDepthRenderbuffer=ge,this.setupFrameBufferTexture=pe,this.useMultisampledRTT=P,this.isReversedDepthBuffer=function(){return n.buffers.depth.getReversed()}}function md(e,t){function n(n,r=``){let i,a=qr.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var hd=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,gd=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,_d=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new Po(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Xo({vertexShader:hd,fragmentShader:gd,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new lo(new Lo(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},vd=class extends fr{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new _d,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new W,C=null,w=null,T=new Ps;T.viewport=new ii;let E=new Ps;E.viewport=new ii;let D=[T,E],O=new Vs,k=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new zi,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new zi,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new zi,b[e]=t),t.getHandSpace()};function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ee(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,ee),r.removeEventListener(`inputsourceschange`,M);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,ce.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&H(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&H(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,ee),r.addEventListener(`inputsourceschange`,M),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?Qt:Zt,a=_.stencil?Gt:Bt);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new oi(d.textureWidth,d.textureHeight,{format:Xt,type:Ft,depthTexture:new Mo(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new oi(f.framebufferWidth,f.framebufferHeight,{format:Xt,type:Ft,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ce.setContext(r),ce.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function M(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}let te=new G,ne=new G;function re(e,t,n){te.setFromMatrixPosition(t.matrixWorld),ne.setFromMatrixPosition(n.matrixWorld);let r=te.distanceTo(ne),i=t.projectionMatrix.elements,a=n.projectionMatrix.elements,o=i[14]/(i[10]-1),s=i[14]/(i[10]+1),c=(i[9]+1)/i[5],l=(i[9]-1)/i[5],u=(i[8]-1)/i[0],d=(a[8]+1)/a[0],f=o*u,p=o*d,m=r/(-u+d),h=m*-u;if(t.matrixWorld.decompose(e.position,e.quaternion,e.scale),e.translateX(h),e.translateZ(m),e.matrixWorld.compose(e.position,e.quaternion,e.scale),e.matrixWorldInverse.copy(e.matrixWorld).invert(),i[10]===-1)e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse);else{let t=o+m,n=s+m,i=f-h,a=p+(r-h),u=c*s/n*t,d=l*s/n*t;e.projectionMatrix.makePerspective(i,a,u,d,t,n),e.projectionMatrixInverse.copy(e.projectionMatrix).invert()}}function ie(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;ie(O,i);for(let e=0;e<a.length;e++)ie(a[e],i);a.length===2?re(O,T,E):O.projectionMatrix.copy(T.projectionMatrix),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),ae(e,O,i)};function ae(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=gr*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let oe=null;function se(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new Ps,o.layers.enable(n),o.viewport=new ii,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new Po,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}oe&&oe(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let ce=new uc;ce.setAnimationLoop(se),this.setAnimationLoop=function(e){oe=e},this.dispose=function(){}}},yd=new li,bd=new K;bd.set(-1,0,0,0,1,0,0,0,1);function xd(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,Ko(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(yd.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(bd),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessRange[0],e.iridescenceThicknessMaximum.value=t.iridescenceThicknessRange[1],t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function Sd(e,t,n,r){let i={},a={},o=[],s=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(e,t){let n=t.program;r.uniformBlockBinding(e,n)}function l(e,n){let o=i[e.id];o===void 0&&(g(e),o=u(e),i[e.id]=o,e.addEventListener(`dispose`,v));let s=n.program;r.updateUBOMapping(e,s);let c=t.render.frame;a[e.id]!==c&&(f(e),a[e.id]=c)}function u(t){let n=d();t.__bindingPointIndex=n;let r=e.createBuffer(),i=t.__size,a=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,r),e.bufferData(e.UNIFORM_BUFFER,i,a),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,n,r),r}function d(){for(let e=0;e<s;e++)if(o.indexOf(e)===-1)return o.push(e),e;return U(`WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached.`),0}function f(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)p(t[n],e,n,a);else p(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function p(t,n,r,i){if(h(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=_(i);m(i,t.__data,e),typeof i!=`number`&&typeof i!=`boolean`&&!i.isMatrix3&&!ArrayBuffer.isView(i)&&(e+=a.storage/Float32Array.BYTES_PER_ELEMENT)}}else m(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function m(e,t,n){typeof e==`number`||typeof e==`boolean`?t[0]=e:e.isMatrix3?(t[0]=e.elements[0],t[1]=e.elements[1],t[2]=e.elements[2],t[3]=0,t[4]=e.elements[3],t[5]=e.elements[4],t[6]=e.elements[5],t[7]=0,t[8]=e.elements[6],t[9]=e.elements[7],t[10]=e.elements[8],t[11]=0):ArrayBuffer.isView(e)?t.set(new e.constructor(e.buffer,e.byteOffset,t.length)):e.toArray(t,n)}function h(e,t,n,r){let i=e.value,a=t+`_`+n;if(r[a]===void 0)return r[a]=typeof i==`number`||typeof i==`boolean`?i:ArrayBuffer.isView(i)?i.slice():i.clone(),!0;{let e=r[a];if(typeof i==`number`||typeof i==`boolean`){if(e!==i)return r[a]=i,!0}else if(ArrayBuffer.isView(i))return!0;else if(e.equals(i)===!1)return e.copy(i),!0}return!1}function g(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let e=0,t=r.length;e<t;e++){let t=r[e],i=Array.isArray(t.value)?t.value:[t.value];for(let e=0,r=i.length;e<r;e++){let r=i[e],a=_(r),o=n%16,s=o%a.boundary,c=o+s;n+=s,c!==0&&16-c<a.storage&&(n+=16-c),t.__data=new Float32Array(a.storage/Float32Array.BYTES_PER_ELEMENT),t.__offset=n,n+=a.storage}}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function _(e){let t={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(t.boundary=4,t.storage=4):e.isVector2?(t.boundary=8,t.storage=8):e.isVector3||e.isColor?(t.boundary=16,t.storage=12):e.isVector4?(t.boundary=16,t.storage=16):e.isMatrix3?(t.boundary=48,t.storage=48):e.isMatrix4?(t.boundary=64,t.storage=64):e.isTexture?H(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(t.boundary=16,t.storage=e.byteLength):H(`WebGLRenderer: Unsupported uniform value type.`,e),t}function v(t){let n=t.target;n.removeEventListener(`dispose`,v);let r=o.indexOf(n.__bindingPointIndex);o.splice(r,1),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function y(){for(let t in i)e.deleteBuffer(i[t]);o=[],i={},a={}}return{bind:c,update:l,dispose:y}}var Cd=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),wd=null;function Td(){return wd===null&&(wd=new po(Cd,16,16,tn,Ht),wd.name=`DFG_LUT`,wd.minFilter=Mt,wd.magFilter=Mt,wd.wrapS=Dt,wd.wrapT=Dt,wd.generateMipmaps=!1,wd.needsUpdate=!0),wd}var Ed=class{constructor(e={}){let{canvas:t=ar(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=Ft}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([rn,nn,en]),g=new Set([Ft,Bt,Rt,Gt,Ut,Wt]),_=new Uint32Array(4),v=new Int32Array(4),y=new G,b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=Yn;let j=0,ee=0,M=null,te=-1,ne=null,re=new ii,ie=new ii,ae=null,oe=new q(0),se=0,ce=t.width,le=t.height,N=1,ue=null,de=null,fe=new ii(0,0,ce,le),pe=new ii(0,0,ce,le),me=!1,he=new _o,ge=!1,_e=!1,ve=new li,ye=new G,be=new ii,xe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Se=!1;function Ce(){return M===null?N:1}let P=n;function we(e,n){return t.getContext(e,n)}let F,Te,I,Ee,L,R,De,z,Oe,ke,Ae,je,Me,Ne,Pe,Fe,Ie,Le,Re,ze,Be,Ve,B;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r186`),t.addEventListener(`webglcontextlost`,We,!1),t.addEventListener(`webglcontextrestored`,Ge,!1),t.addEventListener(`webglcontextcreationerror`,Ke,!1),P===null){let t=`webgl2`;if(P=we(t,e),P===null)throw we(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}He()}catch(e){throw t.removeEventListener(`webglcontextlost`,We,!1),t.removeEventListener(`webglcontextrestored`,Ge,!1),t.removeEventListener(`webglcontextcreationerror`,Ke,!1),U(`WebGLRenderer: `+e.message),e}function He(){F=new Wc(P),F.init(),Be=new md(P,F),Te=new yc(P,F,e,Be),I=new fd(P,F),Te.reversedDepthBuffer&&d&&I.buffers.depth.setReversed(!0),O=P.createFramebuffer(),k=P.createFramebuffer(),A=P.createFramebuffer(),Ee=new qc(P),L=new Ku,R=new pd(P,F,I,L,Te,Be,Ee),De=new Uc(T),z=new dc(P),Ve=new _c(P,z),Oe=new Gc(P,z,Ee,Ve),ke=new Yc(P,Oe,z,Ve,Ee),Le=new Jc(P,Te,R),Pe=new bc(L),Ae=new Gu(T,De,F,Te,Ve,Pe),je=new xd(T,L),Me=new Xu,Ne=new rd(F),Ie=new gc(T,De,I,ke,p,s),Fe=new dd(T,ke,Te),B=new Sd(P,Ee,Te,I),Re=new vc(P,F,Ee),ze=new Kc(P,F,Ee),Ee.programs=Ae.programs,T.capabilities=Te,T.extensions=F,T.properties=L,T.renderLists=Me,T.shadowMap=Fe,T.state=I,T.info=Ee}m!==1009&&(w=new Zc(m,t.width,t.height,o,r,i));let Ue=new vd(T,P);this.xr=Ue,this.getContext=function(){return P},this.getContextAttributes=function(){return P.getContextAttributes()},this.forceContextLoss=function(){let e=F.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=F.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return N},this.setPixelRatio=function(e){e!==void 0&&(N=e,this.setSize(ce,le,!1))},this.getSize=function(e){return e.set(ce,le)},this.setSize=function(e,n,r=!0){if(Ue.isPresenting){H(`WebGLRenderer: Can't change size while VR device is presenting.`);return}ce=e,le=n,t.width=Math.floor(e*N),t.height=Math.floor(n*N),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.getDrawingBufferSize=function(e){return e.set(ce*N,le*N).floor()},this.setDrawingBufferSize=function(e,n,r){ce=e,le=n,N=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009){U(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);return}if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){H(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])},this.getCurrentViewport=function(e){return e.copy(re)},this.getViewport=function(e){return e.copy(fe)},this.setViewport=function(e,t,n,r){e.isVector4?fe.set(e.x,e.y,e.z,e.w):fe.set(e,t,n,r),I.viewport(re.copy(fe).multiplyScalar(N).round())},this.getScissor=function(e){return e.copy(pe)},this.setScissor=function(e,t,n,r){e.isVector4?pe.set(e.x,e.y,e.z,e.w):pe.set(e,t,n,r),I.scissor(ie.copy(pe).multiplyScalar(N).round())},this.getScissorTest=function(){return me},this.setScissorTest=function(e){I.setScissorTest(me=e)},this.setOpaqueSort=function(e){ue=e},this.setTransparentSort=function(e){de=e},this.getClearColor=function(e){return e.copy(Ie.getClearColor())},this.setClearColor=function(){Ie.setClearColor(...arguments)},this.getClearAlpha=function(){return Ie.getClearAlpha()},this.setClearAlpha=function(){Ie.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(M!==null){let t=M.texture.format;e=h.has(t)}if(e){let e=M.texture.type,t=g.has(e),n=Ie.getClearColor(),r=Ie.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,P.clearBufferuiv(P.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,P.clearBufferiv(P.COLOR,0,v))}else r|=P.COLOR_BUFFER_BIT}t&&(r|=P.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=P.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&P.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,We,!1),t.removeEventListener(`webglcontextrestored`,Ge,!1),t.removeEventListener(`webglcontextcreationerror`,Ke,!1),Ie.dispose(),Me.dispose(),Ne.dispose(),L.dispose(),De.dispose(),ke.dispose(),Ve.dispose(),B.dispose(),Ae.dispose(),Ue.dispose(),Ue.removeEventListener(`sessionstart`,Qe),Ue.removeEventListener(`sessionend`,$e),et.stop()};function We(e){e.preventDefault(),sr(`WebGLRenderer: Context Lost.`),E=!0}function Ge(){sr(`WebGLRenderer: Context Restored.`),E=!1;let e=Ee.autoReset,t=Fe.enabled,n=Fe.autoUpdate,r=Fe.needsUpdate,i=Fe.type;He(),Ee.autoReset=e,Fe.enabled=t,Fe.autoUpdate=n,Fe.needsUpdate=r,Fe.type=i}function Ke(e){U(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function qe(e){let t=e.target;t.removeEventListener(`dispose`,qe),Je(t)}function Je(e){V(e),L.remove(e)}function V(e){let t=L.get(e).programs;t!==void 0&&(t.forEach(function(e){Ae.releaseProgram(e)}),e.isShaderMaterial&&Ae.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=xe);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=ut(e,t,n,r,i);I.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=Oe.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Ve.setup(i,r,s,n,c);let h,g=Re;if(c!==null&&(h=z.get(c),g=ze,g.setIndex(h)),i.isMesh)r.wireframe===!0?(I.setLineWidth(r.wireframeLinewidth*Ce()),g.setMode(P.LINES)):g.setMode(P.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),I.setLineWidth(e*Ce()),i.isLineSegments?g.setMode(P.LINES):i.isLineLoop?g.setMode(P.LINE_LOOP):g.setMode(P.LINE_STRIP)}else i.isPoints?g.setMode(P.POINTS):i.isSprite&&g.setMode(P.TRIANGLES);if(i.isBatchedMesh){if(F.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?z.get(c).bytesPerElement:1,o=L.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(P,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function Ye(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),ge===!0&&Pe.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,ot(e,t,r),e.side=0,e.needsUpdate=!0,ot(e,t,r),e.side=2):ot(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=Ne.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),_e=this.localClippingEnabled,ge=Pe.init(this.clippingPlanes,_e),ge===!0&&Pe.setGlobalState(this.clippingPlanes,t),D!==null&&Fe.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];Ye(o,n,t,e),r.add(o)}else Ye(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){if(r.forEach(function(e){let t=L.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0){t(e);return}setTimeout(n,10)}F.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let Xe=null;function Ze(e){Xe&&Xe(e)}function Qe(){et.stop()}function $e(){et.start()}let et=new uc;et.setAnimationLoop(Ze),typeof self<`u`&&et.setContext(self),this.setAnimationLoop=function(e){Xe=e,Ue.setAnimationLoop(e),e===null?et.stop():et.start()},Ue.addEventListener(`sessionstart`,Qe),Ue.addEventListener(`sessionend`,$e),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){U(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=Ue.enabled===!0&&Ue.isPresenting===!0,r=w!==null&&(M===null||n)&&w.begin(T,M);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),Ue.enabled===!0&&Ue.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(Ue.cameraAutoUpdate===!0&&Ue.updateCamera(t),t=Ue.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,M),x=Ne.get(e,C.length),x.init(t),x.state.textureUnits=R.getTextureUnits(),C.push(x),ve.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),he.setFromProjectionMatrix(ve,tr,t.reversedDepth),_e=this.localClippingEnabled,ge=Pe.init(this.clippingPlanes,_e),b=Me.get(e,S.length),b.init(),S.push(b),Ue.enabled===!0&&Ue.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&tt(e,t,-1/0,T.sortObjects)}tt(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(ue,de),Se=Ue.enabled===!1||Ue.isPresenting===!1||Ue.hasDepthSensing()===!1,Se&&Ie.addToRenderList(b,e),this.info.render.frame++,this.info.autoReset===!0&&this.info.reset(),ge===!0&&Pe.beginShadows();let i=x.state.shadowsArray;if(Fe.render(i,e,t),ge===!0&&Pe.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];rt(n,r,e,a)}Se&&Ie.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];nt(b,e,n,n.viewport)}}else r.length>0&&rt(n,r,e,t),Se&&Ie.render(e),nt(b,e,t)}M!==null&&ee===0&&(R.updateMultisampleRenderTarget(M),R.updateRenderTargetMipmap(M)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),Ve.resetDefaultState(),te=-1,ne=null,C.pop(),C.length>0?(x=C[C.length-1],R.setTextureUnits(x.state.textureUnits),ge===!0&&Pe.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function tt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLightProbeGrid)x.pushLightProbeGrid(e);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){if(!e.frustumCulled||e.intersectsFrustum(he)){r&&be.setFromMatrixPosition(e.matrixWorld).applyMatrix4(ve);let i=ke.update(e),a=e.material;a.visible&&b.push(e,i,a,n,be.z,null,t)}}else if((e.isMesh||e.isLine||e.isPoints)&&(!e.frustumCulled||e.intersectsFrustum(he))){let i=ke.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),be.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),be.copy(e.boundingSphere.center)),be.applyMatrix4(e.matrixWorld).applyMatrix4(ve)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,be.z,s,t)}}else a.visible&&b.push(e,i,a,n,be.z,null,t)}}let i=e.children;for(let e=0,a=i.length;e<a;e++)tt(i[e],t,n,r)}function nt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),ge===!0&&Pe.setGlobalState(T.clippingPlanes,n),r&&I.viewport(re.copy(r)),i.length>0&&it(i,t,n),a.length>0&&it(a,t,n),o.length>0&&it(o,t,n),I.buffers.depth.setTest(!0),I.buffers.depth.setMask(!0),I.buffers.color.setMask(!0),I.setPolygonOffset(!1)}function rt(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=F.has(`EXT_color_buffer_half_float`)||F.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new oi(1,1,{generateMipmaps:!0,type:e?Ht:Ft,minFilter:Pt,samples:Math.max(4,Te.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:qr.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||re;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(oe),se=T.getClearAlpha(),se<1&&T.setClearColor(16777215,.5),T.clear(),Se&&Ie.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),ge===!0&&Pe.setGlobalState(T.clippingPlanes,r),it(e,n,r),R.updateMultisampleRenderTarget(a),R.updateRenderTargetMipmap(a),F.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,at(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(R.updateMultisampleRenderTarget(a),R.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(oe,se),d!==void 0&&(r.viewport=d),T.toneMapping=u}function it(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&at(o,t,n,s,l,c)}}function at(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function ot(e,t,n){t.isScene!==!0&&(t=xe);let r=L.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=Ae.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=Ae.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=De.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,qe),l=new Map,r.programs=l);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return ct(e,s),d}else s.uniforms=Ae.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=Ae.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Pe.uniform),ct(e,s),r.needsLights=ft(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.lightProbeGrid=x.state.lightProbeGridArray.length>0,r.currentProgram=d,r.uniformsList=null,d}function st(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=iu.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function ct(e,t){let n=L.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function lt(e,t){if(e.length===0)return null;if(e.length===1)return e[0].texture===null?null:e[0];y.setFromMatrixPosition(t.matrixWorld);for(let t=0,n=e.length;t<n;t++){let n=e[t];if(n.texture!==null&&n.boundingBox.containsPoint(y))return n}return null}function ut(e,t,n,r,i){t.isScene!==!0&&(t=xe),R.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=M===null?T.outputColorSpace:M.isXRRenderTarget===!0?M.texture.colorSpace:qr.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=De.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(M===null||M.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=L.get(r),y=x.state.lights;if(ge===!0&&(_e===!0||e!==ne)){let t=e===ne&&r.id===te;Pe.setState(r,e,t)}let b=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version?b=!0:v.outputColorSpace===s?i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Pe.numPlanes||v.numIntersection!==Pe.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.toneMapping===h&&v.morphTargetsCount===_?!!v.lightProbeGrid!=x.state.lightProbeGridArray.length>0&&(b=!0):b=!0:b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;b===!0&&(S=ot(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,S,v));let C=!1,w=!1,E=!1,O=S.getUniforms(),k=v.uniforms;if(I.useProgram(S.program)&&(C=!0,w=!0,E=!0),r.id!==te&&(te=r.id,w=!0),v.needsLights){let e=lt(x.state.lightProbeGridArray,i);v.lightProbeGrid!==e&&(v.lightProbeGrid=e,w=!0)}if(C||ne!==e){I.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),O.setValue(P,`projectionMatrix`,e.projectionMatrix),O.setValue(P,`viewMatrix`,e.matrixWorldInverse);let t=O.map.cameraPosition;t!==void 0&&t.setValue(P,ye.setFromMatrixPosition(e.matrixWorld)),Te.logarithmicDepthBuffer&&O.setValue(P,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&O.setValue(P,`isOrthographic`,e.isOrthographicCamera===!0),ne!==e&&(ne=e,w=!0,E=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&O.setValue(P,`sunShadowMap`,y.state.sunShadowMap,R),y.state.directionalShadowMap.length>0&&O.setValue(P,`directionalShadowMap`,y.state.directionalShadowMap,R),y.state.spotShadowMap.length>0&&O.setValue(P,`spotShadowMap`,y.state.spotShadowMap,R),y.state.pointShadowMap.length>0&&O.setValue(P,`pointShadowMap`,y.state.pointShadowMap,R)),i.isSkinnedMesh){O.setOptional(P,i,`bindMatrix`),O.setOptional(P,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),O.setValue(P,`boneTexture`,e.boneTexture,R))}i.isBatchedMesh&&(O.setOptional(P,i,`batchingTexture`),O.setValue(P,`batchingTexture`,i._matricesTexture,R),O.setOptional(P,i,`batchingIdTexture`),O.setValue(P,`batchingIdTexture`,i._indirectTexture,R),O.setOptional(P,i,`batchingColorTexture`),i._colorsTexture!==null&&O.setValue(P,`batchingColorTexture`,i._colorsTexture,R));let A=n.morphAttributes;if((A.position!==void 0||A.normal!==void 0||A.color!==void 0)&&Le.update(i,n,S),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,O.setValue(P,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(k.envMapIntensity.value=t.environmentIntensity),k.dfgLUT!==void 0&&(k.dfgLUT.value=Td()),w){if(O.setValue(P,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&dt(k,E),a&&r.fog===!0&&je.refreshFogUniforms(k,a),je.refreshMaterialUniforms(k,r,N,le,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.lightProbeGrid){let e=v.lightProbeGrid;k.probesSH.value=e.texture,k.probesMin.value.copy(e.boundingBox.min),k.probesMax.value.copy(e.boundingBox.max),k.probesResolution.value.copy(e.resolution)}iu.upload(P,st(v),k,R)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(iu.upload(P,st(v),k,R),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&O.setValue(P,`center`,i.center),O.setValue(P,`modelViewMatrix`,i.modelViewMatrix),O.setValue(P,`normalMatrix`,i.normalMatrix),O.setValue(P,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];B.update(n,S),B.bind(n,S)}}return S}function dt(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function ft(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return ee},this.getRenderTarget=function(){return M},this.setRenderTargetTextures=function(e,t,n){let r=L.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),L.get(e.texture).__webglTexture=t,L.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=L.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){M=e,j=t,ee=n;let r=null,i=!1,a=!1;if(e){let o=L.get(e);if(o.__useDefaultFramebuffer!==void 0){I.bindFramebuffer(P.FRAMEBUFFER,o.__webglFramebuffer),re.copy(e.viewport),ie.copy(e.scissor),ae=e.scissorTest,I.viewport(re),I.scissor(ie),I.setScissorTest(ae),te=-1;return}if(o.__webglFramebuffer===void 0)R.setupRenderTarget(e);else if(o.__hasExternalTextures)R.rebindTextures(e,L.get(e.texture).__webglTexture,L.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&L.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);R.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=L.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&R.useMultisampledRTT(e)===!1?L.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,re.copy(e.viewport),ie.copy(e.scissor),ae=e.scissorTest}else re.copy(fe).multiplyScalar(N).floor(),ie.copy(pe).multiplyScalar(N).floor(),ae=me;if(n!==0&&(r=O),I.bindFramebuffer(P.FRAMEBUFFER,r)&&I.drawBuffers(e,r),I.viewport(re),I.scissor(ie),I.setScissorTest(ae),i){let r=L.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=L.get(e.textures[t]);P.framebufferTextureLayer(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=L.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,t.__webglTexture,n)}te=-1};function pt(e){let t=L.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Te.textureFormatReadable(e.format),t.__typeReadable=Te.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){U(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=L.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c){I.bindFramebuffer(P.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let u=pt(o);if(u.__formatReadable===!1){U(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){U(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&P.readPixels(t,n,r,i,Be.convert(c),Be.convert(l),a)}finally{let e=M===null?null:L.get(M).__webglFramebuffer;I.bindFramebuffer(P.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=L.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){I.bindFramebuffer(P.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let d=pt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=P.createBuffer();P.bindBuffer(P.PIXEL_PACK_BUFFER,f),P.bufferData(P.PIXEL_PACK_BUFFER,a.byteLength,P.STREAM_READ),P.readPixels(t,n,r,i,Be.convert(l),Be.convert(u),0),P.bindBuffer(P.PIXEL_PACK_BUFFER,null);let p=M===null?null:L.get(M).__webglFramebuffer;I.bindFramebuffer(P.FRAMEBUFFER,p);let m=P.fenceSync(P.SYNC_GPU_COMMANDS_COMPLETE,0);return P.flush(),await ur(P,m,4),P.bindBuffer(P.PIXEL_PACK_BUFFER,f),P.getBufferSubData(P.PIXEL_PACK_BUFFER,0,a),P.bindBuffer(P.PIXEL_PACK_BUFFER,null),P.deleteBuffer(f),P.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;R.setTexture2D(e,0),P.copyTexSubImage2D(P.TEXTURE_2D,n,0,0,o,s,i,a),I.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=Be.convert(t.format),_=Be.convert(t.type),v;t.isData3DTexture?(R.setTexture3D(t,0),v=P.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(R.setTexture2DArray(t,0),v=P.TEXTURE_2D_ARRAY):(R.setTexture2D(t,0),v=P.TEXTURE_2D),I.activeTexture(P.TEXTURE0),I.pixelStorei(P.UNPACK_FLIP_Y_WEBGL,t.flipY),I.pixelStorei(P.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),I.pixelStorei(P.UNPACK_ALIGNMENT,t.unpackAlignment);let y=I.getParameter(P.UNPACK_ROW_LENGTH),b=I.getParameter(P.UNPACK_IMAGE_HEIGHT),x=I.getParameter(P.UNPACK_SKIP_PIXELS),S=I.getParameter(P.UNPACK_SKIP_ROWS),C=I.getParameter(P.UNPACK_SKIP_IMAGES);I.pixelStorei(P.UNPACK_ROW_LENGTH,h.width),I.pixelStorei(P.UNPACK_IMAGE_HEIGHT,h.height),I.pixelStorei(P.UNPACK_SKIP_PIXELS,l),I.pixelStorei(P.UNPACK_SKIP_ROWS,u),I.pixelStorei(P.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=L.get(e),r=L.get(t),h=L.get(n.__renderTarget),g=L.get(r.__renderTarget);I.bindFramebuffer(P.READ_FRAMEBUFFER,h.__webglFramebuffer),I.bindFramebuffer(P.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,L.get(e).__webglTexture,i,d+n),P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,L.get(t).__webglTexture,a,m+n)),P.blitFramebuffer(l,u,o,s,f,p,o,s,P.DEPTH_BUFFER_BIT,P.NEAREST);I.bindFramebuffer(P.READ_FRAMEBUFFER,null),I.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||L.has(e)){let n=L.get(e),r=L.get(t);I.bindFramebuffer(P.READ_FRAMEBUFFER,k),I.bindFramebuffer(P.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):P.framebufferTexture2D(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,n.__webglTexture,i),T?P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):P.framebufferTexture2D(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,r.__webglTexture,a),i===0?T?P.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):P.copyTexSubImage2D(v,a,f,p,l,u,o,s):P.blitFramebuffer(l,u,o,s,f,p,o,s,P.COLOR_BUFFER_BIT,P.NEAREST);I.bindFramebuffer(P.READ_FRAMEBUFFER,null),I.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?P.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?P.compressedTexSubImage2D(P.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h);I.pixelStorei(P.UNPACK_ROW_LENGTH,y),I.pixelStorei(P.UNPACK_IMAGE_HEIGHT,b),I.pixelStorei(P.UNPACK_SKIP_PIXELS,x),I.pixelStorei(P.UNPACK_SKIP_ROWS,S),I.pixelStorei(P.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps&&P.generateMipmap(v),I.unbindTexture()},this.initRenderTarget=function(e){L.get(e).__webglFramebuffer===void 0&&R.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?R.setTextureCube(e,0):e.isData3DTexture?R.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?R.setTexture2DArray(e,0):R.setTexture2D(e,0),I.unbindTexture()},this.resetState=function(){j=0,ee=0,M=null,I.reset(),Ve.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return tr}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=qr._getDrawingBufferColorSpace(e),t.unpackColorSpace=qr._getUnpackColorSpace()}},Dd={type:`change`},Od={type:`start`},kd={type:`end`},Ad=new Xa,jd=new Ua,Md=Math.cos(70*zr.DEG2RAD),Nd=new G,Pd=2*Math.PI,Fd={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Id=1e-6,Ld=class extends sc{constructor(e,t=null){super(e,t),this.state=Fd.NONE,this.target=new G,this.cursor=new G,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:`ArrowLeft`,UP:`ArrowUp`,RIGHT:`ArrowRight`,BOTTOM:`ArrowDown`},this.mouseButtons={LEFT:wt.ROTATE,MIDDLE:wt.DOLLY,RIGHT:wt.PAN},this.touches={ONE:Tt.ROTATE,TWO:Tt.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._cursorStyle=`auto`,this._domElementKeyEvents=null,this._lastPosition=new G,this._lastQuaternion=new Br,this._lastTargetPosition=new G,this._quat=new Br().setFromUnitVectors(e.up,new G(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new ic,this._sphericalDelta=new ic,this._scale=1,this._panOffset=new G,this._rotateStart=new W,this._rotateEnd=new W,this._rotateDelta=new W,this._panStart=new W,this._panEnd=new W,this._panDelta=new W,this._dollyStart=new W,this._dollyEnd=new W,this._dollyDelta=new W,this._dollyDirection=new G,this._mouse=new W,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=zd.bind(this),this._onPointerDown=Rd.bind(this),this._onPointerUp=Bd.bind(this),this._onContextMenu=qd.bind(this),this._onMouseWheel=Ud.bind(this),this._onKeyDown=Wd.bind(this),this._onTouchStart=Gd.bind(this),this._onTouchMove=Kd.bind(this),this._onMouseDown=Vd.bind(this),this._onMouseMove=Hd.bind(this),this._interceptControlDown=Jd.bind(this),this._interceptControlUp=Yd.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}set cursorStyle(e){this._cursorStyle=e,e===`grab`?this.domElement.style.cursor=`grab`:this.domElement.style.cursor=`auto`}get cursorStyle(){return this._cursorStyle}connect(e){super.connect(e),this.domElement.addEventListener(`pointerdown`,this._onPointerDown),this.domElement.addEventListener(`pointercancel`,this._onPointerUp),this.domElement.addEventListener(`contextmenu`,this._onContextMenu),this.domElement.addEventListener(`wheel`,this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener(`keydown`,this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction=`none`}disconnect(){this.state=Fd.NONE,this.domElement.removeEventListener(`pointerdown`,this._onPointerDown),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.domElement.removeEventListener(`pointercancel`,this._onPointerUp),this.domElement.removeEventListener(`wheel`,this._onMouseWheel),this.domElement.removeEventListener(`contextmenu`,this._onContextMenu),this.stopListenToKeyEvents();let e=this.domElement.getRootNode();e.removeEventListener(`keydown`,this._interceptControlDown,{capture:!0}),e.removeEventListener(`keyup`,this._interceptControlUp,{capture:!0}),this._controlActive=!1,this._pointers.length=0,this._pointerPositions={},this.domElement.style.touchAction=``,this.domElement.style.cursor=`auto`}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(e){e.addEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=e}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(Dd),this.update(),this.state=Fd.NONE}pan(e,t){this._pan(e,t),this.update()}dollyIn(e){this._dollyIn(e),this.update()}dollyOut(e){this._dollyOut(e),this.update()}rotateLeft(e){this._rotateLeft(e),this.update()}rotateUp(e){this._rotateUp(e),this.update()}update(e=null){let t=this.object.position;Nd.copy(t).sub(this.target),Nd.applyQuaternion(this._quat),this._spherical.setFromVector3(Nd),this.autoRotate&&this.state===Fd.NONE&&this._rotateLeft(this._getAutoRotationAngle(e)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let n=this.minAzimuthAngle,r=this.maxAzimuthAngle;isFinite(n)&&isFinite(r)&&(n<-Math.PI?n+=Pd:n>Math.PI&&(n-=Pd),r<-Math.PI?r+=Pd:r>Math.PI&&(r-=Pd),n<=r?this._spherical.theta=Math.max(n,Math.min(r,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(n+r)/2?Math.max(n,this._spherical.theta):Math.min(r,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let i=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let e=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),i=e!=this._spherical.radius}if(Nd.setFromSpherical(this._spherical),Nd.applyQuaternion(this._quatInverse),t.copy(this.target).add(Nd),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let e=null;if(this.object.isPerspectiveCamera){let t=Nd.length();e=this._clampDistance(t*this._scale);let n=t-e;this.object.position.addScaledVector(this._dollyDirection,n),this.object.updateMatrixWorld(),i=!!n}else if(this.object.isOrthographicCamera){let t=new G(this._mouse.x,this._mouse.y,0);t.unproject(this.object);let n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),i=n!==this.object.zoom;let r=new G(this._mouse.x,this._mouse.y,0);r.unproject(this.object),this.object.position.sub(r).add(t),this.object.updateMatrixWorld(),e=Nd.length()}else console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled.`),this.zoomToCursor=!1;e!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(e).add(this.object.position):(Ad.origin.copy(this.object.position),Ad.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(Ad.direction))<Md?this.object.lookAt(this.target):(jd.setFromNormalAndCoplanarPoint(this.object.up,this.target),Ad.intersectPlane(jd,this.target))))}else if(this.object.isOrthographicCamera){let e=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),e!==this.object.zoom&&(this.object.updateProjectionMatrix(),i=!0)}return this._scale=1,this._performCursorZoom=!1,i||this._lastPosition.distanceToSquared(this.object.position)>Id||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Id||this._lastTargetPosition.distanceToSquared(this.target)>Id?(this.dispatchEvent(Dd),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(e){return e===null?Pd/60/60*this.autoRotateSpeed:Pd/60*this.autoRotateSpeed*e}_getZoomScale(e){let t=Math.abs(e*.01);return .95**(this.zoomSpeed*t)}_rotateLeft(e){this._sphericalDelta.theta-=e}_rotateUp(e){this._sphericalDelta.phi-=e}_panLeft(e,t){Nd.setFromMatrixColumn(t,0),Nd.multiplyScalar(-e),this._panOffset.add(Nd)}_panUp(e,t){this.screenSpacePanning===!0?Nd.setFromMatrixColumn(t,1):(Nd.setFromMatrixColumn(t,0),Nd.crossVectors(this.object.up,Nd)),Nd.multiplyScalar(e),this._panOffset.add(Nd)}_pan(e,t){let n=this.domElement;if(this.object.isPerspectiveCamera){let r=this.object.position;Nd.copy(r).sub(this.target);let i=Nd.length();i*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*e*i/n.clientHeight,this.object.matrix),this._panUp(2*t*i/n.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(e*(this.object.right-this.object.left)/this.object.zoom/n.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/n.clientHeight,this.object.matrix)):(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.`),this.enablePan=!1)}_dollyOut(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_dollyIn(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_updateZoomParameters(e,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let n=this.domElement.getBoundingClientRect(),r=e-n.left,i=t-n.top,a=n.width,o=n.height;this._mouse.x=r/a*2-1,this._mouse.y=-(i/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(e){return Math.max(this.minDistance,Math.min(this.maxDistance,e))}_handleMouseDownRotate(e){this._rotateStart.set(e.clientX,e.clientY)}_handleMouseDownDolly(e){this._updateZoomParameters(e.clientX,e.clientX),this._dollyStart.set(e.clientX,e.clientY)}_handleMouseDownPan(e){this._panStart.set(e.clientX,e.clientY)}_handleMouseMoveRotate(e){this._rotateEnd.set(e.clientX,e.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Pd*this._rotateDelta.x/t.clientHeight),this._rotateUp(Pd*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(e){this._dollyEnd.set(e.clientX,e.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(e){this._panEnd.set(e.clientX,e.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(e){this._updateZoomParameters(e.clientX,e.clientY),e.deltaY<0?this._dollyIn(this._getZoomScale(e.deltaY)):e.deltaY>0&&this._dollyOut(this._getZoomScale(e.deltaY)),this.update()}_handleKeyDown(e){let t=!1;switch(e.code){case this.keys.UP:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(Pd*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(-Pd*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(Pd*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(-Pd*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0}t&&(e.preventDefault(),this.update())}_handleTouchStartRotate(e){if(this._pointers.length===1)this._rotateStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateStart.set(n,r)}}_handleTouchStartPan(e){if(this._pointers.length===1)this._panStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panStart.set(n,r)}}_handleTouchStartDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyStart.set(0,i)}_handleTouchStartDollyPan(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enablePan&&this._handleTouchStartPan(e)}_handleTouchStartDollyRotate(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enableRotate&&this._handleTouchStartRotate(e)}_handleTouchMoveRotate(e){if(this._pointers.length==1)this._rotateEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateEnd.set(n,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Pd*this._rotateDelta.x/t.clientHeight),this._rotateUp(Pd*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(e){if(this._pointers.length===1)this._panEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panEnd.set(n,r)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyEnd.set(0,i),this._dollyDelta.set(0,(this._dollyEnd.y/this._dollyStart.y)**+this.zoomSpeed),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let a=(e.pageX+t.x)*.5,o=(e.pageY+t.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enablePan&&this._handleTouchMovePan(e)}_handleTouchMoveDollyRotate(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enableRotate&&this._handleTouchMoveRotate(e)}_addPointer(e){this._pointers.push(e.pointerId)}_removePointer(e){delete this._pointerPositions[e.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(e){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId)return!0;return!1}_trackPointer(e){let t=this._pointerPositions[e.pointerId];t===void 0&&(t=new W,this._pointerPositions[e.pointerId]=t),t.set(e.pageX,e.pageY)}_getSecondPointerPosition(e){let t=e.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(e){let t=e.deltaMode,n={clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY};switch(t){case 1:n.deltaY*=16;break;case 2:n.deltaY*=100}return e.ctrlKey&&!this._controlActive&&(n.deltaY*=10),n}};function Rd(e){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(e.pointerId),this.domElement.ownerDocument.addEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.addEventListener(`pointerup`,this._onPointerUp)),!this._isTrackingPointer(e)&&(this._addPointer(e),e.pointerType===`touch`?this._onTouchStart(e):this._onMouseDown(e),this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grabbing`)))}function zd(e){this.enabled!==!1&&(e.pointerType===`touch`?this._onTouchMove(e):this._onMouseMove(e))}function Bd(e){switch(this._removePointer(e),this._pointers.length){case 0:this.domElement.releasePointerCapture(e.pointerId),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.dispatchEvent(kd),this.state=Fd.NONE,this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grab`);break;case 1:let t=this._pointers[0],n=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:n.x,pageY:n.y})}}function Vd(e){let t;switch(e.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case wt.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(e),this.state=Fd.DOLLY;break;case wt.ROTATE:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Fd.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Fd.ROTATE}break;case wt.PAN:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Fd.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Fd.PAN}break;default:this.state=Fd.NONE}this.state!==Fd.NONE&&this.dispatchEvent(Od)}function Hd(e){switch(this.state){case Fd.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(e);break;case Fd.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(e);break;case Fd.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(e)}}function Ud(e){this.enabled!==!1&&this.enableZoom!==!1&&this.state===Fd.NONE&&(e.preventDefault(),this.dispatchEvent(Od),this._handleMouseWheel(this._customWheelEvent(e)),this.dispatchEvent(kd))}function Wd(e){this.enabled!==!1&&this._handleKeyDown(e)}function Gd(e){switch(this._trackPointer(e),this._pointers.length){case 1:switch(this.touches.ONE){case Tt.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(e),this.state=Fd.TOUCH_ROTATE;break;case Tt.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(e),this.state=Fd.TOUCH_PAN;break;default:this.state=Fd.NONE}break;case 2:switch(this.touches.TWO){case Tt.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(e),this.state=Fd.TOUCH_DOLLY_PAN;break;case Tt.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(e),this.state=Fd.TOUCH_DOLLY_ROTATE;break;default:this.state=Fd.NONE}break;default:this.state=Fd.NONE}this.state!==Fd.NONE&&this.dispatchEvent(Od)}function Kd(e){switch(this._trackPointer(e),this.state){case Fd.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(e),this.update();break;case Fd.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(e),this.update();break;case Fd.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(e),this.update();break;case Fd.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(e),this.update();break;default:this.state=Fd.NONE}}function qd(e){this.enabled!==!1&&e.preventDefault()}function Jd(e){e.key===`Control`&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}function Yd(e){e.key===`Control`&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}var Xd=o(((e,t)=>{t.exports={}})),Zd=c(o(((e,t)=>{var n=(()=>{var e=typeof document<`u`?document.currentScript?.src:void 0;return typeof __filename<`u`&&(e||=__filename),(function(t={}){var n,r=t,i,a,o=new Promise((e,t)=>{i=e,a=t}),s=typeof window==`object`,c=typeof importScripts==`function`,l=typeof process==`object`&&typeof process.versions==`object`&&typeof process.versions.node==`string`&&process.type!=`renderer`,u=Object.assign({},r),d=`./this.program`,f=(e,t)=>{throw t},p=``;function m(e){return r.locateFile?r.locateFile(e,p):p+e}var h,g;if(l){var _=Xd(),v=Xd();p=__dirname+`/`,g=e=>(e=ye(e)?new URL(e):v.normalize(e),_.readFileSync(e)),h=(e,t=!0)=>(e=ye(e)?new URL(e):v.normalize(e),new Promise((n,r)=>{_.readFile(e,t?void 0:`utf8`,(e,i)=>{e?r(e):n(t?i.buffer:i)})})),!r.thisProgram&&process.argv.length>1&&(d=process.argv[1].replace(/\\/g,`/`)),process.argv.slice(2),f=(e,t)=>{throw process.exitCode=e,t}}else(s||c)&&(c?p=self.location.href:typeof document<`u`&&document.currentScript&&(p=document.currentScript.src),e&&(p=e),p=p.startsWith(`blob:`)?``:p.substr(0,p.replace(/[?#].*/,``).lastIndexOf(`/`)+1),c&&(g=e=>{var t=new XMLHttpRequest;return t.open(`GET`,e,!1),t.responseType=`arraybuffer`,t.send(null),new Uint8Array(t.response)}),h=e=>ye(e)?new Promise((t,n)=>{var r=new XMLHttpRequest;r.open(`GET`,e,!0),r.responseType=`arraybuffer`,r.onload=()=>{if(r.status==200||r.status==0&&r.response){t(r.response);return}n(r.status)},r.onerror=n,r.send(null)}):fetch(e,{credentials:`same-origin`}).then(e=>e.ok?e.arrayBuffer():Promise.reject(Error(e.status+` : `+e.url))));var y=r.print||console.log.bind(console),b=r.printErr||console.error.bind(console);Object.assign(r,u),u=null,r.arguments&&r.arguments,r.thisProgram&&(d=r.thisProgram);var x=r.wasmBinary,S,C=!1;function w(e,t){e||ge(t)}var T,E,D,O,k,A,j,ee;function M(){var e=S.buffer;r.HEAP8=T=new Int8Array(e),r.HEAP16=D=new Int16Array(e),r.HEAPU8=E=new Uint8Array(e),r.HEAPU16=O=new Uint16Array(e),r.HEAP32=k=new Int32Array(e),r.HEAPU32=A=new Uint32Array(e),r.HEAPF32=j=new Float32Array(e),r.HEAPF64=ee=new Float64Array(e)}var te=[],ne=[],re=[],ie=!1;function ae(){var e=r.preRun;e&&(typeof e==`function`&&(e=[e]),e.forEach(ce)),R(te)}function oe(){ie=!0,!r.noFSInit&&!V.initialized&&V.init(),V.ignorePermissions=!1,Re.init(),R(ne)}function se(){var e=r.postRun;e&&(typeof e==`function`&&(e=[e]),e.forEach(N)),R(re)}function ce(e){te.unshift(e)}function le(e){ne.unshift(e)}function N(e){re.unshift(e)}var ue=0,de=null,fe=null;function pe(e){return e}function me(e){ue++,r.monitorRunDependencies?.(ue)}function he(e){if(ue--,r.monitorRunDependencies?.(ue),ue==0&&(de!==null&&(clearInterval(de),de=null),fe)){var t=fe;fe=null,t()}}function ge(e){r.onAbort?.(e),e=`Aborted(`+e+`)`,b(e),C=!0,e+=`. Build with -sASSERTIONS for more info.`,ie&&Pr();var t=new WebAssembly.RuntimeError(e);throw a(t),t}var _e=`data:application/octet-stream;base64,`,ve=e=>e.startsWith(_e),ye=e=>e.startsWith(`file://`);function be(){var e=`occt-import-js.wasm`;return ve(e)?e:m(e)}var xe;function Se(e){if(e==xe&&x)return new Uint8Array(x);if(g)return g(e);throw`both async and sync fetching of the wasm failed`}function Ce(e){return x?Promise.resolve().then(()=>Se(e)):h(e).then(e=>new Uint8Array(e),()=>Se(e))}function P(e,t,n){return Ce(e).then(e=>WebAssembly.instantiate(e,t)).then(n,e=>{b(`failed to asynchronously prepare wasm: ${e}`),ge(e)})}function we(e,t,n,r){return!e&&typeof WebAssembly.instantiateStreaming==`function`&&!ve(t)&&!ye(t)&&!l&&typeof fetch==`function`?fetch(t,{credentials:`same-origin`}).then(e=>WebAssembly.instantiateStreaming(e,n).then(r,function(e){return b(`wasm streaming compile failed: ${e}`),b(`falling back to ArrayBuffer instantiation`),P(t,n,r)})):P(t,n,r)}function F(){return{a:Dr}}function Te(){var e=F();function t(e,t){return Or=e.exports,S=Or._,M(),Xt=Or.ba,le(Or.$),he(`wasm-instantiate`),Or}me(`wasm-instantiate`);function n(e){t(e.instance)}if(r.instantiateWasm)try{return r.instantiateWasm(e,t)}catch(e){b(`Module.instantiateWasm callback failed with error: ${e}`),a(e)}return xe??=be(),we(x,xe,e,n).catch(a),{}}var I,Ee;function L(e){this.name=`ExitStatus`,this.message=`Program terminated with exit(${e})`,this.status=e}var R=e=>{e.forEach(e=>e(r))},De=r.noExitRuntime||!0,z={isAbs:e=>e.charAt(0)===`/`,splitPath:e=>/^(\/?|)([\s\S]*?)((?:\.{1,2}|[^\/]+?|)(\.[^.\/]*|))(?:[\/]*)$/.exec(e).slice(1),normalizeArray:(e,t)=>{for(var n=0,r=e.length-1;r>=0;r--){var i=e[r];i===`.`?e.splice(r,1):i===`..`?(e.splice(r,1),n++):n&&(e.splice(r,1),n--)}if(t)for(;n;n--)e.unshift(`..`);return e},normalize:e=>{var t=z.isAbs(e),n=e.substr(-1)===`/`;return e=z.normalizeArray(e.split(`/`).filter(e=>!!e),!t).join(`/`),!e&&!t&&(e=`.`),e&&n&&(e+=`/`),(t?`/`:``)+e},dirname:e=>{var t=z.splitPath(e),n=t[0],r=t[1];return!n&&!r?`.`:(r&&=r.substr(0,r.length-1),n+r)},basename:e=>{if(e===`/`)return`/`;e=z.normalize(e),e=e.replace(/\/$/,``);var t=e.lastIndexOf(`/`);return t===-1?e:e.substr(t+1)},join:(...e)=>z.normalize(e.join(`/`)),join2:(e,t)=>z.normalize(e+`/`+t)},Oe=()=>{if(typeof crypto==`object`&&typeof crypto.getRandomValues==`function`)return e=>crypto.getRandomValues(e);if(l)try{var e=Xd();if(e.randomFillSync)return t=>e.randomFillSync(t);var t=e.randomBytes;return e=>(e.set(t(e.byteLength)),e)}catch{}ge(`initRandomDevice`)},ke=e=>(ke=Oe())(e),Ae={resolve:(...e)=>{for(var t=``,n=!1,r=e.length-1;r>=-1&&!n;r--){var i=r>=0?e[r]:V.cwd();if(typeof i!=`string`)throw TypeError(`Arguments to path.resolve must be strings`);if(!i)return``;t=i+`/`+t,n=z.isAbs(i)}return t=z.normalizeArray(t.split(`/`).filter(e=>!!e),!n).join(`/`),(n?`/`:``)+t||`.`},relative:(e,t)=>{e=Ae.resolve(e).substr(1),t=Ae.resolve(t).substr(1);function n(e){for(var t=0;t<e.length&&e[t]===``;t++);for(var n=e.length-1;n>=0&&e[n]===``;n--);return t>n?[]:e.slice(t,n-t+1)}for(var r=n(e.split(`/`)),i=n(t.split(`/`)),a=Math.min(r.length,i.length),o=a,s=0;s<a;s++)if(r[s]!==i[s]){o=s;break}for(var c=[],s=o;s<r.length;s++)c.push(`..`);return c=c.concat(i.slice(o)),c.join(`/`)}},je=typeof TextDecoder<`u`?new TextDecoder:void 0,Me=(e,t=0,n=NaN)=>{for(var r=t+n,i=t;e[i]&&!(i>=r);)++i;if(i-t>16&&e.buffer&&je)return je.decode(e.subarray(t,i));for(var a=``;t<i;){var o=e[t++];if(!(o&128)){a+=String.fromCharCode(o);continue}var s=e[t++]&63;if((o&224)==192){a+=String.fromCharCode((o&31)<<6|s);continue}var c=e[t++]&63;if(o=(o&240)==224?(o&15)<<12|s<<6|c:(o&7)<<18|s<<12|c<<6|e[t++]&63,o<65536)a+=String.fromCharCode(o);else{var l=o-65536;a+=String.fromCharCode(55296|l>>10,56320|l&1023)}}return a},Ne=[],Pe=e=>{for(var t=0,n=0;n<e.length;++n){var r=e.charCodeAt(n);r<=127?t++:r<=2047?t+=2:r>=55296&&r<=57343?(t+=4,++n):t+=3}return t},Fe=(e,t,n,r)=>{if(!(r>0))return 0;for(var i=n,a=n+r-1,o=0;o<e.length;++o){var s=e.charCodeAt(o);if(s>=55296&&s<=57343){var c=e.charCodeAt(++o);s=65536+((s&1023)<<10)|c&1023}if(s<=127){if(n>=a)break;t[n++]=s}else if(s<=2047){if(n+1>=a)break;t[n++]=192|s>>6,t[n++]=128|s&63}else if(s<=65535){if(n+2>=a)break;t[n++]=224|s>>12,t[n++]=128|s>>6&63,t[n++]=128|s&63}else{if(n+3>=a)break;t[n++]=240|s>>18,t[n++]=128|s>>12&63,t[n++]=128|s>>6&63,t[n++]=128|s&63}}return t[n]=0,n-i};function Ie(e,t,n){var r=n>0?n:Pe(e)+1,i=Array(r),a=Fe(e,i,0,i.length);return t&&(i.length=a),i}var Le=()=>{if(!Ne.length){var e=null;if(l){var t=256,n=Buffer.alloc(t),r=0,i=process.stdin.fd;try{r=_.readSync(i,n,0,t)}catch(e){if(e.toString().includes(`EOF`))r=0;else throw e}r>0&&(e=n.slice(0,r).toString(`utf-8`))}else typeof window<`u`&&typeof window.prompt==`function`&&(e=window.prompt(`Input: `),e!==null&&(e+=`
`));if(!e)return null;Ne=Ie(e,!0)}return Ne.shift()},Re={ttys:[],init(){},shutdown(){},register(e,t){Re.ttys[e]={input:[],output:[],ops:t},V.registerDevice(e,Re.stream_ops)},stream_ops:{open(e){var t=Re.ttys[e.node.rdev];if(!t)throw new V.ErrnoError(43);e.tty=t,e.seekable=!1},close(e){e.tty.ops.fsync(e.tty)},fsync(e){e.tty.ops.fsync(e.tty)},read(e,t,n,r,i){if(!e.tty||!e.tty.ops.get_char)throw new V.ErrnoError(60);for(var a=0,o=0;o<r;o++){var s;try{s=e.tty.ops.get_char(e.tty)}catch{throw new V.ErrnoError(29)}if(s===void 0&&a===0)throw new V.ErrnoError(6);if(s==null)break;a++,t[n+o]=s}return a&&(e.node.timestamp=Date.now()),a},write(e,t,n,r,i){if(!e.tty||!e.tty.ops.put_char)throw new V.ErrnoError(60);try{for(var a=0;a<r;a++)e.tty.ops.put_char(e.tty,t[n+a])}catch{throw new V.ErrnoError(29)}return r&&(e.node.timestamp=Date.now()),a}},default_tty_ops:{get_char(e){return Le()},put_char(e,t){t===null||t===10?(y(Me(e.output)),e.output=[]):t!=0&&e.output.push(t)},fsync(e){e.output&&e.output.length>0&&(y(Me(e.output)),e.output=[])},ioctl_tcgets(e){return{c_iflag:25856,c_oflag:5,c_cflag:191,c_lflag:35387,c_cc:[3,28,127,21,4,0,1,0,17,19,26,0,18,15,23,22,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]}},ioctl_tcsets(e,t,n){return 0},ioctl_tiocgwinsz(e){return[24,80]}},default_tty1_ops:{put_char(e,t){t===null||t===10?(b(Me(e.output)),e.output=[]):t!=0&&e.output.push(t)},fsync(e){e.output&&e.output.length>0&&(b(Me(e.output)),e.output=[])}}},ze=(e,t)=>{E.fill(0,e,e+t)},Be=(e,t)=>Math.ceil(e/t)*t,Ve=e=>{e=Be(e,65536);var t=Nr(65536,e);return t&&ze(t,e),t},B={ops_table:null,mount(e){return B.createNode(null,`/`,16895,0)},createNode(e,t,n,r){if(V.isBlkdev(n)||V.isFIFO(n))throw new V.ErrnoError(63);B.ops_table||={dir:{node:{getattr:B.node_ops.getattr,setattr:B.node_ops.setattr,lookup:B.node_ops.lookup,mknod:B.node_ops.mknod,rename:B.node_ops.rename,unlink:B.node_ops.unlink,rmdir:B.node_ops.rmdir,readdir:B.node_ops.readdir,symlink:B.node_ops.symlink},stream:{llseek:B.stream_ops.llseek}},file:{node:{getattr:B.node_ops.getattr,setattr:B.node_ops.setattr},stream:{llseek:B.stream_ops.llseek,read:B.stream_ops.read,write:B.stream_ops.write,allocate:B.stream_ops.allocate,mmap:B.stream_ops.mmap,msync:B.stream_ops.msync}},link:{node:{getattr:B.node_ops.getattr,setattr:B.node_ops.setattr,readlink:B.node_ops.readlink},stream:{}},chrdev:{node:{getattr:B.node_ops.getattr,setattr:B.node_ops.setattr},stream:V.chrdev_stream_ops}};var i=V.createNode(e,t,n,r);return V.isDir(i.mode)?(i.node_ops=B.ops_table.dir.node,i.stream_ops=B.ops_table.dir.stream,i.contents={}):V.isFile(i.mode)?(i.node_ops=B.ops_table.file.node,i.stream_ops=B.ops_table.file.stream,i.usedBytes=0,i.contents=null):V.isLink(i.mode)?(i.node_ops=B.ops_table.link.node,i.stream_ops=B.ops_table.link.stream):V.isChrdev(i.mode)&&(i.node_ops=B.ops_table.chrdev.node,i.stream_ops=B.ops_table.chrdev.stream),i.timestamp=Date.now(),e&&(e.contents[t]=i,e.timestamp=i.timestamp),i},getFileDataAsTypedArray(e){return e.contents?e.contents.subarray?e.contents.subarray(0,e.usedBytes):new Uint8Array(e.contents):new Uint8Array},expandFileStorage(e,t){var n=e.contents?e.contents.length:0;if(!(n>=t)){t=Math.max(t,n*(n<1048576?2:1.125)>>>0),n!=0&&(t=Math.max(t,256));var r=e.contents;e.contents=new Uint8Array(t),e.usedBytes>0&&e.contents.set(r.subarray(0,e.usedBytes),0)}},resizeFileStorage(e,t){if(e.usedBytes!=t){if(t==0)e.contents=null,e.usedBytes=0;else{var n=e.contents;e.contents=new Uint8Array(t),n&&e.contents.set(n.subarray(0,Math.min(t,e.usedBytes))),e.usedBytes=t}}},node_ops:{getattr(e){var t={};return t.dev=V.isChrdev(e.mode)?e.id:1,t.ino=e.id,t.mode=e.mode,t.nlink=1,t.uid=0,t.gid=0,t.rdev=e.rdev,t.size=V.isDir(e.mode)?4096:V.isFile(e.mode)?e.usedBytes:V.isLink(e.mode)?e.link.length:0,t.atime=new Date(e.timestamp),t.mtime=new Date(e.timestamp),t.ctime=new Date(e.timestamp),t.blksize=4096,t.blocks=Math.ceil(t.size/t.blksize),t},setattr(e,t){t.mode!==void 0&&(e.mode=t.mode),t.timestamp!==void 0&&(e.timestamp=t.timestamp),t.size!==void 0&&B.resizeFileStorage(e,t.size)},lookup(e,t){throw V.genericErrors[44]},mknod(e,t,n,r){return B.createNode(e,t,n,r)},rename(e,t,n){if(V.isDir(e.mode)){var r;try{r=V.lookupNode(t,n)}catch{}if(r)for(var i in r.contents)throw new V.ErrnoError(55)}delete e.parent.contents[e.name],e.parent.timestamp=Date.now(),e.name=n,t.contents[n]=e,t.timestamp=e.parent.timestamp},unlink(e,t){delete e.contents[t],e.timestamp=Date.now()},rmdir(e,t){for(var n in V.lookupNode(e,t).contents)throw new V.ErrnoError(55);delete e.contents[t],e.timestamp=Date.now()},readdir(e){var t=[`.`,`..`];for(var n of Object.keys(e.contents))t.push(n);return t},symlink(e,t,n){var r=B.createNode(e,t,41471,0);return r.link=n,r},readlink(e){if(!V.isLink(e.mode))throw new V.ErrnoError(28);return e.link}},stream_ops:{read(e,t,n,r,i){var a=e.node.contents;if(i>=e.node.usedBytes)return 0;var o=Math.min(e.node.usedBytes-i,r);if(o>8&&a.subarray)t.set(a.subarray(i,i+o),n);else for(var s=0;s<o;s++)t[n+s]=a[i+s];return o},write(e,t,n,r,i,a){if(t.buffer===T.buffer&&(a=!1),!r)return 0;var o=e.node;if(o.timestamp=Date.now(),t.subarray&&(!o.contents||o.contents.subarray)){if(a)return o.contents=t.subarray(n,n+r),o.usedBytes=r,r;if(o.usedBytes===0&&i===0)return o.contents=t.slice(n,n+r),o.usedBytes=r,r;if(i+r<=o.usedBytes)return o.contents.set(t.subarray(n,n+r),i),r}if(B.expandFileStorage(o,i+r),o.contents.subarray&&t.subarray)o.contents.set(t.subarray(n,n+r),i);else for(var s=0;s<r;s++)o.contents[i+s]=t[n+s];return o.usedBytes=Math.max(o.usedBytes,i+r),r},llseek(e,t,n){var r=t;if(n===1?r+=e.position:n===2&&V.isFile(e.node.mode)&&(r+=e.node.usedBytes),r<0)throw new V.ErrnoError(28);return r},allocate(e,t,n){B.expandFileStorage(e.node,t+n),e.node.usedBytes=Math.max(e.node.usedBytes,t+n)},mmap(e,t,n,r,i){if(!V.isFile(e.node.mode))throw new V.ErrnoError(43);var a,o,s=e.node.contents;if(!(i&2)&&s&&s.buffer===T.buffer)o=!1,a=s.byteOffset;else{if(o=!0,a=Ve(t),!a)throw new V.ErrnoError(48);s&&((n>0||n+t<s.length)&&(s=s.subarray?s.subarray(n,n+t):Array.prototype.slice.call(s,n,n+t)),T.set(s,a))}return{ptr:a,allocated:o}},msync(e,t,n,r,i){return B.stream_ops.write(e,t,0,r,n,!1),0}}},He=(e,t,n,r)=>{var i=r?``:pe(`al ${e}`);h(e).then(e=>{t(new Uint8Array(e)),i&&he(i)},t=>{if(n)n();else throw`Loading data file "${e}" failed.`}),i&&me(i)},Ue=(e,t,n,r,i,a)=>{V.createDataFile(e,t,n,r,i,a)},We=r.preloadPlugins||[],Ge=(e,t,n,r)=>{typeof Browser<`u`&&Browser.init();var i=!1;return We.forEach(a=>{i||a.canHandle(t)&&(a.handle(e,t,n,r),i=!0)}),i},Ke=(e,t,n,r,i,a,o,s,c,l)=>{var u=t?Ae.resolve(z.join2(e,t)):e,d=pe(`cp ${u}`);function f(n){function f(n){l?.(),s||Ue(e,t,n,r,i,c),a?.(),he(d)}Ge(n,u,f,()=>{o?.(),he(d)})||f(n)}me(d),typeof n==`string`?He(n,f,o):f(n)},qe=e=>{var t={r:0,"r+":2,w:577,"w+":578,a:1089,"a+":1090}[e];if(t===void 0)throw Error(`Unknown file open mode: ${e}`);return t},Je=(e,t)=>{var n=0;return e&&(n|=365),t&&(n|=146),n},V={root:null,mounts:[],devices:{},streams:[],nextInode:1,nameTable:null,currentPath:`/`,initialized:!1,ignorePermissions:!0,ErrnoError:class{constructor(e){this.name=`ErrnoError`,this.errno=e}},genericErrors:{},filesystems:null,syncFSRequests:0,readFiles:{},FSStream:class{constructor(){this.shared={}}get object(){return this.node}set object(e){this.node=e}get isRead(){return(this.flags&2097155)!=1}get isWrite(){return!!(this.flags&2097155)}get isAppend(){return this.flags&1024}get flags(){return this.shared.flags}set flags(e){this.shared.flags=e}get position(){return this.shared.position}set position(e){this.shared.position=e}},FSNode:class{constructor(e,t,n,r){e||=this,this.parent=e,this.mount=e.mount,this.mounted=null,this.id=V.nextInode++,this.name=t,this.mode=n,this.node_ops={},this.stream_ops={},this.rdev=r,this.readMode=365,this.writeMode=146}get read(){return(this.mode&this.readMode)===this.readMode}set read(e){e?this.mode|=this.readMode:this.mode&=~this.readMode}get write(){return(this.mode&this.writeMode)===this.writeMode}set write(e){e?this.mode|=this.writeMode:this.mode&=~this.writeMode}get isFolder(){return V.isDir(this.mode)}get isDevice(){return V.isChrdev(this.mode)}},lookupPath(e,t={}){if(e=Ae.resolve(e),!e)return{path:``,node:null};if(t=Object.assign({follow_mount:!0,recurse_count:0},t),t.recurse_count>8)throw new V.ErrnoError(32);for(var n=e.split(`/`).filter(e=>!!e),r=V.root,i=`/`,a=0;a<n.length;a++){var o=a===n.length-1;if(o&&t.parent)break;if(r=V.lookupNode(r,n[a]),i=z.join2(i,n[a]),V.isMountpoint(r)&&(!o||o&&t.follow_mount)&&(r=r.mounted.root),!o||t.follow)for(var s=0;V.isLink(r.mode);){var c=V.readlink(i);if(i=Ae.resolve(z.dirname(i),c),r=V.lookupPath(i,{recurse_count:t.recurse_count+1}).node,s++>40)throw new V.ErrnoError(32)}}return{path:i,node:r}},getPath(e){for(var t;;){if(V.isRoot(e)){var n=e.mount.mountpoint;return t?n[n.length-1]===`/`?n+t:`${n}/${t}`:n}t=t?`${e.name}/${t}`:e.name,e=e.parent}},hashName(e,t){for(var n=0,r=0;r<t.length;r++)n=(n<<5)-n+t.charCodeAt(r)|0;return(e+n>>>0)%V.nameTable.length},hashAddNode(e){var t=V.hashName(e.parent.id,e.name);e.name_next=V.nameTable[t],V.nameTable[t]=e},hashRemoveNode(e){var t=V.hashName(e.parent.id,e.name);if(V.nameTable[t]===e)V.nameTable[t]=e.name_next;else for(var n=V.nameTable[t];n;){if(n.name_next===e){n.name_next=e.name_next;break}n=n.name_next}},lookupNode(e,t){var n=V.mayLookup(e);if(n)throw new V.ErrnoError(n);for(var r=V.hashName(e.id,t),i=V.nameTable[r];i;i=i.name_next){var a=i.name;if(i.parent.id===e.id&&a===t)return i}return V.lookup(e,t)},createNode(e,t,n,r){var i=new V.FSNode(e,t,n,r);return V.hashAddNode(i),i},destroyNode(e){V.hashRemoveNode(e)},isRoot(e){return e===e.parent},isMountpoint(e){return!!e.mounted},isFile(e){return(e&61440)==32768},isDir(e){return(e&61440)==16384},isLink(e){return(e&61440)==40960},isChrdev(e){return(e&61440)==8192},isBlkdev(e){return(e&61440)==24576},isFIFO(e){return(e&61440)==4096},isSocket(e){return(e&49152)==49152},flagsToPermissionString(e){var t=[`r`,`w`,`rw`][e&3];return e&512&&(t+=`w`),t},nodePermissions(e,t){return V.ignorePermissions?0:t.includes(`r`)&&!(e.mode&292)||t.includes(`w`)&&!(e.mode&146)||t.includes(`x`)&&!(e.mode&73)?2:0},mayLookup(e){return V.isDir(e.mode)?V.nodePermissions(e,`x`)||(e.node_ops.lookup?0:2):54},mayCreate(e,t){try{return V.lookupNode(e,t),20}catch{}return V.nodePermissions(e,`wx`)},mayDelete(e,t,n){var r;try{r=V.lookupNode(e,t)}catch(e){return e.errno}var i=V.nodePermissions(e,`wx`);if(i)return i;if(n){if(!V.isDir(r.mode))return 54;if(V.isRoot(r)||V.getPath(r)===V.cwd())return 10}else if(V.isDir(r.mode))return 31;return 0},mayOpen(e,t){return e?V.isLink(e.mode)?32:V.isDir(e.mode)&&(V.flagsToPermissionString(t)!==`r`||t&512)?31:V.nodePermissions(e,V.flagsToPermissionString(t)):44},MAX_OPEN_FDS:4096,nextfd(){for(var e=0;e<=V.MAX_OPEN_FDS;e++)if(!V.streams[e])return e;throw new V.ErrnoError(33)},getStreamChecked(e){var t=V.getStream(e);if(!t)throw new V.ErrnoError(8);return t},getStream:e=>V.streams[e],createStream(e,t=-1){return e=Object.assign(new V.FSStream,e),t==-1&&(t=V.nextfd()),e.fd=t,V.streams[t]=e,e},closeStream(e){V.streams[e]=null},dupStream(e,t=-1){var n=V.createStream(e,t);return n.stream_ops?.dup?.(n),n},chrdev_stream_ops:{open(e){e.stream_ops=V.getDevice(e.node.rdev).stream_ops,e.stream_ops.open?.(e)},llseek(){throw new V.ErrnoError(70)}},major:e=>e>>8,minor:e=>e&255,makedev:(e,t)=>e<<8|t,registerDevice(e,t){V.devices[e]={stream_ops:t}},getDevice:e=>V.devices[e],getMounts(e){for(var t=[],n=[e];n.length;){var r=n.pop();t.push(r),n.push(...r.mounts)}return t},syncfs(e,t){typeof e==`function`&&(t=e,e=!1),V.syncFSRequests++,V.syncFSRequests>1&&b(`warning: ${V.syncFSRequests} FS.syncfs operations in flight at once, probably just doing extra work`);var n=V.getMounts(V.root.mount),r=0;function i(e){return V.syncFSRequests--,t(e)}function a(e){if(e)return a.errored?void 0:(a.errored=!0,i(e));++r>=n.length&&i(null)}n.forEach(t=>{if(!t.type.syncfs)return a(null);t.type.syncfs(t,e,a)})},mount(e,t,n){var r=n===`/`,i=!n,a;if(r&&V.root)throw new V.ErrnoError(10);if(!r&&!i){var o=V.lookupPath(n,{follow_mount:!1});if(n=o.path,a=o.node,V.isMountpoint(a))throw new V.ErrnoError(10);if(!V.isDir(a.mode))throw new V.ErrnoError(54)}var s={type:e,opts:t,mountpoint:n,mounts:[]},c=e.mount(s);return c.mount=s,s.root=c,r?V.root=c:a&&(a.mounted=s,a.mount&&a.mount.mounts.push(s)),c},unmount(e){var t=V.lookupPath(e,{follow_mount:!1});if(!V.isMountpoint(t.node))throw new V.ErrnoError(28);var n=t.node,r=n.mounted,i=V.getMounts(r);Object.keys(V.nameTable).forEach(e=>{for(var t=V.nameTable[e];t;){var n=t.name_next;i.includes(t.mount)&&V.destroyNode(t),t=n}}),n.mounted=null;var a=n.mount.mounts.indexOf(r);n.mount.mounts.splice(a,1)},lookup(e,t){return e.node_ops.lookup(e,t)},mknod(e,t,n){var r=V.lookupPath(e,{parent:!0}).node,i=z.basename(e);if(!i||i===`.`||i===`..`)throw new V.ErrnoError(28);var a=V.mayCreate(r,i);if(a)throw new V.ErrnoError(a);if(!r.node_ops.mknod)throw new V.ErrnoError(63);return r.node_ops.mknod(r,i,t,n)},create(e,t){return t=t===void 0?438:t,t&=4095,t|=32768,V.mknod(e,t,0)},mkdir(e,t){return t=t===void 0?511:t,t&=1023,t|=16384,V.mknod(e,t,0)},mkdirTree(e,t){for(var n=e.split(`/`),r=``,i=0;i<n.length;++i)if(n[i]){r+=`/`+n[i];try{V.mkdir(r,t)}catch(e){if(e.errno!=20)throw e}}},mkdev(e,t,n){return n===void 0&&(n=t,t=438),t|=8192,V.mknod(e,t,n)},symlink(e,t){if(!Ae.resolve(e))throw new V.ErrnoError(44);var n=V.lookupPath(t,{parent:!0}).node;if(!n)throw new V.ErrnoError(44);var r=z.basename(t),i=V.mayCreate(n,r);if(i)throw new V.ErrnoError(i);if(!n.node_ops.symlink)throw new V.ErrnoError(63);return n.node_ops.symlink(n,r,e)},rename(e,t){var n=z.dirname(e),r=z.dirname(t),i=z.basename(e),a=z.basename(t),o=V.lookupPath(e,{parent:!0}),s=o.node,c;if(o=V.lookupPath(t,{parent:!0}),c=o.node,!s||!c)throw new V.ErrnoError(44);if(s.mount!==c.mount)throw new V.ErrnoError(75);var l=V.lookupNode(s,i),u=Ae.relative(e,r);if(u.charAt(0)!==`.`)throw new V.ErrnoError(28);if(u=Ae.relative(t,n),u.charAt(0)!==`.`)throw new V.ErrnoError(55);var d;try{d=V.lookupNode(c,a)}catch{}if(l!==d){var f=V.isDir(l.mode),p=V.mayDelete(s,i,f);if(p||(p=d?V.mayDelete(c,a,f):V.mayCreate(c,a),p))throw new V.ErrnoError(p);if(!s.node_ops.rename)throw new V.ErrnoError(63);if(V.isMountpoint(l)||d&&V.isMountpoint(d))throw new V.ErrnoError(10);if(c!==s&&(p=V.nodePermissions(s,`w`),p))throw new V.ErrnoError(p);V.hashRemoveNode(l);try{s.node_ops.rename(l,c,a),l.parent=c}catch(e){throw e}finally{V.hashAddNode(l)}}},rmdir(e){var t=V.lookupPath(e,{parent:!0}).node,n=z.basename(e),r=V.lookupNode(t,n),i=V.mayDelete(t,n,!0);if(i)throw new V.ErrnoError(i);if(!t.node_ops.rmdir)throw new V.ErrnoError(63);if(V.isMountpoint(r))throw new V.ErrnoError(10);t.node_ops.rmdir(t,n),V.destroyNode(r)},readdir(e){var t=V.lookupPath(e,{follow:!0}).node;if(!t.node_ops.readdir)throw new V.ErrnoError(54);return t.node_ops.readdir(t)},unlink(e){var t=V.lookupPath(e,{parent:!0}).node;if(!t)throw new V.ErrnoError(44);var n=z.basename(e),r=V.lookupNode(t,n),i=V.mayDelete(t,n,!1);if(i)throw new V.ErrnoError(i);if(!t.node_ops.unlink)throw new V.ErrnoError(63);if(V.isMountpoint(r))throw new V.ErrnoError(10);t.node_ops.unlink(t,n),V.destroyNode(r)},readlink(e){var t=V.lookupPath(e).node;if(!t)throw new V.ErrnoError(44);if(!t.node_ops.readlink)throw new V.ErrnoError(28);return Ae.resolve(V.getPath(t.parent),t.node_ops.readlink(t))},stat(e,t){var n=V.lookupPath(e,{follow:!t}).node;if(!n)throw new V.ErrnoError(44);if(!n.node_ops.getattr)throw new V.ErrnoError(63);return n.node_ops.getattr(n)},lstat(e){return V.stat(e,!0)},chmod(e,t,n){var r=typeof e==`string`?V.lookupPath(e,{follow:!n}).node:e;if(!r.node_ops.setattr)throw new V.ErrnoError(63);r.node_ops.setattr(r,{mode:t&4095|r.mode&-4096,timestamp:Date.now()})},lchmod(e,t){V.chmod(e,t,!0)},fchmod(e,t){var n=V.getStreamChecked(e);V.chmod(n.node,t)},chown(e,t,n,r){var i=typeof e==`string`?V.lookupPath(e,{follow:!r}).node:e;if(!i.node_ops.setattr)throw new V.ErrnoError(63);i.node_ops.setattr(i,{timestamp:Date.now()})},lchown(e,t,n){V.chown(e,t,n,!0)},fchown(e,t,n){var r=V.getStreamChecked(e);V.chown(r.node,t,n)},truncate(e,t){if(t<0)throw new V.ErrnoError(28);var n=typeof e==`string`?V.lookupPath(e,{follow:!0}).node:e;if(!n.node_ops.setattr)throw new V.ErrnoError(63);if(V.isDir(n.mode))throw new V.ErrnoError(31);if(!V.isFile(n.mode))throw new V.ErrnoError(28);var r=V.nodePermissions(n,`w`);if(r)throw new V.ErrnoError(r);n.node_ops.setattr(n,{size:t,timestamp:Date.now()})},ftruncate(e,t){var n=V.getStreamChecked(e);if(!(n.flags&2097155))throw new V.ErrnoError(28);V.truncate(n.node,t)},utime(e,t,n){var r=V.lookupPath(e,{follow:!0}).node;r.node_ops.setattr(r,{timestamp:Math.max(t,n)})},open(e,t,n){if(e===``)throw new V.ErrnoError(44);t=typeof t==`string`?qe(t):t,t&64?(n=n===void 0?438:n,n=n&4095|32768):n=0;var i;if(typeof e==`object`)i=e;else{e=z.normalize(e);try{i=V.lookupPath(e,{follow:!(t&131072)}).node}catch{}}var a=!1;if(t&64){if(i){if(t&128)throw new V.ErrnoError(20)}else i=V.mknod(e,n,0),a=!0}if(!i)throw new V.ErrnoError(44);if(V.isChrdev(i.mode)&&(t&=-513),t&65536&&!V.isDir(i.mode))throw new V.ErrnoError(54);if(!a){var o=V.mayOpen(i,t);if(o)throw new V.ErrnoError(o)}t&512&&!a&&V.truncate(i,0),t&=-131713;var s=V.createStream({node:i,path:V.getPath(i),flags:t,seekable:!0,position:0,stream_ops:i.stream_ops,ungotten:[],error:!1});return s.stream_ops.open&&s.stream_ops.open(s),r.logReadFiles&&!(t&1)&&(e in V.readFiles||(V.readFiles[e]=1)),s},close(e){if(V.isClosed(e))throw new V.ErrnoError(8);e.getdents&&=null;try{e.stream_ops.close&&e.stream_ops.close(e)}catch(e){throw e}finally{V.closeStream(e.fd)}e.fd=null},isClosed(e){return e.fd===null},llseek(e,t,n){if(V.isClosed(e))throw new V.ErrnoError(8);if(!e.seekable||!e.stream_ops.llseek)throw new V.ErrnoError(70);if(n!=0&&n!=1&&n!=2)throw new V.ErrnoError(28);return e.position=e.stream_ops.llseek(e,t,n),e.ungotten=[],e.position},read(e,t,n,r,i){if(r<0||i<0)throw new V.ErrnoError(28);if(V.isClosed(e)||(e.flags&2097155)==1)throw new V.ErrnoError(8);if(V.isDir(e.node.mode))throw new V.ErrnoError(31);if(!e.stream_ops.read)throw new V.ErrnoError(28);var a=i!==void 0;if(!a)i=e.position;else if(!e.seekable)throw new V.ErrnoError(70);var o=e.stream_ops.read(e,t,n,r,i);return a||(e.position+=o),o},write(e,t,n,r,i,a){if(r<0||i<0)throw new V.ErrnoError(28);if(V.isClosed(e)||!(e.flags&2097155))throw new V.ErrnoError(8);if(V.isDir(e.node.mode))throw new V.ErrnoError(31);if(!e.stream_ops.write)throw new V.ErrnoError(28);e.seekable&&e.flags&1024&&V.llseek(e,0,2);var o=i!==void 0;if(!o)i=e.position;else if(!e.seekable)throw new V.ErrnoError(70);var s=e.stream_ops.write(e,t,n,r,i,a);return o||(e.position+=s),s},allocate(e,t,n){if(V.isClosed(e))throw new V.ErrnoError(8);if(t<0||n<=0)throw new V.ErrnoError(28);if(!(e.flags&2097155))throw new V.ErrnoError(8);if(!V.isFile(e.node.mode)&&!V.isDir(e.node.mode))throw new V.ErrnoError(43);if(!e.stream_ops.allocate)throw new V.ErrnoError(138);e.stream_ops.allocate(e,t,n)},mmap(e,t,n,r,i){if(r&2&&!(i&2)&&(e.flags&2097155)!=2||(e.flags&2097155)==1)throw new V.ErrnoError(2);if(!e.stream_ops.mmap)throw new V.ErrnoError(43);if(!t)throw new V.ErrnoError(28);return e.stream_ops.mmap(e,t,n,r,i)},msync(e,t,n,r,i){return e.stream_ops.msync?e.stream_ops.msync(e,t,n,r,i):0},ioctl(e,t,n){if(!e.stream_ops.ioctl)throw new V.ErrnoError(59);return e.stream_ops.ioctl(e,t,n)},readFile(e,t={}){if(t.flags=t.flags||0,t.encoding=t.encoding||`binary`,t.encoding!==`utf8`&&t.encoding!==`binary`)throw Error(`Invalid encoding type "${t.encoding}"`);var n,r=V.open(e,t.flags),i=V.stat(e).size,a=new Uint8Array(i);return V.read(r,a,0,i,0),t.encoding===`utf8`?n=Me(a):t.encoding===`binary`&&(n=a),V.close(r),n},writeFile(e,t,n={}){n.flags=n.flags||577;var r=V.open(e,n.flags,n.mode);if(typeof t==`string`){var i=new Uint8Array(Pe(t)+1),a=Fe(t,i,0,i.length);V.write(r,i,0,a,void 0,n.canOwn)}else if(ArrayBuffer.isView(t))V.write(r,t,0,t.byteLength,void 0,n.canOwn);else throw Error(`Unsupported data type`);V.close(r)},cwd:()=>V.currentPath,chdir(e){var t=V.lookupPath(e,{follow:!0});if(t.node===null)throw new V.ErrnoError(44);if(!V.isDir(t.node.mode))throw new V.ErrnoError(54);var n=V.nodePermissions(t.node,`x`);if(n)throw new V.ErrnoError(n);V.currentPath=t.path},createDefaultDirectories(){V.mkdir(`/tmp`),V.mkdir(`/home`),V.mkdir(`/home/web_user`)},createDefaultDevices(){V.mkdir(`/dev`),V.registerDevice(V.makedev(1,3),{read:()=>0,write:(e,t,n,r,i)=>r}),V.mkdev(`/dev/null`,V.makedev(1,3)),Re.register(V.makedev(5,0),Re.default_tty_ops),Re.register(V.makedev(6,0),Re.default_tty1_ops),V.mkdev(`/dev/tty`,V.makedev(5,0)),V.mkdev(`/dev/tty1`,V.makedev(6,0));var e=new Uint8Array(1024),t=0,n=()=>(t===0&&(t=ke(e).byteLength),e[--t]);V.createDevice(`/dev`,`random`,n),V.createDevice(`/dev`,`urandom`,n),V.mkdir(`/dev/shm`),V.mkdir(`/dev/shm/tmp`)},createSpecialDirectories(){V.mkdir(`/proc`);var e=V.mkdir(`/proc/self`);V.mkdir(`/proc/self/fd`),V.mount({mount(){var t=V.createNode(e,`fd`,16895,73);return t.node_ops={lookup(e,t){var n=+t,r=V.getStreamChecked(n),i={parent:null,mount:{mountpoint:`fake`},node_ops:{readlink:()=>r.path}};return i.parent=i,i}},t}},{},`/proc/self/fd`)},createStandardStreams(e,t,n){e?V.createDevice(`/dev`,`stdin`,e):V.symlink(`/dev/tty`,`/dev/stdin`),t?V.createDevice(`/dev`,`stdout`,null,t):V.symlink(`/dev/tty`,`/dev/stdout`),n?V.createDevice(`/dev`,`stderr`,null,n):V.symlink(`/dev/tty1`,`/dev/stderr`),V.open(`/dev/stdin`,0),V.open(`/dev/stdout`,1),V.open(`/dev/stderr`,1)},staticInit(){[44].forEach(e=>{V.genericErrors[e]=new V.ErrnoError(e),V.genericErrors[e].stack=`<generic error, no stack>`}),V.nameTable=Array(4096),V.mount(B,{},`/`),V.createDefaultDirectories(),V.createDefaultDevices(),V.createSpecialDirectories(),V.filesystems={MEMFS:B}},init(e,t,n){V.initialized=!0,e??=r.stdin,t??=r.stdout,n??=r.stderr,V.createStandardStreams(e,t,n)},quit(){V.initialized=!1;for(var e=0;e<V.streams.length;e++){var t=V.streams[e];t&&V.close(t)}},findObject(e,t){var n=V.analyzePath(e,t);return n.exists?n.object:null},analyzePath(e,t){try{var n=V.lookupPath(e,{follow:!t});e=n.path}catch{}var r={isRoot:!1,exists:!1,error:0,name:null,path:null,object:null,parentExists:!1,parentPath:null,parentObject:null};try{var n=V.lookupPath(e,{parent:!0});r.parentExists=!0,r.parentPath=n.path,r.parentObject=n.node,r.name=z.basename(e),n=V.lookupPath(e,{follow:!t}),r.exists=!0,r.path=n.path,r.object=n.node,r.name=n.node.name,r.isRoot=n.path===`/`}catch(e){r.error=e.errno}return r},createPath(e,t,n,r){e=typeof e==`string`?e:V.getPath(e);for(var i=t.split(`/`).reverse();i.length;){var a=i.pop();if(a){var o=z.join2(e,a);try{V.mkdir(o)}catch{}e=o}}return o},createFile(e,t,n,r,i){var a=z.join2(typeof e==`string`?e:V.getPath(e),t),o=Je(r,i);return V.create(a,o)},createDataFile(e,t,n,r,i,a){var o=t;e&&(e=typeof e==`string`?e:V.getPath(e),o=t?z.join2(e,t):e);var s=Je(r,i),c=V.create(o,s);if(n){if(typeof n==`string`){for(var l=Array(n.length),u=0,d=n.length;u<d;++u)l[u]=n.charCodeAt(u);n=l}V.chmod(c,s|146);var f=V.open(c,577);V.write(f,n,0,n.length,0,a),V.close(f),V.chmod(c,s)}},createDevice(e,t,n,r){var i=z.join2(typeof e==`string`?e:V.getPath(e),t),a=Je(!!n,!!r);V.createDevice.major??=64;var o=V.makedev(V.createDevice.major++,0);return V.registerDevice(o,{open(e){e.seekable=!1},close(e){r?.buffer?.length&&r(10)},read(e,t,r,i,a){for(var o=0,s=0;s<i;s++){var c;try{c=n()}catch{throw new V.ErrnoError(29)}if(c===void 0&&o===0)throw new V.ErrnoError(6);if(c==null)break;o++,t[r+s]=c}return o&&(e.node.timestamp=Date.now()),o},write(e,t,n,i,a){for(var o=0;o<i;o++)try{r(t[n+o])}catch{throw new V.ErrnoError(29)}return i&&(e.node.timestamp=Date.now()),o}}),V.mkdev(i,a,o)},forceLoadFile(e){if(e.isDevice||e.isFolder||e.link||e.contents)return!0;if(typeof XMLHttpRequest<`u`)throw Error(`Lazy loading should have been performed (contents set) in createLazyFile, but it was not. Lazy loading only works in web workers. Use --embed-file or --preload-file in emcc on the main thread.`);try{e.contents=g(e.url),e.usedBytes=e.contents.length}catch{throw new V.ErrnoError(29)}},createLazyFile(e,t,n,r,i){class a{constructor(){this.lengthKnown=!1,this.chunks=[]}get(e){if(!(e>this.length-1||e<0)){var t=e%this.chunkSize,n=e/this.chunkSize|0;return this.getter(n)[t]}}setDataGetter(e){this.getter=e}cacheLength(){var e=new XMLHttpRequest;if(e.open(`HEAD`,n,!1),e.send(null),!(e.status>=200&&e.status<300||e.status===304))throw Error(`Couldn't load `+n+`. Status: `+e.status);var t=Number(e.getResponseHeader(`Content-length`)),r,i=(r=e.getResponseHeader(`Accept-Ranges`))&&r===`bytes`,a=(r=e.getResponseHeader(`Content-Encoding`))&&r===`gzip`,o=1048576;i||(o=t);var s=(e,r)=>{if(e>r)throw Error(`invalid range (`+e+`, `+r+`) or no bytes requested!`);if(r>t-1)throw Error(`only `+t+` bytes available! programmer error!`);var i=new XMLHttpRequest;if(i.open(`GET`,n,!1),t!==o&&i.setRequestHeader(`Range`,`bytes=`+e+`-`+r),i.responseType=`arraybuffer`,i.overrideMimeType&&i.overrideMimeType(`text/plain; charset=x-user-defined`),i.send(null),!(i.status>=200&&i.status<300||i.status===304))throw Error(`Couldn't load `+n+`. Status: `+i.status);return i.response===void 0?Ie(i.responseText||``,!0):new Uint8Array(i.response||[])},c=this;c.setDataGetter(e=>{var n=e*o,r=(e+1)*o-1;if(r=Math.min(r,t-1),c.chunks[e]===void 0&&(c.chunks[e]=s(n,r)),c.chunks[e]===void 0)throw Error(`doXHR failed!`);return c.chunks[e]}),(a||!t)&&(o=t=1,t=this.getter(0).length,o=t,y(`LazyFiles on gzip forces download of the whole file when length is accessed`)),this._length=t,this._chunkSize=o,this.lengthKnown=!0}get length(){return this.lengthKnown||this.cacheLength(),this._length}get chunkSize(){return this.lengthKnown||this.cacheLength(),this._chunkSize}}if(typeof XMLHttpRequest<`u`){if(!c)throw`Cannot do synchronous binary XHRs outside webworkers in modern browsers. Use --embed-file or --preload-file in emcc`;var o={isDevice:!1,contents:new a}}else var o={isDevice:!1,url:n};var s=V.createFile(e,t,o,r,i);o.contents?s.contents=o.contents:o.url&&(s.contents=null,s.url=o.url),Object.defineProperties(s,{usedBytes:{get:function(){return this.contents.length}}});var l={};Object.keys(s.stream_ops).forEach(e=>{var t=s.stream_ops[e];l[e]=(...e)=>(V.forceLoadFile(s),t(...e))});function u(e,t,n,r,i){var a=e.node.contents;if(i>=a.length)return 0;var o=Math.min(a.length-i,r);if(a.slice)for(var s=0;s<o;s++)t[n+s]=a[i+s];else for(var s=0;s<o;s++)t[n+s]=a.get(i+s);return o}return l.read=(e,t,n,r,i)=>(V.forceLoadFile(s),u(e,t,n,r,i)),l.mmap=(e,t,n,r,i)=>{V.forceLoadFile(s);var a=Ve(t);if(!a)throw new V.ErrnoError(48);return u(e,T,a,t,n),{ptr:a,allocated:!0}},s.stream_ops=l,s}},Ye=(e,t)=>e?Me(E,e,t):``,Xe={DEFAULT_POLLMASK:5,calculateAt(e,t,n){if(z.isAbs(t))return t;var r=e===-100?V.cwd():Xe.getStreamFromFD(e).path;if(t.length==0){if(!n)throw new V.ErrnoError(44);return r}return z.join2(r,t)},doStat(e,t,n){var r=e(t);k[n>>2]=r.dev,k[n+4>>2]=r.mode,A[n+8>>2]=r.nlink,k[n+12>>2]=r.uid,k[n+16>>2]=r.gid,k[n+20>>2]=r.rdev,Ee=[r.size>>>0,(I=r.size,+Math.abs(I)>=1?I>0?Math.floor(I/4294967296)>>>0:~~+Math.ceil((I-+(~~I>>>0))/4294967296)>>>0:0)],k[n+24>>2]=Ee[0],k[n+28>>2]=Ee[1],k[n+32>>2]=4096,k[n+36>>2]=r.blocks;var i=r.atime.getTime(),a=r.mtime.getTime(),o=r.ctime.getTime();return Ee=[Math.floor(i/1e3)>>>0,(I=Math.floor(i/1e3),+Math.abs(I)>=1?I>0?Math.floor(I/4294967296)>>>0:~~+Math.ceil((I-+(~~I>>>0))/4294967296)>>>0:0)],k[n+40>>2]=Ee[0],k[n+44>>2]=Ee[1],A[n+48>>2]=i%1e3*1e3*1e3,Ee=[Math.floor(a/1e3)>>>0,(I=Math.floor(a/1e3),+Math.abs(I)>=1?I>0?Math.floor(I/4294967296)>>>0:~~+Math.ceil((I-+(~~I>>>0))/4294967296)>>>0:0)],k[n+56>>2]=Ee[0],k[n+60>>2]=Ee[1],A[n+64>>2]=a%1e3*1e3*1e3,Ee=[Math.floor(o/1e3)>>>0,(I=Math.floor(o/1e3),+Math.abs(I)>=1?I>0?Math.floor(I/4294967296)>>>0:~~+Math.ceil((I-+(~~I>>>0))/4294967296)>>>0:0)],k[n+72>>2]=Ee[0],k[n+76>>2]=Ee[1],A[n+80>>2]=o%1e3*1e3*1e3,Ee=[r.ino>>>0,(I=r.ino,+Math.abs(I)>=1?I>0?Math.floor(I/4294967296)>>>0:~~+Math.ceil((I-+(~~I>>>0))/4294967296)>>>0:0)],k[n+88>>2]=Ee[0],k[n+92>>2]=Ee[1],0},doMsync(e,t,n,r,i){if(!V.isFile(t.node.mode))throw new V.ErrnoError(43);if(r&2)return 0;var a=E.slice(e,e+n);V.msync(t,a,i,n,r)},getStreamFromFD(e){return V.getStreamChecked(e)},varargs:void 0,getStr(e){return Ye(e)}};function Ze(e,t){try{return e=Xe.getStr(e),V.chmod(e,t),0}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function Qe(e,t,n,r){try{if(t=Xe.getStr(t),t=Xe.calculateAt(e,t),n&-8)return-28;var i=V.lookupPath(t,{follow:!0}).node;if(!i)return-44;var a=``;return n&4&&(a+=`r`),n&2&&(a+=`w`),n&1&&(a+=`x`),a&&V.nodePermissions(i,a)?-2:0}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function $e(){var e=k[Xe.varargs>>2];return Xe.varargs+=4,e}var et=$e;function tt(e,t,n){Xe.varargs=n;try{var r=Xe.getStreamFromFD(e);switch(t){case 0:var i=$e();if(i<0)return-28;for(;V.streams[i];)i++;return V.dupStream(r,i).fd;case 1:case 2:return 0;case 3:return r.flags;case 4:var i=$e();return r.flags|=i,0;case 12:var i=et(),a=0;return D[i+a>>1]=2,0;case 13:case 14:return 0}return-28}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function nt(e,t){try{var n=Xe.getStreamFromFD(e);return Xe.doStat(V.stat,n.path,t)}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function rt(e,t,n){Xe.varargs=n;try{var r=Xe.getStreamFromFD(e);switch(t){case 21509:return r.tty?0:-59;case 21505:if(!r.tty)return-59;if(r.tty.ops.ioctl_tcgets){var i=r.tty.ops.ioctl_tcgets(r),a=et();k[a>>2]=i.c_iflag||0,k[a+4>>2]=i.c_oflag||0,k[a+8>>2]=i.c_cflag||0,k[a+12>>2]=i.c_lflag||0;for(var o=0;o<32;o++)T[a+o+17]=i.c_cc[o]||0;return 0}return 0;case 21510:case 21511:case 21512:return r.tty?0:-59;case 21506:case 21507:case 21508:if(!r.tty)return-59;if(r.tty.ops.ioctl_tcsets){for(var a=et(),s=k[a>>2],c=k[a+4>>2],l=k[a+8>>2],u=k[a+12>>2],d=[],o=0;o<32;o++)d.push(T[a+o+17]);return r.tty.ops.ioctl_tcsets(r.tty,t,{c_iflag:s,c_oflag:c,c_cflag:l,c_lflag:u,c_cc:d})}return 0;case 21519:if(!r.tty)return-59;var a=et();return k[a>>2]=0,0;case 21520:return r.tty?-28:-59;case 21531:var a=et();return V.ioctl(r,t,a);case 21523:if(!r.tty)return-59;if(r.tty.ops.ioctl_tiocgwinsz){var f=r.tty.ops.ioctl_tiocgwinsz(r.tty),a=et();D[a>>1]=f[0],D[a+2>>1]=f[1]}return 0;case 21524:return r.tty?0:-59;case 21515:return r.tty?0:-59;default:return-28}}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function it(e,t){try{return e=Xe.getStr(e),Xe.doStat(V.lstat,e,t)}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function at(e,t,n,r){try{t=Xe.getStr(t);var i=r&256,a=r&4096;return r&=-6401,t=Xe.calculateAt(e,t,a),Xe.doStat(i?V.lstat:V.stat,t,n)}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function ot(e,t,n,r){Xe.varargs=r;try{t=Xe.getStr(t),t=Xe.calculateAt(e,t);var i=r?$e():0;return V.open(t,n,i).fd}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function st(e){try{return e=Xe.getStr(e),V.rmdir(e),0}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function ct(e,t){try{return e=Xe.getStr(e),Xe.doStat(V.stat,e,t)}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}function lt(e,t,n){try{return t=Xe.getStr(t),t=Xe.calculateAt(e,t),n===0?V.unlink(t):n===512?V.rmdir(t):ge(`Invalid flags passed to unlinkat`),0}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}var ut=()=>{ge(``)},dt=(e,t,n,r,i)=>{},ft=()=>{for(var e=Array(256),t=0;t<256;++t)e[t]=String.fromCharCode(t);pt=e},pt,mt=e=>{for(var t=``,n=e;E[n];)t+=pt[E[n++]];return t},ht={},gt={},_t={},vt,yt=e=>{throw new vt(e)},bt,xt=e=>{throw new bt(e)},St=(e,t,n)=>{e.forEach(e=>_t[e]=t);function r(t){var r=n(t);r.length!==e.length&&xt(`Mismatched type converter count`);for(var i=0;i<e.length;++i)wt(e[i],r[i])}var i=Array(t.length),a=[],o=0;t.forEach((e,t)=>{gt.hasOwnProperty(e)?i[t]=gt[e]:(a.push(e),ht.hasOwnProperty(e)||(ht[e]=[]),ht[e].push(()=>{i[t]=gt[e],++o,o===a.length&&r(i)}))}),a.length===0&&r(i)};function Ct(e,t,n={}){var r=t.name;if(e||yt(`type "${r}" must have a positive integer typeid pointer`),gt.hasOwnProperty(e)){if(n.ignoreDuplicateRegistrations)return;yt(`Cannot register type '${r}' twice`)}if(gt[e]=t,delete _t[e],ht.hasOwnProperty(e)){var i=ht[e];delete ht[e],i.forEach(e=>e())}}function wt(e,t,n={}){return Ct(e,t,n)}var Tt=8,Et=(e,t,n,r)=>{t=mt(t),wt(e,{name:t,fromWireType:function(e){return!!e},toWireType:function(e,t){return t?n:r},argPackAdvance:Tt,readValueFromPointer:function(e){return this.fromWireType(E[e])},destructorFunction:null})},Dt=[],Ot=[],kt=e=>{e>9&&--Ot[e+1]===0&&(Ot[e]=void 0,Dt.push(e))},At=()=>Ot.length/2-5-Dt.length,jt=()=>{Ot.push(0,1,void 0,1,null,1,!0,1,!1,1),r.count_emval_handles=At},Mt={toValue:e=>(e||yt(`Cannot use deleted val. handle = `+e),Ot[e]),toHandle:e=>{switch(e){case void 0:return 2;case null:return 4;case!0:return 6;case!1:return 8;default:{let t=Dt.pop()||Ot.length;return Ot[t]=e,Ot[t+1]=1,t}}}};function Nt(e){return this.fromWireType(A[e>>2])}var Pt={name:`emscripten::val`,fromWireType:e=>{var t=Mt.toValue(e);return kt(e),t},toWireType:(e,t)=>Mt.toHandle(t),argPackAdvance:Tt,readValueFromPointer:Nt,destructorFunction:null},Ft=e=>wt(e,Pt),It=(e,t)=>{switch(t){case 4:return function(e){return this.fromWireType(j[e>>2])};case 8:return function(e){return this.fromWireType(ee[e>>3])};default:throw TypeError(`invalid float width (${t}): ${e}`)}},Lt=(e,t,n)=>{t=mt(t),wt(e,{name:t,fromWireType:e=>e,toWireType:(e,t)=>t,argPackAdvance:Tt,readValueFromPointer:It(t,n),destructorFunction:null})},Rt=(e,t)=>Object.defineProperty(t,"name",{value:e}),zt=e=>{for(;e.length;){var t=e.pop();e.pop()(t)}};function Bt(e){for(var t=1;t<e.length;++t)if(e[t]!==null&&e[t].destructorFunction===void 0)return!0;return!1}function Vt(e,t){if(!(e instanceof Function))throw TypeError(`new_ called with constructor type ${typeof e} which is not a function`);var n=Rt(e.name||`unknownFunctionName`,function(){});n.prototype=e.prototype;var r=new n,i=e.apply(r,t);return i instanceof Object?i:r}function Ht(e,t,n,r){var i=Bt(e),a=e.length-2,o=[],s=[`fn`];t&&s.push(`thisWired`);for(var c=0;c<a;++c)o.push(`arg${c}`),s.push(`arg${c}Wired`);o=o.join(`,`),s=s.join(`,`);var l=`return function (${o}) {\n`;i&&(l+=`var destructors = [];
`);var u=i?`destructors`:`null`,d=[`humanName`,`throwBindingError`,`invoker`,`fn`,`runDestructors`,`retType`,`classParam`];t&&(l+=`var thisWired = classParam['toWireType'](${u}, this);\n`);for(var c=0;c<a;++c)l+=`var arg${c}Wired = argType${c}['toWireType'](${u}, arg${c});\n`,d.push(`argType${c}`);if(l+=(n||r?`var rv = `:``)+`invoker(${s});\n`,i)l+=`runDestructors(destructors);
`;else for(var c=t?1:2;c<e.length;++c){var f=c===1?`thisWired`:`arg`+(c-2)+`Wired`;e[c].destructorFunction!==null&&(l+=`${f}_dtor(${f});\n`,d.push(`${f}_dtor`))}return n&&(l+=`var ret = retType['fromWireType'](rv);
return ret;
`),l+=`}
`,[d,l]}function Ut(e,t,n,r,i,a){var o=t.length;o<2&&yt(`argTypes array size mismatch! Must at least get return value and 'this' types!`);for(var s=t[1]!==null&&n!==null,c=Bt(t),l=t[0].name!==`void`,u=[e,yt,r,i,zt,t[0],t[1]],d=0;d<o-2;++d)u.push(t[d+2]);if(!c)for(var d=s?1:2;d<t.length;++d)t[d].destructorFunction!==null&&u.push(t[d].destructorFunction);let[f,p]=Ht(t,s,l,a);return f.push(p),Rt(e,Vt(Function,f)(...u))}var Wt=(e,t,n)=>{if(e[t].overloadTable===void 0){var r=e[t];e[t]=function(...r){return e[t].overloadTable.hasOwnProperty(r.length)||yt(`Function '${n}' called with an invalid number of arguments (${r.length}) - expects one of (${e[t].overloadTable})!`),e[t].overloadTable[r.length].apply(this,r)},e[t].overloadTable=[],e[t].overloadTable[r.argCount]=r}},Gt=(e,t,n)=>{r.hasOwnProperty(e)?((n===void 0||r[e].overloadTable!==void 0&&r[e].overloadTable[n]!==void 0)&&yt(`Cannot register public name '${e}' twice`),Wt(r,e,e),r.hasOwnProperty(n)&&yt(`Cannot register multiple overloads of a function with the same number of arguments (${n})!`),r[e].overloadTable[n]=t):(r[e]=t,n!==void 0&&(r[e].numArguments=n))},Kt=(e,t)=>{for(var n=[],r=0;r<e;r++)n.push(A[t+r*4>>2]);return n},qt=(e,t,n)=>{r.hasOwnProperty(e)||xt(`Replacing nonexistent public symbol`),r[e].overloadTable!==void 0&&n!==void 0?r[e].overloadTable[n]=t:(r[e]=t,r[e].argCount=n)},Jt=(e,t,n)=>{e=e.replace(/p/g,`i`);var i=r[`dynCall_`+e];return i(t,...n)},Yt=[],Xt,Zt=e=>{var t=Yt[e];return t||(e>=Yt.length&&(Yt.length=e+1),Yt[e]=t=Xt.get(e)),t},Qt=(e,t,n=[])=>e.includes(`j`)?Jt(e,t,n):Zt(t)(...n),$t=(e,t)=>(...n)=>Qt(e,t,n),en=(e,t)=>{e=mt(e);function n(){return e.includes(`j`)?$t(e,t):Zt(t)}var r=n();return typeof r!=`function`&&yt(`unknown function pointer with signature ${e}: ${t}`),r},tn=(e,t)=>{var n=Rt(t,function(e){this.name=t,this.message=e;var n=Error(e).stack;n!==void 0&&(this.stack=this.toString()+`
`+n.replace(/^Error(:[^\n]*)?\n/,``))});return n.prototype=Object.create(e.prototype),n.prototype.constructor=n,n.prototype.toString=function(){return this.message===void 0?this.name:`${this.name}: ${this.message}`},n},nn,rn=e=>{var t=kr(e),n=mt(t);return jr(t),n},an=(e,t)=>{var n=[],r={};function i(e){if(!r[e]&&!gt[e]){if(_t[e]){_t[e].forEach(i);return}n.push(e),r[e]=!0}}throw t.forEach(i),new nn(`${e}: `+n.map(rn).join([`, `]))},on=e=>{e=e.trim();let t=e.indexOf(`(`);return t===-1?e:e.substr(0,t)},sn=(e,t,n,r,i,a,o,s)=>{var c=Kt(t,n);e=mt(e),e=on(e),i=en(r,i),Gt(e,function(){an(`Cannot call ${e} due to unbound types`,c)},t-1),St([],c,n=>{var r=[n[0],null].concat(n.slice(1));return qt(e,Ut(e,r,null,i,a,o),t-1),[]})},cn=(e,t,n)=>{switch(t){case 1:return n?e=>T[e]:e=>E[e];case 2:return n?e=>D[e>>1]:e=>O[e>>1];case 4:return n?e=>k[e>>2]:e=>A[e>>2];default:throw TypeError(`invalid integer width (${t}): ${e}`)}},ln=(e,t,n,r,i)=>{t=mt(t),i===-1&&(i=4294967295);var a=e=>e;if(r===0){var o=32-8*n;a=e=>e<<o>>>o}var s=t.includes(`unsigned`)?function(e,t){return this.name,t>>>0}:function(e,t){return this.name,t};wt(e,{name:t,fromWireType:a,toWireType:s,argPackAdvance:Tt,readValueFromPointer:cn(t,n,r!==0),destructorFunction:null})},un=(e,t,n)=>{var r=[Int8Array,Uint8Array,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array][t];function i(e){var t=A[e>>2],n=A[e+4>>2];return new r(T.buffer,n,t)}n=mt(n),wt(e,{name:n,fromWireType:i,argPackAdvance:Tt,readValueFromPointer:i},{ignoreDuplicateRegistrations:!0})},dn=(e,t,n)=>Fe(e,E,t,n),fn=(e,t)=>{t=mt(t);var n=t===`std::string`;wt(e,{name:t,fromWireType(e){var t=A[e>>2],r=e+4,i;if(n)for(var a=r,o=0;o<=t;++o){var s=r+o;if(o==t||E[s]==0){var c=s-a,l=Ye(a,c);i===void 0?i=l:(i+=`\0`,i+=l),a=s+1}}else{for(var u=Array(t),o=0;o<t;++o)u[o]=String.fromCharCode(E[r+o]);i=u.join(``)}return jr(e),i},toWireType(e,t){t instanceof ArrayBuffer&&(t=new Uint8Array(t));var r,i=typeof t==`string`;i||t instanceof Uint8Array||t instanceof Uint8ClampedArray||t instanceof Int8Array||yt(`Cannot pass non-string to std::string`),r=n&&i?Pe(t):t.length;var a=Ar(4+r+1),o=a+4;if(A[a>>2]=r,n&&i)dn(t,o,r+1);else if(i)for(var s=0;s<r;++s){var c=t.charCodeAt(s);c>255&&(jr(o),yt(`String has UTF-16 code units that do not fit in 8 bits`)),E[o+s]=c}else for(var s=0;s<r;++s)E[o+s]=t[s];return e!==null&&e.push(jr,a),a},argPackAdvance:Tt,readValueFromPointer:Nt,destructorFunction(e){jr(e)}})},pn=typeof TextDecoder<`u`?new TextDecoder(`utf-16le`):void 0,mn=(e,t)=>{for(var n=e,r=n>>1,i=r+t/2;!(r>=i)&&O[r];)++r;if(n=r<<1,n-e>32&&pn)return pn.decode(E.subarray(e,n));for(var a=``,o=0;!(o>=t/2);++o){var s=D[e+o*2>>1];if(s==0)break;a+=String.fromCharCode(s)}return a},hn=(e,t,n)=>{if(n??=2147483647,n<2)return 0;n-=2;for(var r=t,i=n<e.length*2?n/2:e.length,a=0;a<i;++a){var o=e.charCodeAt(a);D[t>>1]=o,t+=2}return D[t>>1]=0,t-r},gn=e=>e.length*2,_n=(e,t)=>{for(var n=0,r=``;!(n>=t/4);){var i=k[e+n*4>>2];if(i==0)break;if(++n,i>=65536){var a=i-65536;r+=String.fromCharCode(55296|a>>10,56320|a&1023)}else r+=String.fromCharCode(i)}return r},vn=(e,t,n)=>{if(n??=2147483647,n<4)return 0;for(var r=t,i=r+n-4,a=0;a<e.length;++a){var o=e.charCodeAt(a);if(o>=55296&&o<=57343){var s=e.charCodeAt(++a);o=65536+((o&1023)<<10)|s&1023}if(k[t>>2]=o,t+=4,t+4>i)break}return k[t>>2]=0,t-r},yn=e=>{for(var t=0,n=0;n<e.length;++n){var r=e.charCodeAt(n);r>=55296&&r<=57343&&++n,t+=4}return t},bn=(e,t,n)=>{n=mt(n);var r,i,a,o;t===2?(r=mn,i=hn,o=gn,a=e=>O[e>>1]):t===4&&(r=_n,i=vn,o=yn,a=e=>A[e>>2]),wt(e,{name:n,fromWireType:e=>{for(var n=A[e>>2],i,o=e+4,s=0;s<=n;++s){var c=e+4+s*t;if(s==n||a(c)==0){var l=c-o,u=r(o,l);i===void 0?i=u:(i+=`\0`,i+=u),o=c+t}}return jr(e),i},toWireType:(e,r)=>{typeof r!=`string`&&yt(`Cannot pass non-string to C++ string type ${n}`);var a=o(r),s=Ar(4+a+t);return A[s>>2]=a/t,i(r,s+4,a+t),e!==null&&e.push(jr,s),s},argPackAdvance:Tt,readValueFromPointer:Nt,destructorFunction(e){jr(e)}})},xn=(e,t)=>{t=mt(t),wt(e,{isVoid:!0,name:t,argPackAdvance:0,fromWireType:()=>void 0,toWireType:(e,t)=>void 0})},Sn=1,Cn=()=>Sn,wn=e=>{for(var t=e.split(`.`),n=0;n<4;n++){var r=Number(t[n]);if(isNaN(r))return null;t[n]=r}return(t[0]|t[1]<<8|t[2]<<16|t[3]<<24)>>>0},Tn=e=>parseInt(e),En=e=>{var t,n,r,i,a=/^((?=.*::)(?!.*::.+::)(::)?([\dA-F]{1,4}:(:|\b)|){5}|([\dA-F]{1,4}:){6})((([\dA-F]{1,4}((?!\3)::|:\b|$))|(?!\2\3)){2}|(((2[0-4]|1\d|[1-9])?\d|25[0-5])\.?\b){4})$/i,o=[];if(!a.test(e))return null;if(e===`::`)return[0,0,0,0,0,0,0,0];for(e=e.startsWith(`::`)?e.replace(`::`,`Z:`):e.replace(`::`,`:Z:`),e.indexOf(`.`)>0?(e=e.replace(RegExp(`[.]`,`g`),`:`),t=e.split(`:`),t[t.length-4]=Tn(t[t.length-4])+Tn(t[t.length-3])*256,t[t.length-3]=Tn(t[t.length-2])+Tn(t[t.length-1])*256,t=t.slice(0,t.length-2)):t=e.split(`:`),r=0,i=0,n=0;n<t.length;n++)if(typeof t[n]==`string`){if(t[n]===`Z`){for(i=0;i<8-t.length+1;i++)o[n+i]=0;r=i-1}else o[n+r]=Mr(parseInt(t[n],16))}else o[n+r]=t[n];return[o[1]<<16|o[0],o[3]<<16|o[2],o[5]<<16|o[4],o[7]<<16|o[6]]},Dn={address_map:{id:1,addrs:{},names:{}},lookup_name(e){var t=wn(e);if(t!==null||(t=En(e),t!==null))return e;var n;if(Dn.address_map.addrs[e])n=Dn.address_map.addrs[e];else{var r=Dn.address_map.id++;w(r<65535,`exceeded max address mappings of 65535`),n=`172.29.`+(r&255)+`.`+(r&65280),Dn.address_map.names[n]=e,Dn.address_map.addrs[e]=n}return n},lookup_addr(e){return Dn.address_map.names[e]?Dn.address_map.names[e]:null}},On=e=>{var t=Ye(e);return wn(Dn.lookup_name(t))},kn=(e,t,n)=>E.copyWithin(e,t,t+n),An=(e,t)=>{var n=gt[e];return n===void 0&&yt(`${t} has unknown type ${rn(e)}`),n},jn=(e,t,n)=>{var r=[],i=e.toWireType(r,n);return r.length&&(A[t>>2]=Mt.toHandle(r)),i},Mn=(e,t,n)=>(e=Mt.toValue(e),t=An(t,`emval::as`),jn(t,n,e)),Nn={},Pn=e=>{var t=Nn[e];return t===void 0?mt(e):t},Fn=[],In=(e,t,n,r,i)=>(e=Fn[e],t=Mt.toValue(t),n=Pn(n),e(t,t[n],r,i)),Ln=()=>typeof globalThis==`object`?globalThis:function(){return Function}()(`return this`)(),Rn=e=>e===0?Mt.toHandle(Ln()):(e=Pn(e),Mt.toHandle(Ln()[e])),zn=e=>{var t=Fn.length;return Fn.push(e),t},Bn=(e,t)=>{for(var n=Array(e),r=0;r<e;++r)n[r]=An(A[t+r*4>>2],`parameter `+r);return n},Vn=(e,t,n)=>{var r=Bn(e,t),i=r.shift();e--;var a=`return function (obj, func, destructorsRef, args) {
`,o=0,s=[];n===0&&s.push(`obj`);for(var c=[`retType`],l=[i],u=0;u<e;++u)s.push(`arg`+u),c.push(`argType`+u),l.push(r[u]),a+=`  var arg${u} = argType${u}.readValueFromPointer(args${o?`+`+o:``});\n`,o+=r[u].argPackAdvance;a+=`  var rv = ${n===1?`new func`:`func.call`}(${s.join(`, `)});\n`,i.isVoid||(c.push(`emval_returnValue`),l.push(jn),a+=`  return emval_returnValue(retType, destructorsRef, rv);
`),a+=`};
`,c.push(a);var d=Vt(Function,c)(...l);return zn(Rt(`methodCaller<(${r.map(e=>e.name).join(`, `)}) => ${i.name}>`,d))},Hn=(e,t)=>(e=Mt.toValue(e),t=Mt.toValue(t),Mt.toHandle(e[t])),Un=e=>{e>9&&(Ot[e+1]+=1)},Wn=()=>Mt.toHandle([]),Gn=e=>Mt.toHandle(Pn(e)),Kn=()=>Mt.toHandle({}),qn=e=>{zt(Mt.toValue(e)),kt(e)},Jn=(e,t,n)=>{e=Mt.toValue(e),t=Mt.toValue(t),n=Mt.toValue(n),e[t]=n},Yn=(e,t)=>{e=An(e,`_emval_take_value`);var n=e.readValueFromPointer(t);return Mt.toHandle(n)},Xn=e=>e%4==0&&(e%100!=0||e%400==0),Zn=[0,31,60,91,121,152,182,213,244,274,305,335],Qn=[0,31,59,90,120,151,181,212,243,273,304,334],$n=e=>(Xn(e.getFullYear())?Zn:Qn)[e.getMonth()]+e.getDate()-1,er=(e,t)=>t+2097152>>>0<4194305-!!e?(e>>>0)+t*4294967296:NaN;function tr(e,t,n){var r=er(e,t),i=new Date(r*1e3);k[n>>2]=i.getSeconds(),k[n+4>>2]=i.getMinutes(),k[n+8>>2]=i.getHours(),k[n+12>>2]=i.getDate(),k[n+16>>2]=i.getMonth(),k[n+20>>2]=i.getFullYear()-1900,k[n+24>>2]=i.getDay();var a=$n(i)|0;k[n+28>>2]=a,k[n+36>>2]=-(i.getTimezoneOffset()*60);var o=new Date(i.getFullYear(),0,1),s=new Date(i.getFullYear(),6,1).getTimezoneOffset(),c=o.getTimezoneOffset(),l=(s!=c&&i.getTimezoneOffset()==Math.min(c,s))|0;k[n+32>>2]=l}function nr(e,t,n,r,i,a,o){var s=er(a,o);try{var c=Xe.getStreamFromFD(i);n&2&&Xe.doMsync(e,c,t,r,s)}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return-e.errno}}var rr=(e,t,n,r)=>{var i=new Date().getFullYear(),a=new Date(i,0,1),o=new Date(i,6,1),s=a.getTimezoneOffset(),c=o.getTimezoneOffset(),l=Math.max(s,c);A[e>>2]=l*60,k[t>>2]=Number(s!=c);var u=e=>{var t=e>=0?`-`:`+`,n=Math.abs(e);return`UTC${t}${String(Math.floor(n/60)).padStart(2,`0`)}${String(n%60).padStart(2,`0`)}`},d=u(s),f=u(c);c<s?(dn(d,n,17),dn(f,r,17)):(dn(d,r,17),dn(f,n,17))},ir=()=>Date.now();function ar(){return Error().stack.toString()}var or=e=>{or.shown||={},or.shown[e]||(or.shown[e]=1,l&&(e=`warning: `+e),b(e))};function sr(e){var t=ar(),n=t.lastIndexOf(`_emscripten_log`),r=t.lastIndexOf(`_emscripten_get_callstack`),i=t.indexOf(`
`,Math.max(n,r))+1;t=t.slice(i),e&8&&typeof emscripten_source_map>`u`&&(or(`Source map information is not available, emscripten_log with EM_LOG_C_STACK will be ignored. Build with "--pre-js $EMSCRIPTEN/src/emscripten-source-map.min.js" linker flag to add source map loading to code.`),e^=8,e|=16);var a=t.split(`
`);t=``;var o=RegExp(`\\s*(.*?)@(.*?):([0-9]+):([0-9]+)`),s=RegExp(`\\s*(.*?)@(.*):(.*)(:(.*))?`),c=RegExp(`\\s*at (.*?) \\((.*):(.*):(.*)\\)`);for(var l in a){var u=a[l],d=``,f=``,p=0,m=0,h=c.exec(u);if(h&&h.length==5)d=h[1],f=h[2],p=h[3],m=h[4];else if(h=o.exec(u)||s.exec(u),h&&h.length>=4)d=h[1],f=h[2],p=h[3],m=h[4]|0;else{t+=u+`
`;continue}var g=!1;if(e&8){var _=emscripten_source_map.originalPositionFor({line:p,column:m});g=_?.source,g&&(e&64&&(_.source=_.source.substring(_.source.replace(/\\/g,`/`).lastIndexOf(`/`)+1)),t+=`    at ${d} (${_.source}:${_.line}:${_.column})\n`)}(e&16||!g)&&(e&64&&(f=f.substring(f.replace(/\\/g,`/`).lastIndexOf(`/`)+1)),t+=(g?`     = ${d}`:`    at ${d}`)+` (${f}:${p}:${m})\n`)}return t=t.replace(/\s+$/,``),t}function cr(e,t,n){var r=sr(e);return!t||n<=0?Pe(r)+1:dn(r,t,n)+1}var H=()=>2147483648,U=()=>H(),lr=e=>{var t=(e-S.buffer.byteLength+65535)/65536|0;try{return S.grow(t),M(),1}catch{}},ur=e=>{var t=E.length;e>>>=0;var n=H();if(e>n)return!1;for(var r=1;r<=4;r*=2){var i=t*(1+.2/r);if(i=Math.min(i,e+100663296),lr(Math.min(n,Be(Math.max(e,i),65536))))return!0}return!1},dr={},fr=()=>d||`./this.program`,pr=()=>{if(!pr.strings){var e={USER:`web_user`,LOGNAME:`web_user`,PATH:`/`,PWD:`/`,HOME:`/home/web_user`,LANG:(typeof navigator==`object`&&navigator.languages&&navigator.languages[0]||`C`).replace(`-`,`_`)+`.UTF-8`,_:fr()};for(var t in dr)dr[t]===void 0?delete e[t]:e[t]=dr[t];var n=[];for(var t in e)n.push(`${t}=${e[t]}`);pr.strings=n}return pr.strings},mr=(e,t)=>{for(var n=0;n<e.length;++n)T[t++]=e.charCodeAt(n);T[t]=0},hr=(e,t)=>{var n=0;return pr().forEach((r,i)=>{var a=t+n;A[e+i*4>>2]=a,mr(r,a),n+=r.length+1}),0},gr=(e,t)=>{var n=pr();A[e>>2]=n.length;var r=0;return n.forEach(e=>r+=e.length+1),A[t>>2]=r,0},_r=0,vr=()=>De||_r>0,yr=e=>{vr()||(r.onExit?.(e),C=!0),f(e,new L(e))},br=(e,t)=>{yr(e)};function xr(e){try{var t=Xe.getStreamFromFD(e);return V.close(t),0}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return e.errno}}var Sr=(e,t,n,r)=>{for(var i=0,a=0;a<n;a++){var o=A[t>>2],s=A[t+4>>2];t+=8;var c=V.read(e,T,o,s,r);if(c<0)return-1;if(i+=c,c<s)break;r!==void 0&&(r+=c)}return i};function Cr(e,t,n,r){try{var i=Sr(Xe.getStreamFromFD(e),t,n);return A[r>>2]=i,0}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return e.errno}}function wr(e,t,n,r,i){var a=er(t,n);try{if(isNaN(a))return 61;var o=Xe.getStreamFromFD(e);return V.llseek(o,a,r),Ee=[o.position>>>0,(I=o.position,+Math.abs(I)>=1?I>0?Math.floor(I/4294967296)>>>0:~~+Math.ceil((I-+(~~I>>>0))/4294967296)>>>0:0)],k[i>>2]=Ee[0],k[i+4>>2]=Ee[1],o.getdents&&a===0&&r===0&&(o.getdents=null),0}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return e.errno}}var Tr=(e,t,n,r)=>{for(var i=0,a=0;a<n;a++){var o=A[t>>2],s=A[t+4>>2];t+=8;var c=V.write(e,T,o,s,r);if(c<0)return-1;if(i+=c,c<s)break;r!==void 0&&(r+=c)}return i};function Er(e,t,n,r){try{var i=Tr(Xe.getStreamFromFD(e),t,n);return A[r>>2]=i,0}catch(e){if(V===void 0||e.name!==`ErrnoError`)throw e;return e.errno}}V.createPreloadedFile=Ke,V.staticInit(),ft(),vt=r.BindingError=class extends Error{constructor(e){super(e),this.name=`BindingError`}},bt=r.InternalError=class extends Error{constructor(e){super(e),this.name=`InternalError`}},jt(),nn=r.UnboundTypeError=tn(Error,`UnboundTypeError`);var Dr={M:Ze,N:Qe,h:tt,I:nt,Q:rt,F:it,G:at,j:ot,B:st,H:ct,C:lt,A:ut,w:dt,V:Et,U:Ft,n:Lt,f:sn,b:ln,a:un,m:fn,i:bn,W:xn,J:Cn,x:On,L:kn,e:Mn,q:In,T:kt,u:Rn,p:Vn,k:Hn,Y:Un,X:Wn,r:Gn,Z:Kn,o:qn,c:Jn,d:Yn,t:tr,s:nr,O:rr,K:ir,R:cr,z:U,y:ur,D:hr,E:gr,S:br,g:xr,P:Cr,v:wr,l:Er},Or=Te(),kr=e=>(kr=Or.aa)(e),Ar=e=>(Ar=Or.ca)(e),jr=e=>(jr=Or.da)(e),Mr=e=>(Mr=Or.ea)(e),Nr=(e,t)=>(Nr=Or.fa)(e,t),Pr=()=>(Pr=Or.ga)(),Fr=r.dynCall_viijii=(e,t,n,i,a,o,s)=>(Fr=r.dynCall_viijii=Or.ha)(e,t,n,i,a,o,s),Ir=r.dynCall_viiiiji=(e,t,n,i,a,o,s,c)=>(Ir=r.dynCall_viiiiji=Or.ia)(e,t,n,i,a,o,s,c),Lr=r.dynCall_jiji=(e,t,n,i,a)=>(Lr=r.dynCall_jiji=Or.ja)(e,t,n,i,a),Rr=r.dynCall_iiiiij=(e,t,n,i,a,o,s)=>(Rr=r.dynCall_iiiiij=Or.ka)(e,t,n,i,a,o,s),zr=r.dynCall_iiiiijj=(e,t,n,i,a,o,s,c,l)=>(zr=r.dynCall_iiiiijj=Or.la)(e,t,n,i,a,o,s,c,l),W=r.dynCall_iiiiiijj=(e,t,n,i,a,o,s,c,l,u)=>(W=r.dynCall_iiiiiijj=Or.ma)(e,t,n,i,a,o,s,c,l,u),Br,G;fe=function e(){Br||Vr(),Br||(fe=e)};function Vr(){if(ue>0||!G&&(G=1,ae(),ue>0))return;function e(){Br||(Br=1,r.calledRun=1,!C&&(oe(),i(r),r.onRuntimeInitialized?.(),se()))}r.setStatus?(r.setStatus(`Running...`),setTimeout(()=>{setTimeout(()=>r.setStatus(``),1),e()},1)):e()}if(r.preInit)for(typeof r.preInit==`function`&&(r.preInit=[r.preInit]);r.preInit.length>0;)r.preInit.pop()();return Vr(),n=o,n})})();typeof e==`object`&&typeof t==`object`?t.exports=n:typeof define==`function`&&define.amd&&define([],()=>n)}))(),1);function Qd(e){return Number.isFinite(Number(e))?Number(e):null}function $d(e){let t=e?.min||{},n=e?.max||{},r=Qd(t.x),i=Qd(t.y),a=Qd(t.z),o=Qd(n.x),s=Qd(n.y),c=Qd(n.z);return[r,i,a,o,s,c].some(e=>e===null)?null:{center:{x:(r+o)/2,y:(i+s)/2,z:(a+c)/2},xlen:Math.abs(o-r),ylen:Math.abs(s-i),zlen:Math.abs(c-a)}}function ef(e,t){return Math.hypot(e.x-t.x,e.z-t.z)}function tf(e,{minDiameterMm:t=450,maxThicknessRatio:n=.18,maxRoundnessError:r=.08,clusterRadiusMm:i=35}={}){let a=[];for(let[i,o]of(e||[]).entries()){let e=$d(o);if(!e)continue;let s=(e.xlen+e.zlen)/2,c=Math.abs(e.xlen-e.zlen)/Math.max(e.xlen,e.zlen,1),l=e.ylen/Math.max(s,1);e.xlen<t||e.zlen<t||c>r||l>n||a.push({index:i,...e.center,diameter:s,roundness:c,thickness:e.ylen})}let o=[];for(let e of a.sort((e,t)=>t.diameter-e.diameter||e.roundness-t.roundness)){let t=o.find(t=>ef(t.center,e)<=i);t||(t={center:{x:e.x,y:e.y,z:e.z},members:[],representative:e},o.push(t)),t.members.push(e),e.diameter>t.representative.diameter&&(t.representative=e);let n=t.members.reduce((e,t)=>e+t.diameter,0);t.center={x:t.members.reduce((e,t)=>e+t.x*t.diameter,0)/n,y:t.members.reduce((e,t)=>e+t.y*t.diameter,0)/n,z:t.members.reduce((e,t)=>e+t.z*t.diameter,0)/n}}if(o.length<2)return{status:`UNAVAILABLE`,rear:null,front:null,wheelbaseMm:null,candidates:a,clusters:o};let s=null;for(let e=0;e<o.length;e++)for(let t=e+1;t<o.length;t++){let n=o[e],r=o[t],i=Math.abs(n.center.x-r.center.x)-Math.abs(n.center.z-r.center.z)*4;(!s||i>s.score)&&(s={a:n,b:r,score:i})}if(!s||Math.abs(s.a.center.x-s.b.center.x)<300)return{status:`UNAVAILABLE`,rear:null,front:null,wheelbaseMm:null,candidates:a,clusters:o};let c=s.a.center.x<s.b.center.x?s.a.center:s.b.center,l=s.a.center.x<s.b.center.x?s.b.center:s.a.center;return{status:`DETECTED`,rear:{...c},front:{...l},wheelbaseMm:Math.hypot(l.x-c.x,l.z-c.z),candidates:a,clusters:o}}function nf(e){e=Math.max(0,Math.min(1,e));let t=[[0,.1,.35,1],[.25,0,.8,1],[.5,.1,.9,.2],[.75,1,.75,0],[1,1,.1,0]];for(let n=0;n<t.length-1;n++){let r=t[n],i=t[n+1];if(e>=r[0]&&e<=i[0]){let t=(e-r[0])/(i[0]-r[0]);return new q(r[1]+(i[1]-r[1])*t,r[2]+(i[2]-r[2])*t,r[3]+(i[3]-r[3])*t)}}return new q(1,0,0)}function rf(e,t,n,r){let i=new G(e.x,e.y,e.z),a=new G(t.x,t.y,t.z),o=a.clone().sub(i),s=new lo(new Io(n,n,o.length(),18,1,!1),r.clone());return s.position.copy(i.clone().add(a).multiplyScalar(.5)),s.quaternion.setFromUnitVectors(new G(0,1,0),o.clone().normalize()),s}function af(e){let t=new oa;for(let n of e)t.expandByObject(n);return t}function of(e,t){if(!e.length)return 0;let n=[...e].sort((e,t)=>e-t);return n[Math.max(0,Math.min(n.length-1,Math.round((n.length-1)*t)))]}function sf(e,t){let n=[];for(let r of t||[]){let t=e?.[Number(r)];if(t&&Number.isInteger(Number(t.first))&&Number.isInteger(Number(t.last)))for(let e=Number(t.first);e<=Number(t.last);e++)n.push(e)}return n}function cf(e,t){let n=e.index?.array||null,r=e.getAttribute(`position`)?.count||0,i=Math.floor(n?n.length/3:r/3),a=[...new Set((t||[]).map(Number).filter(e=>Number.isInteger(e)&&e>=0&&e<i))];if(!a.length)return null;let o=[];for(let e of a)n?o.push(Number(n[e*3]),Number(n[e*3+1]),Number(n[e*3+2])):o.push(e*3,e*3+1,e*3+2);let s=e.clone();return s.setIndex(o),s.computeBoundingBox(),s.computeBoundingSphere(),s}function lf(e){let t=new oa,n=[];for(let r of e){let e=r.getAttribute(`position`);if(e){t.union(new oa().setFromBufferAttribute(e));for(let t=0;t<e.count;t++)n.push({x:e.getX(t),y:e.getY(t),z:e.getZ(t)})}}let r=Math.max(1,t.max.x-t.min.x),i=Math.max(8,r*.045),a=n.filter(e=>e.x<=t.min.x+i),o=n.filter(e=>e.x>=t.max.x-i);return{box:t,rear:{x:t.min.x,y:of(a.map(e=>e.y),.5),z:of(a.map(e=>e.z),.12)},front:{x:t.max.x,y:of(o.map(e=>e.y),.5),z:of(o.map(e=>e.z),.12)}}}function uf(e){let t=String(e||``).toLowerCase();return/seat[ _-]*post/.test(t)?`SEATPOST`:/fork|blade|crown/.test(t)?`FORK`:/frame|tube|stay|shell/.test(t)?`FRAME`:`ASSEMBLY`}var df=class{constructor(e,{onSelect:t}={}){this.container=e,this.meshes=[],this.previewMeshes=[],this.assemblyMeshes=[],this.revisionGhostMeshes=[],this.toeMeshes=[],this.loftMeshes=[],this.frameSurfaceMeshes=[],this.frameSurfaceMap=new Map,this.frameWireMeshes=[],this.mappingHighlightMeshes=[],this.activeFrameMember=`DOWN_TUBE`,this.frameWireframeEnabled=!1,this.stepMeta=null,this.referenceMode=`GHOST`,this.occt=null,this.onSelect=t||(()=>{}),this.selected=null,this.pointerDown=null,this.referenceRoot=new Li,this.previewRoot=new Li,this.assemblyRoot=new Li,this.revisionGhostRoot=new Li,this.toeRoot=new Li,this.loftRoot=new Li,this.frameSurfaceRoot=new Li,this.mappingHighlightRoot=new Li,this.scene=new Gi,this.scene.background=new q(725272),this.scene.add(this.referenceRoot,this.previewRoot,this.assemblyRoot,this.revisionGhostRoot,this.toeRoot,this.loftRoot,this.frameSurfaceRoot,this.mappingHighlightRoot),this.camera=new Ps(38,1,.1,1e5),this.camera.up.set(0,0,1),this.renderer=new Ed({antialias:!0}),this.renderer.setPixelRatio(Math.min(devicePixelRatio,2)),e.appendChild(this.renderer.domElement),this.controls=new Ld(this.camera,this.renderer.domElement),this.controls.enableDamping=!0,this.controls.screenSpacePanning=!0;let n=new Ss(16777215,2241348,2.1),r=new Ls(16777215,2.2);r.position.set(500,-300,900),this.scene.add(n,r);let i=new ac(1800,36,3359829,1910579);i.rotation.x=Math.PI/2,i.position.z=0,this.scene.add(i);let a=new oc(150);this.scene.add(a),this.raycaster=new tc,this.mouse=new W,this.renderer.domElement.addEventListener(`pointerdown`,e=>{this.pointerDown={x:e.clientX,y:e.clientY}}),this.renderer.domElement.addEventListener(`pointerup`,e=>{if(!this.pointerDown)return;let t=Math.hypot(e.clientX-this.pointerDown.x,e.clientY-this.pointerDown.y);this.pointerDown=null,t<5&&this.pick(e)}),this.resize(),new ResizeObserver(()=>this.resize()).observe(e),this.animate()}resize(){let e=this.container.clientWidth||800,t=this.container.clientHeight||600;this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.renderer.setSize(e,t,!1)}animate(){requestAnimationFrame(()=>this.animate()),this.controls.update(),this.renderer.render(this.scene,this.camera)}clearReference(){this.clearMappingHighlight();for(let e of this.meshes)this.referenceRoot.remove(e),e.geometry.dispose(),e.material.dispose();this.meshes=[],this.stepMeta=null,this.referenceRoot.position.set(0,0,0)}clearPreview(){for(let e of this.previewMeshes)this.previewRoot.remove(e),e.geometry.dispose(),e.material.dispose();this.previewMeshes=[]}clearAssembly(){for(let e of this.assemblyMeshes)this.assemblyRoot.remove(e),e.geometry?.dispose?.(),Array.isArray(e.material)?e.material.forEach(e=>e.dispose?.()):e.material?.dispose?.();this.assemblyMeshes=[]}updateAssembly(e,{visible:t=!0,opacity:n=.72,showServiceEnvelopes:r=!1}={}){if(this.clearAssembly(),!t||!e?.components?.length)return;let i=e=>new Qo({color:e===`service_envelope`?16758861:e===`wheel`?1516847:e===`rim`?6518920:e===`brake`?10004401:e===`drivetrain`?6188920:e===`saddle`?2239796:e===`cockpit`?7176073:e===`routing`||e===`laminate_reinforcement`?4767720:e===`interface`?8101812:8491935,metalness:e===`brake`||e===`drivetrain`?.42:.12,roughness:e===`wheel`?.68:.38,transparent:!0,opacity:e===`service_envelope`?.16:e===`routing`?.5:n,depthWrite:e!==`service_envelope`});for(let t of e.components){if(t.kind===`service_envelope`&&!r)continue;let e=t.dimensions||{},n=i(t.kind),a=null;if(t.shape===`torus`){let t=new zo(Number(e.majorRadiusMm||1),Number(e.tubeRadiusMm||1),12,64);t.rotateX(Math.PI/2),a=new lo(t,n)}else t.shape===`disc`?a=new lo(new Io(Number(e.radiusMm||1),Number(e.radiusMm||1),Number(e.thicknessMm||2),32),n):t.shape===`cylinder`?(a=new lo(new Io(Number(e.radiusMm||1),Number(e.radiusMm||1),Number(e.lengthMm||1),24),n),e.axis!==`Y`&&(a.rotation.x=Math.PI/2)):a=t.shape===`segment`?rf(e.a||t.center,e.b||t.center,Number(e.radiusMm||4),n):new lo(new Fo(Number(e.x||10),Number(e.y||10),Number(e.z||10)),n);t.shape!==`segment`&&a.position.set(t.center.x,t.center.y,t.center.z),a.userData={name:t.id,kind:`PARAMETRIC_ASSEMBLY`,componentKind:t.kind,meta:t.meta||{}},this.assemblyRoot.add(a),this.assemblyMeshes.push(a)}}clearRevisionGhost(){for(let e of this.revisionGhostMeshes)this.revisionGhostRoot.remove(e),e.geometry?.dispose?.(),e.material?.dispose?.();this.revisionGhostMeshes=[]}updateRevisionGhost(e,{visible:t=!0,opacity:n=.34}={}){if(this.clearRevisionGhost(),!t||!e?.tubes?.length)return;let r=new Qo({color:15751895,metalness:.02,roughness:.55,transparent:!0,opacity:n,depthWrite:!1});for(let t of e.tubes){let e=rf(t.a,t.b,Math.max(3,Number(t.r||6)*.8),r);e.userData={name:`REV_GHOST_`+t.id,kind:`REVISION_GHOST`},this.revisionGhostRoot.add(e),this.revisionGhostMeshes.push(e)}}clearToeOverlap(){for(let e of this.toeMeshes)this.toeRoot.remove(e),e.geometry?.dispose?.(),e.material?.dispose?.();this.toeMeshes=[]}updateToeOverlap(e,{visible:t=!0}={}){if(this.clearToeOverlap(),!t||!e?.governing?.toe||!e?.inputs?.frontAxle)return;let n=e.governing.toe,r=e.inputs.frontAxle,i=e.status===`OVERLAP`,a=new Qo({color:i?16731746:16762967,emissive:i?4460568:3680776,metalness:.02,roughness:.38,transparent:!0,opacity:.95}),o=new lo(new Ro(12,20,12),a);o.position.set(n.x,n.y,n.z),o.userData={name:`TOE_OVERLAP_GOVERNING_POINT`,kind:`TOE_OVERLAP`,status:e.status,clearanceMm:e.governing.clearanceMm},this.toeRoot.add(o),this.toeMeshes.push(o);let s=new vo({color:i?16740480:16766832,transparent:!0,opacity:.9}),c=new Eo(new za().setFromPoints([new G(r.x,r.y,r.z),new G(n.x,n.y,n.z)]),s);c.userData={name:`TOE_OVERLAP_GOVERNING_VECTOR`,kind:`TOE_OVERLAP`},this.toeRoot.add(c),this.toeMeshes.push(c)}clearFrameSurfaces(){for(let e of this.frameSurfaceMeshes)this.frameSurfaceRoot.remove(e),e.geometry?.dispose?.(),Array.isArray(e.material)?e.material.forEach(e=>e.dispose?.()):e.material?.dispose?.();this.frameSurfaceMeshes=[],this.frameWireMeshes=[],this.frameSurfaceMap.clear()}updateFrameSurfaces(e,{visible:t=!0,wireframe:n=!1,opacity:r=.9}={}){if(this.clearFrameSurfaces(),this.frameWireframeEnabled=!!n,t&&e?.surfaces?.length){for(let t of e.surfaces){let e=new za;e.setAttribute(`position`,new Da(t.vertices,3)),e.setIndex(t.indices),e.computeVertexNormals(),e.computeBoundingBox(),e.computeBoundingSphere();let n=B(t.memberGroup||t.id),i=String(t.authority||``).includes(`CONTROLLED`),a=t.role===`JUNCTION_BLEND`||t.role===`JUNCTION_STRUCTURE`,o=i?2407656:a?2381936:2913944,s=new lo(e,new $o({color:o,metalness:.02,roughness:.34,clearcoat:.35,clearcoatRoughness:.48,transparent:!0,opacity:r,side:2,depthWrite:!0}));s.userData={name:t.id,memberGroup:n,role:t.role||`MEMBER_SURFACE`,relatedMembers:(t.relatedMembers||[]).map(B),kind:`VAEA_FRAME_SURFACE`,authority:t.authority,surfaceAreaMm2:t.surfaceAreaMm2,baseColor:o},this.frameSurfaceRoot.add(s),this.frameSurfaceMeshes.push(s),this.frameSurfaceMap.has(n)||this.frameSurfaceMap.set(n,[]),this.frameSurfaceMap.get(n).push(s);let c=new Ao(new Bo(e),new vo({color:10283775,transparent:!0,opacity:.3}));c.visible=!1,c.userData={name:t.id+`_WIREFRAME`,memberGroup:n,guideFor:n,role:t.role||`MEMBER_SURFACE`,kind:`VAEA_FRAME_SURFACE_GUIDE`},this.frameSurfaceRoot.add(c),this.frameSurfaceMeshes.push(c),this.frameWireMeshes.push(c)}this.highlightFrameMember(this.activeFrameMember,{notify:!1})}}highlightFrameMember(e,{notify:t=!0}={}){let n=B(e);this.activeFrameMember=n;let r=this.meshes.length>0&&this.referenceMode===`PRIMARY`,i=null;for(let e of this.frameSurfaceMeshes){if(e.isLineSegments){e.visible=this.frameWireframeEnabled&&e.userData.guideFor===n&&e.userData.role===`MEMBER_SURFACE`;continue}let t=e.userData.memberGroup===n,a=e.userData.relatedMembers?.includes(n);t&&!i&&(i=e),e.material.opacity=t?.98:a?r?.24:.86:r?.07:.74,e.material.transparent=e.material.opacity<1,e.material.depthWrite=!r||t||a,e.material.color.setHex(t?3527935:e.userData.baseColor),e.material.emissive.setHex(t?865348:0),e.material.needsUpdate=!0}t&&i&&(this.selected=i,this.onSelect({name:i.userData.name,memberGroup:n,kind:i.userData.kind,meshIndex:null,datumKey:null}))}clearLoft(){for(let e of this.loftMeshes)this.loftRoot.remove(e),e.geometry?.dispose?.(),Array.isArray(e.material)?e.material.forEach(e=>e.dispose?.()):e.material?.dispose?.();this.loftMeshes=[]}updateLoft(e,{visible:t=!0,wireframe:n=!0,opacity:r=.46}={}){if(this.clearLoft(),!t||!e?.vertices?.length||!e?.indices?.length)return;let i=new za;i.setAttribute(`position`,new Da(e.vertices,3)),i.setIndex(e.indices),i.computeVertexNormals(),i.computeBoundingBox(),i.computeBoundingSphere();let a=new lo(i,new Qo({color:2209768,metalness:.04,roughness:.38,transparent:!0,opacity:r,side:2,depthWrite:!0}));if(a.userData={name:`VAEA_MULTI_STATION_LOFT`,kind:`DEVELOPMENT_LOFT`,continuity:e.continuity,authorityMatch:e.authorityMatch},this.loftRoot.add(a),this.loftMeshes.push(a),n){let e=new Ao(new Bo(i),new vo({color:8575988,transparent:!0,opacity:.22}));e.userData={name:`VAEA_LOFT_WIREFRAME`,kind:`DEVELOPMENT_LOFT_GUIDE`},this.loftRoot.add(e),this.loftMeshes.push(e)}}async initOcct(){return this.occt||=await(0,Zd.default)({locateFile:e=>e.endsWith(`.wasm`)?`/vaea-workbench/vendor/occt-import-js.wasm`:e}),this.occt}determineAxisMap(e){let t=new oa;for(let n of e){let e=n.getAttribute(`position`);e&&t.union(new oa().setFromBufferAttribute(e))}let n=t.getSize(new G),r=[n.x,n.y,n.z],i=r.indexOf(Math.max(...r)),a=r.indexOf(Math.min(...r));return{xIdx:i,yIdx:a,zIdx:[0,1,2].find(e=>e!==i&&e!==a),rawSpan:r}}remapToVedmAxes(e,{xIdx:t,yIdx:n,zIdx:r}){let i=e.getAttribute(`position`);if(!i)return;let a=[...i.array];for(let e=0;e<i.count;e++){let o=[a[e*3],a[e*3+1],a[e*3+2]];i.setXYZ(e,o[t],o[n],o[r])}i.needsUpdate=!0;let o=e.getAttribute(`normal`);if(o){let e=[...o.array];for(let i=0;i<o.count;i++){let a=[e[i*3],e[i*3+1],e[i*3+2]];o.setXYZ(i,a[t],a[n],a[r])}o.needsUpdate=!0}else e.computeVertexNormals();e.computeBoundingBox(),e.computeBoundingSphere()}async loadStepUrl(e,t={}){let n=await fetch(e);if(!n.ok)throw Error(`STEP asset unavailable: `+n.status);let r=await n.blob(),i=new File([r],e.split(`/`).at(-1)||`frameset.step`,{type:`model/step`});return this.loadStep(i,t)}async loadStep(e,{wheelRadius:t=346,preview:n=null}={}){this.clearReference();let r=await this.initOcct(),i=new Uint8Array(await e.arrayBuffer()),a=await crypto.subtle.digest(`SHA-256`,i),o=Array.from(new Uint8Array(a),e=>e.toString(16).padStart(2,`0`)).join(``),s=r.ReadStepFile(i,null);if(!s?.success)throw Error(`OpenCascade could not read STEP`);let c=(s.meshes||[]).map((e,t)=>{let n=new za,r=e.attributes.position.array,i=e.attributes.normal?.array,a=e.index?.array;return n.setAttribute(`position`,new Da(r,3)),i&&n.setAttribute(`normal`,new Da(i,3)),a&&n.setIndex(a),{m:e,meshIndex:t,g:n}});if(!c.length)throw Error(`STEP contains no tessellated bodies`);let l=this.determineAxisMap(c.map(e=>e.g));for(let e of c)this.remapToVedmAxes(e.g,l);let u=lf(c.map(e=>e.g)),d=tf(c.map(e=>{e.g.computeBoundingBox();let t=e.g.boundingBox;return{min:{x:t.min.x,y:t.min.y,z:t.min.z},max:{x:t.max.x,y:t.max.y,z:t.max.z}}})),f=n?.nodes?.rear||{x:0,y:0,z:t},p=d.status===`DETECTED`?d.rear:u.rear,m=d.status===`DETECTED`?d.front:u.front,h=n?.nodes?.front||{x:m.x-p.x,y:0,z:t},g=f.x-p.x,_=h.x-m.x,v=f.z-p.z,y=h.z-m.z,b=(p.y+m.y)/2,x=(f.y+h.y)/2;this.referenceRoot.position.set((g+_)/2,x-b,(v+y)/2);let S=new Set;for(let{m:t,meshIndex:n,g:r}of c){let i=uf(t.name);S.add(i);let a=new lo(r,new $o({color:6715527,metalness:.08,roughness:.42,clearcoat:.25,clearcoatRoughness:.55,side:2,transparent:!0,opacity:.92,vertexColors:!1}));a.userData={meshIndex:n,name:t.name||`STEP mesh `+n,component:i,sourceFile:e.name,kind:`STEP_REFERENCE`,brepFaces:Array.isArray(t.brep_faces)?t.brep_faces.map(e=>({first:Number(e.first),last:Number(e.last)})):[]},this.referenceRoot.add(a),this.meshes.push(a)}let C=e.name.match(/(?:^|[_-])(XS|S|M|L|XL)(?:[_-]|\.)/i);return this.stepMeta={fileName:e.name,geometryFingerprint:o,size:C?.[1]?.toUpperCase()||null,componentClasses:[...S],axisMap:l,sourceWheelDatums:d.status===`DETECTED`?{rear:{...d.rear},front:{...d.front},wheelbaseMm:d.wheelbaseMm}:null,alignment:{mode:n&&d.status===`DETECTED`?`WHEEL_CENTRE_TO_LIVE_PREVIEW`:n?`AXLE_DATUM_TO_LIVE_PREVIEW`:`AXLE_DATUM`,translation:this.referenceRoot.position.toArray()}},this.setReferenceMode(`GHOST`),this.highlightFrameMember(this.activeFrameMember,{notify:!1}),this.setView(`SIDE`),{meshCount:this.meshes.length,fileName:e.name,geometryFingerprint:o,size:this.stepMeta.size,componentClasses:this.stepMeta.componentClasses,axisConvention:`X fore/aft · Y transverse · Z up`,axisMap:l,alignment:this.stepMeta.alignment}}clearMappingHighlight(){for(let e of this.mappingHighlightMeshes)this.mappingHighlightRoot.remove(e),e.geometry?.dispose?.(),e.material?.dispose?.();this.mappingHighlightMeshes=[]}highlightStepTargets(e,{label:t=`VERIFIED CAD PATCH`,color:n=16762967,opacity:r=.94}={}){this.clearMappingHighlight();let i=[];for(let a of e||[]){let e=this.meshes.find(e=>e.userData.meshIndex===Number(a.meshIndex));if(!e)continue;let o=sf(e.userData.brepFaces,a.brepFaceIndices||[]),s=[...new Set([...(a.triangleIndices||[]).map(Number),...o])],c=cf(e.geometry,s);if(!c)continue;let l=new lo(c,new $o({color:n,emissive:4927488,emissiveIntensity:.45,metalness:.02,roughness:.25,transparent:!0,opacity:r,side:2,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2}));l.userData={name:t,kind:`VERIFIED_CAD_PATCH_HIGHLIGHT`,meshIndex:Number(a.meshIndex),triangleIndices:s},l.position.copy(e.position),l.quaternion.copy(e.quaternion),l.scale.copy(e.scale),this.mappingHighlightRoot.add(l),this.mappingHighlightMeshes.push(l),i.push({meshIndex:Number(a.meshIndex),triangleCount:s.length})}return{applied:i.length,targets:i}}highlightFeaElementTargets(e,{label:t=`VERIFIED FEA ELEMENTS`,color:n=16736109,opacity:r=.96}={}){this.clearMappingHighlight();let i=new Map;for(let t of e||[]){let e=Number(t.meshIndex);i.has(e)||i.set(e,{triangles:[],elementIds:[]});let n=i.get(e);n.triangles.push(...(t.triangleIndices||[]).map(Number)),n.elementIds.push(String(t.elementId||``))}let a=[];for(let[e,o]of i){let i=this.meshes.find(t=>t.userData.meshIndex===e);if(!i)continue;let s=[...new Set(o.triangles)],c=cf(i.geometry,s);if(!c)continue;let l=new lo(c,new $o({color:n,emissive:4853012,emissiveIntensity:.5,metalness:.01,roughness:.22,transparent:!0,opacity:r,side:2,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-3}));l.userData={name:t,kind:`VERIFIED_FEA_ELEMENT_HIGHLIGHT`,meshIndex:e,elementIds:o.elementIds,triangleIndices:s},l.position.copy(i.position),l.quaternion.copy(i.quaternion),l.scale.copy(i.scale),this.mappingHighlightRoot.add(l),this.mappingHighlightMeshes.push(l),a.push({meshIndex:e,triangleCount:s.length,elementIds:o.elementIds})}return{applied:a.length,targets:a}}getReferenceTopology(){return this.meshes.map(e=>({meshIndex:e.userData.meshIndex,name:e.userData.name,component:e.userData.component,triangleCount:Math.floor((e.geometry.index?.count||e.geometry.getAttribute(`position`)?.count||0)/3),brepFaceCount:e.userData.brepFaces?.length||0,brepFaces:(e.userData.brepFaces||[]).map((e,t)=>({index:t,first:e.first,last:e.last}))}))}setReferenceOpacity(e){for(let t of this.meshes)t.material.opacity=e,t.material.transparent=e<1,t.material.depthWrite=e>.35,t.material.needsUpdate=!0}setReferenceMode(e=`GHOST`){this.referenceMode=e===`PRIMARY`?`PRIMARY`:`GHOST`;for(let e of this.meshes){if(this.referenceMode===`PRIMARY`)e.visible=!0,e.material.opacity=.88,e.material.transparent=!0,e.material.depthWrite=!0;else{let t=e.userData.component,n=t===`FRAME`||t===`FORK`||t===`SEATPOST`;e.visible=n,e.material.opacity=n?.055:0,e.material.transparent=!0,e.material.depthWrite=!1}e.material.needsUpdate=!0}this.highlightFrameMember(this.activeFrameMember,{notify:!1})}updatePreview(e,{dirty:t=!0,tyreHeight:n=35,tyreWidth:r=35,showSkeleton:i=!1,showDatums:a=!1}={}){this.clearPreview();let o=new Qo({color:3524863,metalness:.04,roughness:.5,transparent:!0,opacity:i?.68:.28}),s=new Qo({color:16762967,metalness:.05,roughness:.45,transparent:!0,opacity:.9});if(i)for(let t of e.tubes){let e=rf(t.a,t.b,t.r,o);e.userData={name:t.id,kind:`LIVE_PREVIEW`},this.previewRoot.add(e),this.previewMeshes.push(e)}let c=Math.max(4,Math.min(Number(n)||35,Number(r)||35)/2),l=Math.max(20,e.wheelRadius-c);for(let[t,n]of[[`REAR_TYRE`,e.nodes.rear],[`FRONT_TYRE`,e.nodes.front]]){let e=new zo(l,c,14,72);e.rotateX(Math.PI/2);let r=new lo(e,o.clone());r.position.set(n.x,n.y,n.z),r.userData={name:t,kind:`LIVE_PREVIEW`},this.previewRoot.add(r),this.previewMeshes.push(r)}if(a){let t=new Qo({color:16762967,metalness:.08,roughness:.35,transparent:!0,opacity:.95});for(let n of[`rear`,`front`,`bb`,`seatTop`,`headTop`,`headBottom`,`seatstayAttach`,`forkMid`]){let r=e.nodes[n];if(!r)continue;let i=new lo(new Ro(n===`seatstayAttach`?8:6,16,10),t.clone());i.position.set(r.x,r.y,r.z),i.userData={name:`DATUM_`+n.toUpperCase(),kind:`DATUM_POINT`,datumKey:n},this.previewRoot.add(i),this.previewMeshes.push(i)}}let u=rf(e.nodes.bb,e.nodes.crankEnd,5,s);if(u.userData={name:`CRANK`,kind:`LIVE_PREVIEW`},this.previewRoot.add(u),this.previewMeshes.push(u),i){let t=new lo(new Ro(24,20,12),s.clone());t.position.set(e.nodes.junction.x,e.nodes.junction.y,e.nodes.junction.z),t.userData={name:`DT_HT_JUNCTION`,kind:`LIVE_PREVIEW`},this.previewRoot.add(t),this.previewMeshes.push(t)}this.stepMeta&&this.referenceMode===`PRIMARY`&&this.setReferenceOpacity(t?.58:.9)}pick(e){let t=this.renderer.domElement.getBoundingClientRect();this.mouse.x=(e.clientX-t.left)/t.width*2-1,this.mouse.y=-((e.clientY-t.top)/t.height)*2+1,this.raycaster.setFromCamera(this.mouse,this.camera);let n=this.raycaster.intersectObjects([...this.frameSurfaceMeshes,...this.loftMeshes,...this.assemblyMeshes,...this.revisionGhostMeshes,...this.toeMeshes,...this.previewMeshes,...this.meshes],!1);n.length&&this.select(n[0].object,n[0])}select(e,t=null){this.selected?.material?.emissive&&this.selected.material.emissive.setHex(this.selected.userData._oldEmissive||0),this.selected=e,e.material?.emissive&&(e.userData._oldEmissive=e.material.emissive.getHex(),e.material.emissive.setHex(1459293));let n=Number.isInteger(t?.faceIndex)?Number(t.faceIndex):null,r=n==null?null:(e.userData.brepFaces||[]).findIndex(e=>n>=Number(e.first)&&n<=Number(e.last));this.onSelect({name:e.userData.name||`unnamed`,memberGroup:e.userData.memberGroup??null,kind:e.userData.kind||`mesh`,meshIndex:e.userData.meshIndex??null,triangleIndex:n,brepFaceIndex:r>=0?r:null,datumKey:e.userData.datumKey??null})}sceneBox(){let e=[...this.referenceMode===`PRIMARY`?this.meshes:[],...this.previewMeshes,...this.assemblyMeshes,...this.revisionGhostMeshes,...this.toeMeshes,...this.loftMeshes,...this.frameSurfaceMeshes,...this.mappingHighlightMeshes];return e.length?af(e):new oa(new G(-500,-100,0),new G(500,100,700))}setView(e){let t=this.sceneBox(),n=t.getCenter(new G),r=t.getSize(new G),i=Math.max(r.x,r.y,r.z,600),a=zr.degToRad(this.camera.fov),o=2*Math.atan(Math.tan(a/2)*Math.max(this.camera.aspect,.25)),s=(e,t,n=1.08)=>Math.max(Math.max(t,1)/2/Math.tan(a/2),Math.max(e,1)/2/Math.tan(o/2))*n;if(this.controls.target.copy(n),this.camera.up.set(0,0,1),e===`SIDE`){let e=s(r.x,r.z,1.06);this.camera.position.set(n.x,n.y-e,n.z)}else if(e===`TOP`){let e=s(r.x,r.y,1.08);this.camera.position.set(n.x,n.y,n.z+e),this.camera.up.set(0,1,0)}else if(e===`FRONT`){let e=s(r.y,r.z,1.1);this.camera.position.set(n.x+e,n.y,n.z)}else{let e=s(Math.hypot(r.x,r.y),r.z,1.18);this.camera.position.set(n.x+e*.62,n.y-e*.72,n.z+e*.48)}let c=this.camera.position.distanceTo(n);this.camera.near=Math.max(.1,c/5e3),this.camera.far=Math.max(i*20,c*10),this.camera.updateProjectionMatrix(),this.controls.update()}fit(){this.setView(`ISO`)}setResultMode(e){let t=!!e;this.previewRoot.visible=!t,this.assemblyRoot.visible=!t,this.revisionGhostRoot.visible=!t,this.toeRoot.visible=!t,this.loftRoot.visible=!t,this.frameSurfaceRoot.visible=!t,this.mappingHighlightRoot.visible=!0,this.referenceRoot.visible=!0,t&&this.setReferenceMode(`PRIMARY`)}resetMaterial(){for(let e of this.meshes)e.geometry.deleteAttribute(`color`),e.material.vertexColors=!1,e.material.color.set(7570065),e.material.needsUpdate=!0}applyScalarField(e){let t=e?.meshes||[],n=0,r=t.flatMap(e=>e.values||[]).filter(Number.isFinite);if(!r.length)throw Error(`Result JSON has no numeric mesh scalar values`);let i=Number.isFinite(e.min)?e.min:r.reduce((e,t)=>Math.min(e,t),1/0),a=Number.isFinite(e.max)?e.max:r.reduce((e,t)=>Math.max(e,t),-1/0),o=a-i||1;if(a<i||t.some(e=>{let t=this.meshes.find(t=>t.userData.meshIndex===e.meshIndex);return!t||!Array.isArray(e.values)||e.values.length!==t.geometry.getAttribute(`position`).count||e.values.some(e=>!Number.isFinite(e))}))throw Error(`Scalar field does not match the loaded STEP meshes`);for(let e of t){let t=this.meshes.find(t=>t.userData.meshIndex===e.meshIndex);if(!t)continue;let r=t.geometry.getAttribute(`position`).count;if(e.values.length!==r)continue;let a=[];for(let t of e.values){let e=nf((t-i)/o);a.push(e.r,e.g,e.b)}t.geometry.setAttribute(`color`,new Da(a,3)),t.material.vertexColors=!0,t.material.color.set(16777215),t.material.opacity=.98,t.material.transparent=!1,t.material.depthWrite=!0,t.material.needsUpdate=!0,n++}return{applied:n,min:i,max:a,field:e.field||`scalar`}}},ff=`/vayu-bridge`,pf=class{constructor({baseUrl:e=ff,token:t=``}={}){this.baseUrl=e.replace(/\/$/,``),this.token=t}headers(){return this.token?{Authorization:`Bearer `+this.token,"Content-Type":`application/json`}:{"Content-Type":`application/json`}}async health(){let e=await fetch(this.baseUrl+`/health`);if(!e.ok)throw Error(`Bridge health HTTP `+e.status);return e.json()}async status(){let e=await fetch(this.baseUrl+`/status`,{headers:this.headers()});if(!e.ok)throw Error(`Bridge status HTTP `+e.status);return e.json()}async command(e,t={}){let n=await fetch(this.baseUrl+`/command`,{method:`POST`,headers:this.headers(),body:JSON.stringify({command:e,args:t})}),r=await n.json().catch(()=>({}));if(!n.ok||r.ok===!1)throw Error(r.error||`Bridge HTTP `+n.status);return r}async setDevelopMode(){return this.command(`set_mode`,{mode:`DEVELOP`})}async runEk75Candidate(e={}){return this.command(`run_r539_ek75_candidate`,e)}async auditEk75(e={}){return this.command(`ek75_cad_audit_v061`,e)}async exportStep(e={}){return this.command(`export_step`,e)}};function mf(e=0,t=0,n=0){return{x:Number(e),y:Number(t),z:Number(n)}}function hf(e,t){return mf((e.x+t.x)/2,(e.y+t.y)/2,(e.z+t.z)/2)}function gf(e,t){return Math.hypot(e.x-t.x,e.y-t.y,e.z-t.z)}function _f(e,t,n){let r=gf(e,t)||1;return mf(e.x+(t.x-e.x)*n/r,e.y+(t.y-e.y)*n/r,e.z+(t.z-e.z)*n/r)}var vf=Object.freeze({bb:{standard:`T47 INTERNAL`,shellWidthMm:85.5,faceAllowanceMm:.25},headset:{upper:`IS41`,lower:`IS52`,contactAngle:`45x36`,steererUpperIn:1.25,steererLowerIn:1.5},seatpost:{diameterMm:27.2,exposedMm:220,insertionMm:120},wheels:{bsdMm:622,rimInternalMm:25,rimDepthMm:45,tyreWidthMm:35,tyreHeightMm:35},axles:{front:{diameterMm:12,widthMm:100},rear:{diameterMm:12,widthMm:142}},brakes:{frontRotorMm:160,rearRotorMm:140,standard:`FLAT_MOUNT`},cockpit:{stemLengthMm:90,barWidthMm:400},drivetrain:{chainringTeeth:50,chainringDiameterMm:210,udh:!0},routing:{penetrationDiameterMm:6}});function yf(e,t,n,r,i,a={}){return{id:e,kind:t,shape:n,center:r,dimensions:i,meta:a}}function bf({preview:e,config:t={}}){if(!e?.nodes)throw Error(`preview geometry required`);let n={...vf,...t,bb:{...vf.bb,...t.bb},headset:{...vf.headset,...t.headset},seatpost:{...vf.seatpost,...t.seatpost},wheels:{...vf.wheels,...t.wheels},axles:{front:{...vf.axles.front,...t.axles?.front},rear:{...vf.axles.rear,...t.axles?.rear}},brakes:{...vf.brakes,...t.brakes},cockpit:{...vf.cockpit,...t.cockpit},drivetrain:{...vf.drivetrain,...t.drivetrain},routing:{...vf.routing,...t.routing}},r=e.nodes,i=e.wheelRadius,a={x:r.seatTop.x-r.bb.x,y:r.seatTop.y-r.bb.y,z:r.seatTop.z-r.bb.z},o=Math.hypot(a.x,a.y,a.z)||1,s=mf(r.seatTop.x+a.x/o*n.seatpost.exposedMm,r.seatTop.y+a.y/o*n.seatpost.exposedMm,r.seatTop.z+a.z/o*n.seatpost.exposedMm),c=_f(r.headBottom,r.headTop,gf(r.headBottom,r.headTop)+n.cockpit.stemLengthMm*.25),l=mf(c.x+n.cockpit.stemLengthMm,c.y,c.z),u=mf(s.x+18,s.y,s.z+12),d=hf(r.bb,r.junction),f=_f(r.bb,r.seatTop,Math.min(130,gf(r.bb,r.seatTop)*.35)),p=_f(r.bb,r.junction,Math.min(115,gf(r.bb,r.junction)*.28));return{configuration:n,components:[yf(`WHEEL_REAR`,`wheel`,`torus`,r.rear,{majorRadiusMm:i-n.wheels.tyreHeightMm/2,tubeRadiusMm:n.wheels.tyreHeightMm/2,widthMm:n.wheels.tyreWidthMm},{rimInternalMm:n.wheels.rimInternalMm,rimDepthMm:n.wheels.rimDepthMm}),yf(`WHEEL_FRONT`,`wheel`,`torus`,r.front,{majorRadiusMm:i-n.wheels.tyreHeightMm/2,tubeRadiusMm:n.wheels.tyreHeightMm/2,widthMm:n.wheels.tyreWidthMm},{rimInternalMm:n.wheels.rimInternalMm,rimDepthMm:n.wheels.rimDepthMm}),yf(`RIM_REAR`,`rim`,`torus`,r.rear,{majorRadiusMm:319,tubeRadiusMm:3,widthMm:Math.max(5,n.wheels.rimInternalMm+5)},{depthMm:n.wheels.rimDepthMm,internalMm:n.wheels.rimInternalMm}),yf(`RIM_FRONT`,`rim`,`torus`,r.front,{majorRadiusMm:319,tubeRadiusMm:3,widthMm:Math.max(5,n.wheels.rimInternalMm+5)},{depthMm:n.wheels.rimDepthMm,internalMm:n.wheels.rimInternalMm}),yf(`AXLE_REAR`,`axle`,`cylinder`,r.rear,{radiusMm:n.axles.rear.diameterMm/2,lengthMm:n.axles.rear.widthMm,axis:`Y`}),yf(`AXLE_FRONT`,`axle`,`cylinder`,r.front,{radiusMm:n.axles.front.diameterMm/2,lengthMm:n.axles.front.widthMm,axis:`Y`}),yf(`ROTOR_REAR`,`brake`,`disc`,mf(r.rear.x,n.axles.rear.widthMm/2-8,r.rear.z),{radiusMm:n.brakes.rearRotorMm/2,thicknessMm:1.8,axis:`Y`},{standard:n.brakes.standard}),yf(`ROTOR_FRONT`,`brake`,`disc`,mf(r.front.x,n.axles.front.widthMm/2-8,r.front.z),{radiusMm:n.brakes.frontRotorMm/2,thicknessMm:1.8,axis:`Y`},{standard:n.brakes.standard}),yf(`CALIPER_REAR`,`brake`,`box`,mf(r.rear.x+35,n.axles.rear.widthMm/2-12,r.rear.z+55),{x:54,y:28,z:72},{standard:n.brakes.standard,releaseAuthority:`CONFIGURED_CALIPER_CAD_REQUIRED`}),yf(`CALIPER_FRONT`,`brake`,`box`,mf(r.front.x-35,n.axles.front.widthMm/2-12,r.front.z+55),{x:54,y:28,z:72},{standard:n.brakes.standard,releaseAuthority:`CONFIGURED_CALIPER_CAD_REQUIRED`}),yf(`BB_SHELL`,`interface`,`cylinder`,r.bb,{radiusMm:25,lengthMm:n.bb.shellWidthMm,axis:`Y`},{standard:n.bb.standard,faceAllowanceMm:n.bb.faceAllowanceMm}),yf(`HEADSET_UPPER`,`interface`,`cylinder`,r.headTop,{radiusMm:20.5,lengthMm:8,axis:`HEAD`},{standard:n.headset.upper,contactAngle:n.headset.contactAngle}),yf(`HEADSET_LOWER`,`interface`,`cylinder`,r.headBottom,{radiusMm:26,lengthMm:8,axis:`HEAD`},{standard:n.headset.lower,contactAngle:n.headset.contactAngle}),yf(`SEATPOST`,`interface`,`segment`,hf(r.seatTop,s),{radiusMm:n.seatpost.diameterMm/2,a:r.seatTop,b:s},{diameterMm:n.seatpost.diameterMm,insertionMm:n.seatpost.insertionMm}),yf(`STEM`,`cockpit`,`segment`,hf(c,l),{radiusMm:16,a:c,b:l},{lengthMm:n.cockpit.stemLengthMm}),yf(`HANDLEBAR`,`cockpit`,`cylinder`,l,{radiusMm:12,lengthMm:n.cockpit.barWidthMm,axis:`Y`}),yf(`SADDLE`,`saddle`,`box`,u,{x:245,y:138,z:24},{releaseAuthority:`CONFIGURED_SADDLE_CAD_REQUIRED`}),yf(`CHAINRING`,`drivetrain`,`disc`,mf(r.bb.x,-n.bb.shellWidthMm/2-8,r.bb.z),{radiusMm:n.drivetrain.chainringDiameterMm/2,thicknessMm:4,axis:`Y`},{teeth:n.drivetrain.chainringTeeth}),yf(`CRANK`,`drivetrain`,`segment`,hf(r.bb,r.crankEnd),{radiusMm:6,a:r.bb,b:r.crankEnd}),yf(`UDH`,`drivetrain`,`box`,mf(r.rear.x,-n.axles.rear.widthMm/2+5,r.rear.z),{x:18,y:8,z:34},{standard:`UDH`}),yf(`DI2_BATTERY`,`routing`,`cylinder`,d,{radiusMm:10,lengthMm:120,axis:`DT`},{serviceEnvelopeMm:20}),yf(`DI2_FD_PORT`,`routing`,`cylinder`,f,{radiusMm:n.routing.penetrationDiameterMm/2,lengthMm:10,axis:`Y`},{penetrationDiameterMm:n.routing.penetrationDiameterMm,reinforcementRequired:!0}),yf(`DI2_RD_PORT`,`routing`,`cylinder`,p,{radiusMm:n.routing.penetrationDiameterMm/2,lengthMm:10,axis:`Y`},{penetrationDiameterMm:n.routing.penetrationDiameterMm,reinforcementRequired:!0}),yf(`FD_PORT_REINFORCEMENT`,`laminate_reinforcement`,`cylinder`,f,{radiusMm:n.routing.penetrationDiameterMm/2+8,lengthMm:18,axis:`Y`},{localPlyPatchRequired:!0}),yf(`RD_PORT_REINFORCEMENT`,`laminate_reinforcement`,`cylinder`,p,{radiusMm:n.routing.penetrationDiameterMm/2+8,lengthMm:18,axis:`Y`},{localPlyPatchRequired:!0}),yf(`FD_SERVICE`,`service_envelope`,`box`,mf(r.bb.x+45,-38,r.bb.z+120),{x:80,y:55,z:140},{purpose:`FD installation/extraction`}),yf(`RD_SERVICE`,`service_envelope`,`box`,mf(r.rear.x+20,-80,r.rear.z-10),{x:120,y:80,z:180},{purpose:`RD/UDH installation/extraction`})],authority:`DEVELOPMENT_ASSEMBLY_ENVELOPE`,notes:[`Component envelopes support fit/interference development; controlled supplier CAD remains required for release.`]}}function xf(e){return(e?.tubes||[]).map(e=>yf(`FRAME_ENV_`+e.id,`frame_envelope`,`segment`,hf(e.a,e.b),{radiusMm:Number(e.r||6),a:e.a,b:e.b},{source:`LIVE_PREVIEW_ENVELOPE`,releaseAuthority:`CONTROLLED_CAD_REQUIRED`}))}function Sf(e){let t=e.center||{x:0,y:0,z:0},n=e.dimensions||{};if(e.shape===`torus`){let e=Number(n.majorRadiusMm||0)+Number(n.tubeRadiusMm||0),r=Number(n.widthMm||n.tubeRadiusMm*2||0)/2;return{min:{x:t.x-e,y:t.y-r,z:t.z-e},max:{x:t.x+e,y:t.y+r,z:t.z+e}}}if(e.shape===`disc`){let e=Number(n.radiusMm||0),r=Number(n.thicknessMm||2)/2;return{min:{x:t.x-e,y:t.y-r,z:t.z-e},max:{x:t.x+e,y:t.y+r,z:t.z+e}}}if(e.shape===`cylinder`){let e=Number(n.radiusMm||0),r=Number(n.lengthMm||0)/2;return n.axis===`Y`?{min:{x:t.x-e,y:t.y-r,z:t.z-e},max:{x:t.x+e,y:t.y+r,z:t.z+e}}:{min:{x:t.x-e,y:t.y-e,z:t.z-r},max:{x:t.x+e,y:t.y+e,z:t.z+r}}}if(e.shape===`segment`){let e=n.a||t,r=n.b||t,i=Number(n.radiusMm||0);return{min:{x:Math.min(e.x,r.x)-i,y:Math.min(e.y,r.y)-i,z:Math.min(e.z,r.z)-i},max:{x:Math.max(e.x,r.x)+i,y:Math.max(e.y,r.y)+i,z:Math.max(e.z,r.z)+i}}}let r=Number(n.x||0)/2,i=Number(n.y||0)/2,a=Number(n.z||0)/2;return{min:{x:t.x-r,y:t.y-i,z:t.z-a},max:{x:t.x+r,y:t.y+i,z:t.z+a}}}function Cf(e,t,n,r){return Math.max(n-t,e-r,0)}function wf(e,t){let n=Sf(e),r=Sf(t),i=Cf(n.min.x,n.max.x,r.min.x,r.max.x),a=Cf(n.min.y,n.max.y,r.min.y,r.max.y),o=Cf(n.min.z,n.max.z,r.min.z,r.max.z);if(i||a||o)return Math.hypot(i,a,o);let s=Math.min(n.max.x,r.max.x)-Math.max(n.min.x,r.min.x),c=Math.min(n.max.y,r.max.y)-Math.max(n.min.y,r.min.y),l=Math.min(n.max.z,r.max.z)-Math.max(n.min.z,r.min.z);return-Math.min(s,c,l)}function Tf(e,t=48){let n=e.dimensions.a,r=e.dimensions.b,i=[];for(let e=0;e<=t;e++){let a=e/t;i.push({x:n.x+(r.x-n.x)*a,y:n.y+(r.y-n.y)*a,z:n.z+(r.z-n.z)*a})}return i}function Ef(e,t){let n=e.center,r=e.dimensions,i=+r.majorRadiusMm,a=+r.tubeRadiusMm,o=+t.dimensions.radiusMm||0,s=1/0;for(let e of Tf(t)){let t=Math.hypot(e.x-n.x,e.z-n.z),r=Math.hypot(t-i,e.y-n.y);s=Math.min(s,r-a-o)}return s}function Df(e,t){let n=e.center,r=e.dimensions,i=+r.radiusMm,a=(+r.thicknessMm||2)/2,o=+t.dimensions.radiusMm||0,s=1/0;for(let e of Tf(t)){let t=Math.hypot(e.x-n.x,e.z-n.z),r=Math.abs(e.y-n.y),c=Math.max(0,t-i),l=Math.max(0,r-a),u=t<=i&&r<=a?-Math.min(i-t,a-r):Math.hypot(c,l);s=Math.min(s,u-o)}return s}function Of(e,t){return e.shape===`torus`&&t.shape===`segment`?Ef(e,t):t.shape===`torus`&&e.shape===`segment`?Ef(t,e):e.shape===`disc`&&t.shape===`segment`?Df(e,t):t.shape===`disc`&&e.shape===`segment`?Df(t,e):wf(e,t)}var kf=new Set(`AXLE_REAR|WHEEL_REAR.AXLE_FRONT|WHEEL_FRONT.ROTOR_REAR|WHEEL_REAR.ROTOR_FRONT|WHEEL_FRONT.AXLE_REAR|ROTOR_REAR.AXLE_FRONT|ROTOR_FRONT.AXLE_REAR|UDH.BB_SHELL|CHAINRING.BB_SHELL|CRANK.HEADSET_UPPER|STEM.STEM|HANDLEBAR.SADDLE|SEATPOST.BB_SHELL|FRAME_ENV_CHAINSTAY.BB_SHELL|FRAME_ENV_DOWN_TUBE.BB_SHELL|FRAME_ENV_SEAT_TUBE.HEADSET_LOWER|FRAME_ENV_HEAD_TUBE.HEADSET_LOWER|FRAME_ENV_FORK_UPPER.HEADSET_UPPER|FRAME_ENV_HEAD_TUBE.SEATPOST|FRAME_ENV_SEAT_TUBE.SEATPOST|FRAME_ENV_TOP_TUBE.DI2_BATTERY|FRAME_ENV_DOWN_TUBE.AXLE_REAR|FRAME_ENV_CHAINSTAY.AXLE_REAR|FRAME_ENV_SEATSTAY.AXLE_FRONT|FRAME_ENV_FORK_LOWER.RD_SERVICE|UDH.RD_SERVICE|AXLE_REAR.FD_SERVICE|CHAINRING.WHEEL_REAR|RIM_REAR.WHEEL_FRONT|RIM_FRONT.RIM_REAR|AXLE_REAR.RIM_FRONT|AXLE_FRONT.DI2_FD_PORT|FD_PORT_REINFORCEMENT.DI2_RD_PORT|RD_PORT_REINFORCEMENT.ROTOR_REAR|CALIPER_REAR.ROTOR_FRONT|CALIPER_FRONT`.split(`.`).map(e=>e.split(`|`).sort().join(`|`)));function Af(e,t){return[e.id,t.id].sort().join(`|`)}function jf(e,{minimumGapMm:t=2,ignorePairs:n=[]}={}){let r=new Set([...kf,...n.map(e=>Array.isArray(e)?[...e].sort().join(`|`):String(e))]),i=[],a=e?.components||[];for(let e=0;e<a.length;e++)for(let n=e+1;n<a.length;n++){let o=a[e],s=a[n],c=Af(o,s);if(r.has(c)||o.kind===`frame_envelope`&&s.kind===`frame_envelope`)continue;let l=Of(o,s),u=o.kind===`service_envelope`||s.kind===`service_envelope`,d=o.kind===`frame_envelope`||s.kind===`frame_envelope`,f=l<0?u?d?`SERVICE_CAD_REQUIRED`:`SERVICE_BLOCKED`:d?`CAD_REQUIRED`:`INTERFERENCE`:l<t?d?u?`SERVICE_CAD_REQUIRED`:`CAD_REQUIRED`:`MARGIN_LOW`:`CLEAR`;i.push({a:o.id,b:s.id,gapMm:l,status:f,method:o.shape===`torus`||s.shape===`torus`||o.shape===`disc`||s.shape===`disc`?`SHAPE_AWARE_ENVELOPE`:`CONSERVATIVE_AABB_ENVELOPE`})}i.sort((e,t)=>e.gapMm-t.gapMm);let o=i.filter(e=>e.status===`INTERFERENCE`),s=i.filter(e=>e.status===`SERVICE_BLOCKED`),c=i.filter(e=>e.status===`CAD_REQUIRED`||e.status===`SERVICE_CAD_REQUIRED`);return{status:o.length?`FAIL`:s.length?`PARTIAL_SERVICE`:c.length?`PARTIAL_CAD`:i.some(e=>e.status===`MARGIN_LOW`)?`PARTIAL`:`PASS`,minimumGapMm:t,governing:o[0]||s[0]||c[0]||i[0]||null,rows:i,hardInterferences:o,serviceBlocks:s,cadRequired:c,authority:`DEVELOPMENT_SCREENING_ONLY`}}var Mf=e=>e*Math.PI/180;function Nf({bb:e,frontAxle:t,wheelRadius:n,crankLength:r,tyreWidthMm:i=35,shoeLengthMm:a=275,cleatFromHeelMm:o=165,shoeWidthMm:s=100,pedalLateralMm:c=72.5,steeringAnglesDeg:l=[-45,-35,-25,-15,0,15,25,35,45],crankStepDeg:u=2}){if(!e||!t)throw Error(`BB and front axle required`);let d=Math.max(0,a-o),f=Math.max(1,Number(i)/2),p=Math.max(1,Number(n)-f),m=Math.max(10,Number(s)*.25),h=null,g=[];for(let n of[-1,1])for(let i of l){let a=Mf(i),o=Math.cos(a),s=Math.sin(a),l=-Math.sin(a),_=Math.cos(a);for(let a=0;a<360;a+=u){let u=Mf(a),v={x:e.x+r*Math.cos(u),y:e.y+n*c,z:e.z+r*Math.sin(u)},y={x:v.x+d,y:v.y,z:v.z},b=y.x-t.x,x=y.y-t.y,S=y.z-t.z,C=b*o+x*s,w=b*l+x*_,T=Math.hypot(Math.hypot(C,S)-p,w)-f-m,E={side:n<0?`LEFT`:`RIGHT`,steeringDeg:i,crankDeg:a,clearanceMm:T,toe:y};g.push(E),(!h||E.clearanceMm<h.clearanceMm)&&(h=E)}}return{status:h?.clearanceMm<0?`OVERLAP`:h?.clearanceMm<10?`LOW_MARGIN`:`CLEAR`,governing:h,inputs:{shoeLengthMm:a,cleatFromHeelMm:o,shoeWidthMm:s,pedalLateralMm:c,crankLength:r,wheelRadius:n,tyreWidthMm:i,frontAxle:{...t},bb:{...e}},samples:g,method:`3D_STEERED_WHEEL_TORUS_ENVELOPE_CRANK_SWEEP`,note:`Development screening model. Final toe-overlap release requires configured shoe/pedal/crank and controlled wheel/tyre geometry.`}}var Pf=new Set([0,45,-45,90]);function Ff({id:e,patchId:t,materialId:n,orientationDeg:r,thicknessMm:i,quantity:a=1,side:o=`BOTH`,clockingDeg:s=0,overlapMm:c=0,termination:l=`STAGGERED`,surface:u=`OML`,layupOrder:d=null,plyCutId:f=``,toolSide:p=``,layupDatum:m=``,startStationMm:h=null,endStationMm:g=null,dropDistanceMm:_=null,staggerPositionMm:v=null,featherLengthMm:y=null,debulkAfter:b=!1}){let x=d==null||d===``?null:Number(d),S=e=>e==null||e===``?null:Number(e),C={id:String(e||``),patchId:String(t||``),materialId:String(n||``),orientationDeg:Number(r),thicknessMm:Number(i),quantity:Number(a),side:String(o),clockingDeg:Number(s),overlapMm:Number(c),termination:String(l),surface:String(u),layupOrder:x,plyCutId:String(f||``),toolSide:String(p||``),layupDatum:String(m||``),startStationMm:S(h),endStationMm:S(g),dropDistanceMm:S(_),staggerPositionMm:S(v),featherLengthMm:S(y),debulkAfter:!!b},w=If(C);if(w.length)throw Error(w.join(`; `));return C}function If(e){let t=[];e?.id||t.push(`ply id required`),e?.patchId||t.push(`patch id required`),e?.materialId||t.push(`material id required`),Pf.has(Number(e?.orientationDeg))||t.push(`orientation must be 0/+45/-45/90`),Number(e?.thicknessMm)>0||t.push(`positive thickness required`),Number(e?.quantity)>=1||t.push(`quantity >=1 required`),[`LEFT`,`RIGHT`,`BOTH`].includes(String(e?.side))||t.push(`side must be LEFT/RIGHT/BOTH`),[`OML`,`IML`,`MID`].includes(String(e?.surface))||t.push(`surface must be OML/IML/MID`),e?.layupOrder!=null&&(!Number.isInteger(Number(e.layupOrder))||Number(e.layupOrder)<1)&&t.push(`layup order must be a positive integer`);for(let n of[`startStationMm`,`endStationMm`,`dropDistanceMm`,`staggerPositionMm`,`featherLengthMm`])e?.[n]!=null&&(!Number.isFinite(Number(e[n]))||Number(e[n])<0)&&t.push(n+` must be a non-negative number`);return e?.startStationMm!=null&&e?.endStationMm!=null&&Number(e.endStationMm)<Number(e.startStationMm)&&t.push(`endStationMm must be >= startStationMm`),t}function Lf({configurationId:e,revision:t=`Rev-1`,plies:n=[]}){let r=n.map(e=>Ff(e));return{schema:`VYNDI_PLY_BOOK_V1`,configurationId:String(e||`UNSET`),revision:t,plies:r,status:`DEVELOPMENT`,updatedAt:new Date().toISOString()}}function Rf(e,t){return{...e,plies:[...e.plies||[],Ff(t)],updatedAt:new Date().toISOString()}}function zf(e,t,n){let r=!1,i=(e.plies||[]).map(e=>e.id===t?(r=!0,Ff({...e,...n,id:e.id})):e);if(!r)throw Error(`Ply not found: `+t);return{...e,plies:i,updatedAt:new Date().toISOString()}}function Bf(e,t){return{...e,plies:(e.plies||[]).filter(e=>e.id!==t),updatedAt:new Date().toISOString()}}function Vf(e){let t=e?.plies||[],n={},r={},i={},a=0,o=0;for(let e of t){let t=Number(e.quantity||1),s=Number(e.thicknessMm)*t;a+=s,o+=t,n[e.patchId]=(n[e.patchId]||0)+s,r[e.materialId]=(r[e.materialId]||0)+t,i[e.orientationDeg]=(i[e.orientationDeg]||0)+t}return{totalRows:t.length,totalPlyCount:o,totalThicknessMm:a,byPatch:n,byMaterial:r,byOrientation:i}}function Hf(e){let t=[`id`,`patchId`,`materialId`,`orientationDeg`,`thicknessMm`,`quantity`,`side`,`layupOrder`,`clockingDeg`,`overlapMm`,`termination`,`surface`,`plyCutId`,`toolSide`,`layupDatum`,`startStationMm`,`endStationMm`,`dropDistanceMm`,`staggerPositionMm`,`featherLengthMm`,`debulkAfter`],n=(e.plies||[]).map(e=>t.map(t=>JSON.stringify(e[t]??``)).join(`,`));return[t.join(`,`),...n].join(`
`)}var Uf=[`patchId`,`materialId`,`orientationDeg`,`thicknessMm`,`quantity`,`side`,`surface`,`layupOrder`,`clockingDeg`,`overlapMm`,`termination`],Wf={OML:0,MID:1,IML:2};function Gf(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function Kf(e){return e&&typeof e==`object`&&!Array.isArray(e)?{...e}:{}}function qf(e){let t=e&&typeof e==`object`?e:{},n=t.plyBook||t;if(n?.schema!==`VYNDI_PLY_BOOK_V1`||!Array.isArray(n?.plies))throw Error(`unsupported Ply Book JSON`);return{plyBook:{schema:`VYNDI_PLY_BOOK_V1`,configurationId:String(n.configurationId||`UNSET`),revision:String(n.revision||`UNSPECIFIED`),status:String(n.status||`DEVELOPMENT`),plies:n.plies.map(e=>({...e,layupOrder:e.layupOrder==null?null:Number(e.layupOrder)}))},patchAreas:Kf(t.patchAreas),materialDensity:Kf(t.materialDensity)}}function Jf(e){let t=Math.max(1,Math.trunc(Gf(e.quantity,1)));return Array.from({length:t},(n,r)=>({layerId:t===1?String(e.id):`${e.id}.${r+1}`,sourcePlyId:String(e.id),sequenceWithinPly:r+1,patchId:String(e.patchId),materialId:String(e.materialId),orientationDeg:Gf(e.orientationDeg),thicknessMm:Gf(e.thicknessMm),side:String(e.side||`BOTH`),surface:String(e.surface||`OML`),layupOrder:e.layupOrder==null?null:Number(e.layupOrder),clockingDeg:Gf(e.clockingDeg),overlapMm:Gf(e.overlapMm),termination:String(e.termination||`STAGGERED`)}))}function Yf(e,t){let n=e.filter(e=>e.side===t||e.side===`BOTH`),r=new Map;for(let e of n){if(!Number.isInteger(e.layupOrder)||e.layupOrder<1)return{side:t,layers:n,orderStatus:`UNVERIFIED`,orderReason:`Every applicable ply row requires a positive integer layupOrder before OML→IML order is governed.`};let i=r.get(e.layupOrder);if(i&&i!==e.sourcePlyId)return{side:t,layers:n,orderStatus:`UNVERIFIED`,orderReason:`layupOrder ${e.layupOrder} is assigned to multiple ply rows.`};r.set(e.layupOrder,e.sourcePlyId)}let i=[...n].sort((e,t)=>e.layupOrder-t.layupOrder||e.sequenceWithinPly-t.sequenceWithinPly||e.sourcePlyId.localeCompare(t.sourcePlyId));if(!i.length)return{side:t,layers:i,orderStatus:`EMPTY`,orderReason:`No plies apply to this side.`};let a=i.map(e=>Wf[e.surface]),o=a.every(Number.isFinite),s=o&&a.every((e,t)=>t===0||e>=a[t-1]);return!o||i[0].surface!==`OML`||i.at(-1).surface!==`IML`||!s?{side:t,layers:i,orderStatus:`UNVERIFIED`,orderReason:`Explicit layupOrder exists, but surface progression must run monotonically from OML through optional MID plies to IML.`}:{side:t,layers:i,orderStatus:`VERIFIED_OML_TO_IML`,orderReason:`Explicit layupOrder and OML→MID→IML surface progression verified.`}}function Xf(e,{patchAreas:t={},materialDensity:n={}}={}){let r=qf(e).plyBook,i=new Map,a=0,o=0;for(let e of r.plies){let t=String(e.patchId||``);i.has(t)||i.set(t,{patchId:t,rows:[],layers:[],orientationCounts:{},materials:new Set,surfaces:new Set,sides:new Set,terminations:new Set,nominalThicknessMm:0});let n=i.get(t),r=Jf(e);n.rows.push({...e}),n.layers.push(...r);for(let e of r){let t=String(e.orientationDeg);n.orientationCounts[t]=(n.orientationCounts[t]||0)+1,n.materials.add(e.materialId),n.surfaces.add(e.surface),n.sides.add(e.side),n.terminations.add(e.termination),n.nominalThicknessMm+=e.thicknessMm,o+=e.thicknessMm,a+=1}}let s=[...i.values()].map(e=>({...e,nominalThicknessMm:Number(e.nominalThicknessMm.toFixed(6)),areaMm2:Number.isFinite(Number(t[e.patchId]))?Number(t[e.patchId]):null,materials:[...e.materials],surfaces:[...e.surfaces],sides:[...e.sides],terminations:[...e.terminations],stacks:{LEFT:Yf(e.layers,`LEFT`),RIGHT:Yf(e.layers,`RIGHT`)}}));return{schema:`VYNDI_PLY_ARCHITECTURE_V1`,configurationId:r.configurationId,revision:r.revision,status:r.status,patchCount:s.length,totalRowCount:r.plies.length,totalPlyCount:a,totalNominalThicknessMm:Number(o.toFixed(6)),patchAreas:{...t},materialDensity:{...n},patches:s}}function Zf(e){return JSON.stringify(Object.fromEntries(Uf.map(t=>[t,e?.[t]??null])))}function Qf(e){let t=new Map;for(let n of e?.patches||[])for(let e of n.rows||[])t.set(String(e.id),e);return t}function $f(e,t){let n=Qf(e),r=Qf(t),i=[],a=[],o=[];for(let[e,t]of n)r.has(e)?Zf(t)!==Zf(r.get(e))&&o.push({id:e,current:t,reference:r.get(e),fields:Uf.filter(n=>(t?.[n]??null)!==(r.get(e)?.[n]??null))}):i.push(t);for(let[e,t]of r)n.has(e)||a.push(t);let s=(e,t)=>String(e.id).localeCompare(String(t.id));return i.sort(s),a.sort(s),o.sort((e,t)=>String(e.id).localeCompare(String(t.id))),{schema:`VYNDI_PLY_ARCHITECTURE_DIFF_V1`,currentRevision:e?.revision||`UNSPECIFIED`,referenceRevision:t?.revision||`UNSPECIFIED`,status:i.length||a.length||o.length?`CHANGED`:`UNCHANGED`,added:i,removed:a,changed:o}}var ep=[`CAD_PATCH`,`FEA_SET`,`PLY_PATCH`,`MATERIAL_CARD`,`TEST_CASE`,`DRAWING`,`INTERFACE`,`EVIDENCE`];function tp(){return{schema:`VYNDI_TRACE_V1`,nodes:[],links:[]}}function np(e,t){if(!t?.id)throw Error(`trace node id required`);if(!ep.includes(t.kind))throw Error(`unsupported trace kind `+t.kind);if(e.nodes.some(e=>e.id===t.id))throw Error(`duplicate trace node `+t.id);let n=t.kind===`CAD_PATCH`||t.kind===`FEA_SET`;return{...e,nodes:[...e.nodes,{id:t.id,kind:t.kind,label:t.label||t.id,revision:t.revision||null,source:t.source||null,verification:t.verification||(n?`UNVERIFIED`:`NOT_REQUIRED`),evidence:t.evidence||null}]}}function rp(e,{from:t,to:n,relation:r,evidence:i=null,verification:a=`UNVERIFIED`}){let o=new Set(e.nodes.map(e=>e.id));if(!o.has(t)||!o.has(n))throw Error(`trace link endpoint missing`);return{...e,links:[...e.links,{from:t,to:n,relation:String(r||`RELATED_TO`),evidence:i,verification:a}]}}function ip(e,t,{verification:n=`VERIFIED`,source:r=null,evidence:i=null}={}){if(!e.nodes.some(e=>e.id===t))throw Error(`trace node not found: `+t);return{...e,nodes:e.nodes.map(e=>e.id===t?{...e,verification:n,source:r??e.source,evidence:i??e.evidence}:e)}}function ap(e,{from:t,to:n,relation:r,verification:i=`VERIFIED`,evidence:a=null}){let o=!1,s=e.links.map(e=>e.from===t&&e.to===n&&e.relation===r?(o=!0,{...e,verification:i,evidence:a??e.evidence}):e);if(!o)throw Error(`trace link not found`);return{...e,links:s}}function op(e,{requireVerifiedMappings:t=!1}={}){let n=Object.fromEntries(e.nodes.map(e=>[e.id,0]));for(let t of e.links)n[t.from]=(n[t.from]||0)+1,n[t.to]=(n[t.to]||0)+1;let r=Object.entries(n).filter(([,e])=>e===0).map(([e])=>e),i=e.links.filter(e=>!Object.prototype.hasOwnProperty.call(n,e.from)||!Object.prototype.hasOwnProperty.call(n,e.to)),a=t?e.nodes.filter(e=>[`CAD_PATCH`,`FEA_SET`].includes(e.kind)&&e.verification!==`VERIFIED`):[],o=t?e.links.filter(e=>[`APPLIES_TO`,`MESHED_AS`].includes(e.relation)&&e.verification!==`VERIFIED`):[],s=[...a.map(e=>e.id),...o.map(e=>`${e.from}→${e.to}`)];return{status:i.length?`FAIL`:r.length?`PARTIAL`:s.length?`UNVERIFIED`:`PASS`,isolated:r,broken:i,unverifiedMappings:s,nodeCount:e.nodes.length,linkCount:e.links.length}}function sp({areaMm2:e,thicknessMm:t,densityGcm3:n,quantity:r=1,wastePct:i=0}){return Number(e)*Number(t)*Number(r)/1e3*Number(n)*(1+Number(i)/100)}function cp({patches:e,plies:t,materials:n,wastePct:r=0}){let i=[],a=0;for(let o of t||[]){let t=e?.[o.patchId],s=n?.[o.materialId];if(!t||!Number.isFinite(+t.areaMm2)||+t.areaMm2<=0){i.push({plyId:o.id,status:`BLOCKED`,reason:`positive patch area missing`});continue}let c=s?.densityGcm3;if(!Number.isFinite(+c)||+c<=0){i.push({plyId:o.id,status:`BLOCKED`,reason:`positive material density missing`});continue}let l=sp({areaMm2:+t.areaMm2,thicknessMm:+o.thicknessMm,densityGcm3:+c,quantity:+(o.quantity||1),wastePct:r});a+=l,i.push({plyId:o.id,patchId:o.patchId,massG:l,status:`ESTIMATED`})}let o=i.filter(e=>e.status===`BLOCKED`);return{status:o.length?`PARTIAL`:`ESTIMATED`,totalG:a,rows:i,blocked:o,wastePct:r,authority:`PLY_AREA_DENSITY_ESTIMATE`}}function lp({laminateMassG:e,insertsG:t=0,paintG:n=0,adhesiveG:r=0,hardwareG:i=0}){return{totalG:[e,t,n,r,i].reduce((e,t)=>e+Number(t||0),0),breakdown:{laminateMassG:Number(e||0),insertsG:Number(t||0),paintG:Number(n||0),adhesiveG:Number(r||0),hardwareG:Number(i||0)},status:`ESTIMATED_NOT_RELEASE_MASS`}}function up(e=[]){return{schema:`VYNDI_BOM_V1`,items:e.map(dp),status:`DEVELOPMENT`}}function dp(e){let t=e.massG==null?null:Number(e.massG);return{id:String(e.id),description:String(e.description||e.id),qty:Number(e.qty??1),massG:Number.isFinite(t)&&t>0?t:null,source:e.source||null,status:e.status||`UNVERIFIED`}}function fp(e){let t=0,n=[];for(let r of e?.items||[])Number.isFinite(r.massG)?t+=r.massG*r.qty:n.push(r.id);return{knownMassG:t,unknownItems:n,status:n.length?`PARTIAL`:`COMPLETE`}}function pp(e,t){let n=dp(t),r=[...e.items||[]],i=r.findIndex(e=>e.id===n.id);return i>=0?r[i]=n:r.push(n),{...e,items:r}}function mp(){return up([{id:`FRAME`,description:`VYNDI Altitude frameset frame`,massG:null,source:`VEDM-502`,status:`TARGET_850_900_G_M`},{id:`FORK`,description:`FK75 fork`,massG:null,status:`UNVERIFIED`},{id:`SEATPOST`,description:`27.2 mm seatpost`,massG:null,status:`UNVERIFIED`},{id:`HEADSET`,description:`IS41/IS52 headset`,massG:null,status:`UNVERIFIED`},{id:`BB`,description:`T47 internal bottom bracket`,massG:null,status:`UNVERIFIED`},{id:`AXLES`,description:`12x100 / 12x142 thru axles`,massG:null,status:`UNVERIFIED`},{id:`BRAKES`,description:`Flat mount calipers + 140/160 rotors`,massG:null,status:`UNVERIFIED`},{id:`DRIVETRAIN`,description:`Configured drivetrain / UDH`,massG:null,status:`UNVERIFIED`}])}function hp(e){return typeof e==`number`&&Number.isFinite(e)}function gp(e,t,{path:n=``}={}){let r=new Set([...Object.keys(e||{}),...Object.keys(t||{})]),i=[];for(let a of r){let r=n?n+`.`+a:a,o=e?.[a],s=t?.[a];if(o&&s&&typeof o==`object`&&typeof s==`object`&&!Array.isArray(o)&&!Array.isArray(s)){i.push(...gp(o,s,{path:r}));continue}JSON.stringify(o)!==JSON.stringify(s)&&i.push({path:r,from:o??null,to:s??null,delta:hp(o)&&hp(s)?s-o:null})}return i}function _p(e,t,n,r){let i=gp(n,r);return{fromRevision:e,toRevision:t,changes:i,numericChanges:i.filter(e=>e.delta!=null),status:i.length?`CHANGED`:`IDENTICAL`}}function vp(e,t){return[...new Set([...Object.keys(e||{}),...Object.keys(t||{})])].map(n=>{let r=e?.[n],i=t?.[n];if(!r||!i)return{id:n,status:`MISSING`};let a=i.x-r.x,o=i.y-r.y,s=i.z-r.z;return{id:n,dx:a,dy:o,dz:s,magnitudeMm:Math.hypot(a,o,s),status:`OK`}})}function yp({configurationId:e,geometryFingerprint:t,speedsMS:n=[8.33,11.11,13.89],yawDeg:r=[0,5,10,15],referenceAreaM2:i=null,temperatureC:a=20,pressurePa:o=101325}){if(!e)throw Error(`configurationId required`);return{schema:`VYNDI_CFD_CASE_V1`,configurationId:e,geometryFingerprint:t||null,conditions:{speedsMS:n,yawDeg:r,temperatureC:a,pressurePa:o},referenceAreaM2:i,solver:{required:`SIEMENS_SIMCENTER_OR_EQUIVALENT`,status:`NOT_RUN`},outputsRequired:[`Cd`,`Cl`,`Cm`,`CdA`,`pressureField`,`wallShear`,`separationNotes`],releaseAuthority:`EXTERNAL_SOLVER_EVIDENCE_REQUIRED`}}function bp(e,t){let n=[];e||n.push(`result missing`),e?.configurationId!==t?.configurationId&&n.push(`configuration mismatch`),t?.geometryFingerprint&&e?.geometryFingerprint!==t.geometryFingerprint&&n.push(`geometry fingerprint mismatch`),(!Array.isArray(e?.rows)||!e.rows.length)&&n.push(`result rows missing`);for(let[t,r]of(e?.rows||[]).entries())for(let e of[`speedMS`,`yawDeg`,`Cd`])Number.isFinite(+r[e])||n.push(`row ${t} missing ${e}`);return{ok:n.length===0,status:n.length?`BLOCKED`:`ACCEPTED_FOR_DEVELOPMENT`,errors:n}}var xp=[`TOOLING_STRATEGY`,`MOULD_SPLIT`,`CORE_MANDREL`,`PLY_KIT`,`LAYUP`,`DEBULK`,`INSERTS`,`BAGGING`,`CURE`,`DEMOLD`,`TRIM_DRILL`,`BOND_ASSEMBLE`,`FINISH`,`QC_NDT`];function Sp(e){return Array.isArray(e?.evidence)&&e.evidence.some(e=>String(e||``).trim())}function Cp({configurationId:e,revision:t,stages:n={}}){return{schema:`VYNDI_MFG_PLAN_V1`,configurationId:e,revision:t||`DEVELOPMENT`,stages:Object.fromEntries(xp.map(e=>[e,{status:`OPEN`,evidence:[],...n[e]||{}}])),status:`DEVELOPMENT`}}function wp(e,t,n){if(!xp.includes(t))throw Error(`Unknown manufacturing stage `+t);let r={...e.stages[t],...n};if([`PASS`,`APPROVED`].includes(String(r.status))&&!Sp(r))throw Error(t+` requires evidence before `+r.status);return{...e,stages:{...e.stages,[t]:r}}}function Tp(e){let t=xp.map(t=>{let n={id:t,...e.stages[t]},r=Sp(n),i=[`PASS`,`APPROVED`].includes(n.status)&&!r?`EVIDENCE_REQUIRED`:n.status;return{...n,evidenceOk:r,effectiveStatus:i}}),n=t.filter(e=>e.effectiveStatus===`FAIL`),r=t.filter(e=>![`PASS`,`APPROVED`].includes(e.effectiveStatus));return{status:n.length?`FAIL`:r.length?`PARTIAL`:`PASS`,failed:n.map(e=>e.id),open:r.map(e=>e.id),rows:t}}var Ep=[`VISUAL`,`TAP`,`ULTRASONIC`,`CT`,`THERMOGRAPHY`,`DIMENSIONAL`];function Dp(e){return Array.isArray(e?.evidence)&&e.evidence.some(e=>String(e||``).trim())}function Op({id:e,zone:t,method:n,criterion:r,result:i=`NOT_RUN`,evidence:a=[]}){if(!e||!t)throw Error(`inspection id and zone required`);if(!Ep.includes(n))throw Error(`unsupported NDT method`);if([`PASS`,`NCR_ACCEPTED`].includes(String(i))&&!Dp({evidence:a}))throw Error(`QC/NDT pass disposition requires evidence`);return{id:e,zone:t,method:n,criterion:String(r||``),result:i,evidence:a}}function kp(e=[]){return{schema:`VYNDI_QC_NDT_V1`,items:e.map(Op),status:`DEVELOPMENT`}}function Ap(e){let t=(e.items||[]).map(e=>({...e,evidenceOk:Dp(e),effectiveResult:[`PASS`,`NCR_ACCEPTED`].includes(e.result)&&!Dp(e)?`EVIDENCE_REQUIRED`:e.result})),n=t.filter(e=>e.effectiveResult===`FAIL`),r=t.filter(e=>![`PASS`,`FAIL`,`NCR_ACCEPTED`].includes(e.effectiveResult));return{status:n.length?`FAIL`:r.length?`PARTIAL`:`PASS`,failed:n.map(e=>e.id),open:r.map(e=>e.id),rows:t}}var jp=[`ISO4210_FRAME_FATIGUE_PEDALLING`,`ISO4210_FRAME_FATIGUE_HORIZONTAL`,`ISO4210_FRAME_IMPACT`,`FORK_FATIGUE`,`FORK_IMPACT`,`BRAKE_MOUNT`,`BB_STIFFNESS`,`HEAD_TUBE_STIFFNESS`,`FIELD_RIDE`];function Mp(e){return Array.isArray(e?.evidence)&&e.evidence.some(e=>String(e||``).trim())}function Np({configurationId:e,cases:t={}}){return{schema:`VYNDI_VALIDATION_V1`,configurationId:e,cases:Object.fromEntries(jp.map(e=>[e,{status:`NOT_RUN`,evidence:[],...t[e]||{}}]))}}function Pp(e,t,n){if(!jp.includes(t))throw Error(`Unknown validation case `+t);let r={...e.cases[t],...n};if([`PASS`,`WAIVED_WITH_AUTHORITY`].includes(String(r.status))&&!Mp(r))throw Error(t+` requires evidence before `+r.status);return{...e,cases:{...e.cases,[t]:r}}}function Fp(e){let t=jp.map(t=>{let n={id:t,...e.cases[t]},r=Mp(n),i=[`PASS`,`WAIVED_WITH_AUTHORITY`].includes(n.status)&&!r?`EVIDENCE_REQUIRED`:n.status;return{...n,evidenceOk:r,effectiveStatus:i}}),n=t.filter(e=>e.effectiveStatus===`FAIL`),r=t.filter(e=>![`PASS`,`WAIVED_WITH_AUTHORITY`].includes(e.effectiveStatus));return{status:n.length?`FAIL`:r.length?`PARTIAL`:`PASS`,failed:n.map(e=>e.id),open:r.map(e=>e.id),rows:t}}var Ip=class{constructor({baseUrl:e=`http://127.0.0.1:8794`,token:t=``}={}){this.baseUrl=e.replace(/\/$/,``),this.token=t}headers(){return{"content-type":`application/json`,...this.token?{authorization:`Bearer `+this.token}:{}}}async request(e,t={}){let n=await fetch(this.baseUrl+e,{...t,headers:{...this.headers(),...t.headers||{}}});if(!n.ok)throw Error(`Simcenter bridge ${n.status}: ${await n.text()}`);return n.headers.get(`content-type`)?.includes(`json`)?n.json():n.text()}health(){return this.request(`/health`)}prepare(e){return this.request(`/cases`,{method:`POST`,body:JSON.stringify(e)})}run(e){return this.request(`/cases/${encodeURIComponent(e)}/run`,{method:`POST`})}result(e){return this.request(`/cases/${encodeURIComponent(e)}/result`)}};function Lp({configurationId:e,geometryFingerprint:t,meshRef:n,materialRef:r,loadCases:i=[]}){return{schema:`VYNDI_SIMCENTER_STRUCTURAL_V1`,configurationId:e,geometryFingerprint:t,meshRef:n,materialRef:r,loadCases:i,requiredOutputs:[`displacement`,`strain`,`sigma1`,`sigma2`,`tau12`,`failureIndex`],status:`PREPARED_NOT_RUN`}}function Rp(e,t){let n=[],r=e?.result??e;(!r||typeof r!=`object`)&&n.push(`result missing`);let i=r?.configurationId??r?.case?.configurationId,a=r?.geometryFingerprint??r?.case?.geometryFingerprint;return i&&i!==t?.configurationId&&n.push(`configuration mismatch`),t?.geometryFingerprint&&a&&a!==t.geometryFingerprint&&n.push(`geometry fingerprint mismatch`),(r?.fields??r?.outputs??r?.meshes)||n.push(`solver fields missing`),{ok:n.length===0,status:n.length?`BLOCKED`:`ACCEPTED_FOR_DEVELOPMENT`,errors:n,result:r}}function zp(e){return Array.isArray(e)?e.map(zp):e&&typeof e==`object`?Object.fromEntries(Object.keys(e).sort().map(t=>[t,zp(e[t])])):e}function Bp(e){return JSON.stringify(zp(e))}function Vp(e){let t=Bp(e),n=2166136261;for(let e=0;e<t.length;e++)n^=t.charCodeAt(e),n=Math.imul(n,16777619);return`fnv1a32-`+(n>>>0).toString(16).padStart(8,`0`)}function Hp({configurationId:e,revision:t,geometry:n,assembly:r,clearance:i,laminate:a,manufacturing:o,qc:s,validation:c,cfd:l,traceability:u,bom:d,mass:f,readiness:p}){let m={schema:`VYNDI_ENGINEERING_EVIDENCE_V1`,configurationId:e,revision:t,geometry:n,assembly:r,clearance:i,laminate:a,manufacturing:o,qc:s,validation:c,cfd:l,traceability:u,bom:d,mass:f,readiness:p,releaseAuthority:`HUMAN_APPROVAL_REQUIRED`},h=Vp(m);return{...m,createdAt:new Date().toISOString(),fingerprint:h}}var Up=class{constructor({baseUrl:e=``,token:t=``}={}){this.baseUrl=e.replace(/\/$/,``),this.token=t}async push(e){if(!this.baseUrl)throw Error(`VYNDI OS evidence endpoint not configured`);let t=await fetch(this.baseUrl+`/api/engineering/evidence`,{method:`POST`,headers:{"content-type":`application/json`,...this.token?{authorization:`Bearer `+this.token}:{}},body:JSON.stringify(e)});if(!t.ok)throw Error(`VYNDI OS evidence push failed: `+t.status+` `+await t.text());return t.json()}};function Wp(e){let t=[[`CAD`,e.cad],[`CLEARANCE`,e.clearance],[`MATERIAL`,e.material],[`FEA`,e.fea],[`LAMINATE`,e.laminate],[`MANUFACTURING`,e.manufacturing],[`QC_NDT`,e.qc],[`VALIDATION`,e.validation],[`TRACEABILITY`,e.traceability]].map(([e,t])=>({id:e,status:Gp(t)})),n=t.filter(e=>e.status!==`PASS`);return{status:n.length?`NO_GO`:`READY_FOR_HUMAN_RELEASE_REVIEW`,gates:t,blocked:n.map(e=>e.id),note:`This engine never grants production release; it only determines whether evidence is complete enough for human review.`}}function Gp(e){if(e===!0)return`PASS`;if(e===!1||e==null)return`BLOCKED`;let t=String(e?.status??e).toUpperCase();return[`PASS`,`VALIDATED`,`COMPLETE`,`ACCEPTED_FOR_DEVELOPMENT`,`READY`].includes(t)?`PASS`:[`FAIL`,`NO_GO`].includes(t)?`FAIL`:`BLOCKED`}var Kp=()=>Array.from({length:3},()=>[0,0,0]),qp=(e,t,n)=>{for(let r=0;r<3;r++)for(let i=0;i<3;i++)e[r][i]+=t[r][i]*n},Jp=e=>e*Math.PI/180;function Yp(e,{strength:t=!1}={}){let n=[`E1`,`E2`,`v12`,`G12`];t&&n.push(`Xt`,`Xc`,`Yt`,`Yc`,`S`);let r=n.filter(t=>!Number.isFinite(Number(e?.[t]))||Number(e[t])<=0);return{ok:r.length===0,missing:r}}function Xp(e){let t=Yp(e);if(!t.ok)throw Error(`Incomplete orthotropic card: `+t.missing.join(`, `));let n=+e.E1,r=+e.E2,i=+e.v12,a=+e.G12,o=1-i*(i*r/n);return[[n/o,i*r/o,0],[i*r/o,r/o,0],[0,0,a]]}function Zp(e,t){let n=Jp(t),r=Math.cos(n),i=Math.sin(n),a=r*r,o=i*i,s=a*a,c=o*o;r*i;let[l,u,d,f]=[e[0][0],e[0][1],e[1][1],e[2][2]],p=u+2*f;return[[l*s+2*p*a*o+d*c,(l+d-4*f)*a*o+u*(s+c),(l-u-2*f)*r*r*r*i-(d-u-2*f)*r*i*i*i],[(l+d-4*f)*a*o+u*(s+c),l*c+2*p*a*o+d*s,(l-u-2*f)*r*i*i*i-(d-u-2*f)*r*r*r*i],[(l-u-2*f)*r*r*r*i-(d-u-2*f)*r*i*i*i,(l-u-2*f)*r*i*i*i-(d-u-2*f)*r*r*r*i,(l+d-2*u-2*f)*a*o+f*(s+c)]]}function Qp(e){if(!Array.isArray(e)||!e.length)throw Error(`Laminate has no plies`);let t=e.reduce((e,t)=>e+Number(t.thickness||0),0);if(!(t>0))throw Error(`Laminate thickness must be positive`);let n=-t/2,r=Kp(),i=Kp(),a=Kp(),o=[];for(let[t,s]of e.entries()){let e=Number(s.thickness);if(!(e>0))throw Error(`Invalid ply thickness at `+t);let c=n,l=n+e,u=Xp(s.material),d=Zp(u,Number(s.angle||0));qp(r,d,l-c),qp(i,d,(l*l-c*c)/2),qp(a,d,(l**3-c**3)/3),o.push({...s,index:t,z0:c,z1:l,Q:u,Qbar:d}),n=l}return{A:r,B:i,D:a,ABD:[...r.map((e,t)=>[...e,...i[t]]),...i.map((e,t)=>[...e,...a[t]])],layers:o,totalThickness:t}}function $p(e,t){let n=t.length,r=e.map((e,n)=>[...e.map(Number),Number(t[n])]);for(let e=0;e<n;e++){let t=e;for(let i=e+1;i<n;i++)Math.abs(r[i][e])>Math.abs(r[t][e])&&(t=i);if(Math.abs(r[t][e])<1e-14)throw Error(`Singular laminate matrix`);[r[e],r[t]]=[r[t],r[e]];let i=r[e][e];for(let t=e;t<=n;t++)r[e][t]/=i;for(let t=0;t<n;t++)if(t!==e){let i=r[t][e];for(let a=e;a<=n;a++)r[t][a]-=i*r[e][a]}}return r.map(e=>e[n])}function em(e,{N:t=[0,0,0],M:n=[0,0,0]}){let r=$p(e.ABD,[...t,...n]);return{midplaneStrain:r.slice(0,3),curvature:r.slice(3,6)}}var tm=(e,t)=>{let n=Jp(t),r=Math.cos(n),i=Math.sin(n),[a,o,s]=e;return[r*r*a+i*i*o+r*i*s,i*i*a+r*r*o-r*i*s,-2*r*i*a+2*r*i*o+(r*r-i*i)*s]},nm=(e,t)=>e.map(e=>e.reduce((e,n,r)=>e+n*t[r],0));function rm(e,t){let n=t.midplaneStrain,r=t.curvature;return e.layers.flatMap(e=>[e.z0,e.z1].map((t,i)=>{let a=tm(n.map((e,n)=>e+t*r[n]),e.angle||0),o=nm(e.Q,a);return{ply:e.index,angle:e.angle,z:t,face:i===0?`bottom`:`top`,strain12:a,stress12:{sigma1:o[0],sigma2:o[1],tau12:o[2]},material:e.material}}))}function im(e){let t=[`Xt`,`Xc`,`Yt`,`Yc`,`S`].filter(t=>!Number.isFinite(+e?.[t])||+e[t]<=0);return{ok:t.length===0,missing:t}}function am(e){let t=im(e);if(!t.ok)return{ok:!1,reason:`MISSING_STRENGTHS`,missing:t.missing};if(!Number.isFinite(+e.F12))return{ok:!1,reason:`F12_REQUIRED`,message:`Production/material-specific Tsai-Wu requires an explicit justified F12 basis.`};let n=+e.Xt,r=+e.Xc,i=+e.Yt,a=+e.Yc,o=+e.S;return{ok:!0,F1:1/n-1/r,F2:1/i-1/a,F11:1/(n*r),F22:1/(i*a),F66:1/(o*o),F12:+e.F12}}function om(e,t){let n=am(t);if(!n.ok)return{...n,status:`BLOCKED`};let r=+e.sigma1,i=+e.sigma2,a=+e.tau12,o=n.F1*r+n.F2*i,s=n.F11*r*r+n.F22*i*i+2*n.F12*r*i+n.F66*a*a,c=o+s,l=null;if(Math.abs(s)<1e-16)o>0&&(l=1/o);else{let e=o*o+4*s;if(e>=0){let t=(-o+Math.sqrt(e))/(2*s);t>0&&(l=t)}}return{ok:!0,status:c>=1?`FAIL`:`PASS`,FI:c,reserveFactor:l,coefficients:n}}function sm(e,t){let n=im(t);if(!n.ok)return{...n,status:`BLOCKED`};let r=+e.sigma1,i=+e.sigma2,a=+e.tau12,o=r>=0?r/+t.Xt:-r/+t.Xc,s=i>=0?i/+t.Yt:-i/+t.Yc,c=Math.abs(a)/+t.S,l=Math.max(o,s,c);return{ok:!0,status:l>=1?`FAIL`:`PASS`,FI:l,components:{fiber:o,matrix:s,shear:c}}}function cm(e,t){let n=im(t);if(!n.ok)return{...n,status:`BLOCKED`};let r=+e.sigma1,i=+e.sigma2,a=+e.tau12,o=+t.Xt,s=+t.Xc,c=+t.Yt,l=+t.Yc,u=+t.S,d={};d.fiber=r>=0?(r/o)**2+(a/u)**2:(r/s)**2,d.matrix=i>=0?(i/c)**2+(a/u)**2:((l/(2*u))**2-1)*(i/l)+(i/(2*u))**2+(a/u)**2;let f=Object.entries(d).sort((e,t)=>t[1]-e[1]),p=f[0][1];return{ok:!0,status:p>=1?`FAIL`:`PASS`,FI:p,governingMode:f[0][0],modes:d}}function lm(e,t){let n=[`RAt`,`RAc`,`p12Plus`,`p12Minus`].filter(e=>!Number.isFinite(+t?.puck?.[e]));return n.length?{ok:!1,status:`BLOCKED`,reason:`PUCK_PARAMETERS_REQUIRED`,missing:n}:{ok:!1,status:`BLOCKED`,reason:`PUCK_ENGINE_NOT_RELEASED`,message:`Interface defined; implementation requires controlled Puck parameter convention and independent verification before use.`}}function um(e,t,n=`tsai-wu`){if(n===`tsai-wu`)return om(e,t);if(n===`hashin`)return cm(e,t);if(n===`max-stress`)return sm(e,t);if(n===`puck`)return lm(e,t);throw Error(`Unknown criterion: `+n)}function dm({plies:e,loads:t,criterion:n=`tsai-wu`}){let r=Qp(e),i=em(r,t),a=rm(r,i).map(e=>({...e,failure:um(e.stress12,e.material,n)})),o=a.filter(e=>e.failure?.ok&&Number.isFinite(e.failure.FI)).sort((e,t)=>t.failure.FI-e.failure.FI)[0]||null;return{abd:r,solution:i,points:a,governing:o,status:o?o.failure.FI>=1?`FAIL`:`PASS`:`BLOCKED`}}var fm=[`commercialPrepreg`,`resinSystem`,`FAW`,`curedPlyThickness`,`density`,`E1`,`E2`,`G12`,`v12`,`Xt`,`Xc`,`Yt`,`Yc`,`S`,`cureCycle`,`Tg`,`supplierCertificate`];function pm(e){return e!=null&&String(e).trim()!==``&&!(typeof e==`number`&&!Number.isFinite(e))}function mm(e={}){let t={commercialPrepreg:e.commercialPrepreg??e.product??e.label,resinSystem:e.resinSystem??e.resin,FAW:e.FAW??e.faw,curedPlyThickness:e.curedPlyThickness??e.thickness,density:e.density??e.densityGcm3,E1:e.E1,E2:e.E2,G12:e.G12,v12:e.v12,Xt:e.Xt,Xc:e.Xc,Yt:e.Yt,Yc:e.Yc,S:e.S??e.S12,cureCycle:e.cureCycle,Tg:e.Tg,supplierCertificate:e.supplierCertificate??e.certificate},n=fm.filter(e=>!pm(t[e]));return{status:n.length?`INCOMPLETE`:`QUALIFIED_FOR_ENGINEERING_REVIEW`,missing:n,values:t,cltReady:[`E1`,`E2`,`G12`,`v12`,`curedPlyThickness`].every(e=>pm(t[e])),failureReady:[`Xt`,`Xc`,`Yt`,`Yc`,`S`].every(e=>pm(t[e])),releaseReady:n.length===0}}function hm(e={}){let t=Object.entries(e).map(([e,t])=>({id:e,...mm(t)})),n=t.filter(e=>e.releaseReady);return{status:n.length?`QUALIFIED_CARD_PRESENT`:`BLOCKED`,rows:t,qualified:n.map(e=>e.id)}}var gm=`https://www.toraytac.com/resources/datasheets`,_m=`www.toraytac.com`;function vm(e){if(e==null||e===``)return null;let t=Number(e);return Number.isFinite(t)?t:null}function ym(e){return e==null?null:String(e).trim()||null}function bm(e,t){let n=ym(e);if(!n)throw Error(t+` is required.`);return n}function xm(e,t,{exact:n}={}){let r=bm(e,t),i;try{i=new URL(r)}catch{throw Error(t+` must be a valid URL.`)}if(i.protocol!==`https:`||i.hostname!==_m||n&&r!==n)throw Error(t+` must use the Toray datasheet authority.`);return r}function Sm(e={}){let t=bm(e.supplier,`Supplier`);if(!/toray/i.test(t))throw Error(`Supplier must identify Toray.`);let n=bm(e.materialSystem,`Material system`),r=xm(e.datasheetUrl,`Toray datasheet authority`,{exact:gm}),i=e.productUrl?xm(e.productUrl,`Toray product URL`):null,a=bm(e.datasheetRef,`Toray datasheet reference`),o=bm(e.evidenceId,`Evidence ID`),s=bm(e.checkedAt,`Evidence verification timestamp`),c={supplier:t,materialSystem:n,fibreBasis:ym(e.fibreBasis),reinforcement:ym(e.reinforcement),resinSystem:ym(e.resinSystem),fawGm2:vm(e.fawGm2),resinContentPct:vm(e.resinContentPct),curedPlyThicknessMm:vm(e.curedPlyThicknessMm),densityGcm3:vm(e.densityGcm3),E1:vm(e.E1),E2:vm(e.E2),v12:vm(e.v12),G12:vm(e.G12),Xt:vm(e.Xt),Xc:vm(e.Xc),Yt:vm(e.Yt),Yc:vm(e.Yc),S:vm(e.S??e.S12),F12:vm(e.F12),cureCycle:ym(e.cureCycle),TgC:vm(e.TgC),supplierCertificate:ym(e.supplierCertificate),provenance:{datasheetUrl:r,productUrl:i,datasheetRef:a,evidenceId:o,checkedAt:s,sourceClass:`manufacturer`,authority:`Toray Advanced Composites`}};return c.status=[c.fibreBasis,c.fawGm2,c.resinContentPct,c.curedPlyThicknessMm].every(e=>e!==null)?`SUPPLIER_EVIDENCE_PARTIAL`:`SUPPLIER_EVIDENCE_INCOMPLETE`,Object.freeze(c)}function Cm(e){if(!e?.provenance?.datasheetUrl)throw Error(`Normalized Toray provenance is required.`);let t={label:[e.supplier,e.materialSystem,e.fibreBasis,e.reinforcement].filter(Boolean).join(` · `),product:e.materialSystem,commercialPrepreg:e.materialSystem,resinSystem:e.resinSystem,resin:e.resinSystem,fibreBasis:e.fibreBasis,reinforcement:e.reinforcement,FAW:e.fawGm2,faw:e.fawGm2,resinContentPct:e.resinContentPct,curedPlyThickness:e.curedPlyThicknessMm,thickness:e.curedPlyThicknessMm,density:e.densityGcm3,densityGcm3:e.densityGcm3,E1:e.E1,E2:e.E2,v12:e.v12,G12:e.G12,Xt:e.Xt,Xc:e.Xc,Yt:e.Yt,Yc:e.Yc,S:e.S,S12:e.S,F12:e.F12,cureCycle:e.cureCycle,Tg:e.TgC,supplierCertificate:e.supplierCertificate,supplier:e.supplier,provenance:e.provenance};return t.cltReady=[`E1`,`E2`,`v12`,`G12`,`thickness`].every(e=>Number.isFinite(Number(t[e]))&&Number(t[e])>0),t.failureReady=[`Xt`,`Xc`,`Yt`,`Yc`,`S`].every(e=>Number.isFinite(Number(t[e]))&&Number(t[e])>0)&&Number.isFinite(Number(t.F12)),t.status=t.failureReady?`SUPPLIER_CARD_READY_FOR_FAILURE_REVIEW`:t.cltReady?`SUPPLIER_CARD_READY_FOR_CLT_FAILURE_INCOMPLETE`:`SUPPLIER_CARD_INCOMPLETE`,t}Object.freeze({datasheets:gm,calculators:`https://www.toraytac.com/resources/Calculators`});function wm(e,t){let n=bm(e,`Material card ID`),r=Sm(t);return{schema:`VYNDI_TORAY_MATERIAL_IMPORT_V1`,source:`Toray Advanced Composites`,generatedFrom:r.provenance,cards:{[n]:Cm(r)}}}var Tm=[`CAD`,`MATERIAL`,`FEA`,`CFD`,`LAMINATE`,`MANUFACTURING`,`QC_NDT`,`VALIDATION`,`TRACEABILITY`,`MASS`,`BOM`,`REVISION`,`VYNDI_OS`];function Em(e=[]){return{schema:`VYNDI_EVIDENCE_REGISTRY_V1`,items:e.map(Dm)}}function Dm(e){if(!e?.id)throw Error(`evidence id required`);if(!Tm.includes(String(e.domain)))throw Error(`unsupported evidence domain `+e.domain);return{id:String(e.id),domain:String(e.domain),type:String(e.type||`DOCUMENT`),ref:String(e.ref||``),hash:e.hash?String(e.hash):null,status:String(e.status||`ATTACHED`),note:String(e.note||``),metadata:e.metadata&&typeof e.metadata==`object`&&!Array.isArray(e.metadata)?JSON.parse(JSON.stringify(e.metadata)):{},createdAt:e.createdAt||new Date().toISOString()}}function Om(e,t){let n=Dm(t);if(e.items.some(e=>e.id===n.id))throw Error(`duplicate evidence id `+n.id);return{...e,items:[...e.items,n]}}function km(e,t){let n=Dm(t),r=(e.items||[]).some(e=>e.id===n.id);return{...e,items:r?(e.items||[]).map(e=>e.id===n.id?n:e):[...e.items||[],n]}}function Am(e,t){return(e?.items||[]).filter(e=>e.domain===t)}function jm(e,t=[]){let n=t.map(t=>{let n=Am(e,t),r=n.filter(e=>[`ACCEPTED`,`PASS`,`VERIFIED`,`ATTACHED`].includes(e.status));return{domain:t,count:n.length,accepted:r.length,status:r.length?`PRESENT`:`OPEN`}});return{status:n.every(e=>e.status===`PRESENT`)?`PASS`:`PARTIAL`,rows:n,open:n.filter(e=>e.status===`OPEN`).map(e=>e.domain)}}var Mm=`VYNDI_ENGINEERING_WORKSPACE_V1`;function Nm(e){return{schema:Mm,createdAt:new Date().toISOString(),state:JSON.parse(JSON.stringify(e))}}function Pm(e){if(e?.schema!==`VYNDI_ENGINEERING_WORKSPACE_V1`)throw Error(`unsupported workspace schema`);if(!e.state||typeof e.state!=`object`)throw Error(`workspace state missing`);return JSON.parse(JSON.stringify(e.state))}var Fm=[[`WS01`,`Parametric component assembly`],[`WS02`,`Automated interference screening`],[`WS03`,`Toe-overlap sweep`],[`WS04`,`Ply Book / laminate editor`],[`WS05`,`CAD ↔ laminate ↔ FEA traceability`],[`WS06`,`Siemens NX / Simcenter bridge`],[`WS07`,`CFD case / result workflow`],[`WS08`,`Manufacturing engineering`],[`WS09`,`QC / NDT execution`],[`WS10`,`Physical validation`],[`WS11`,`Frame mass model`],[`WS12`,`BOM / component mass`],[`WS13`,`Revision graphical diff`],[`WS14`,`VYNDI OS evidence synchronization`],[`WS15`,`Release-readiness orchestration`]];function Im(e,t=`READY`,n=`OPEN`){return e?t:n}function Lm(e={}){let t=[{id:`WS01`,software:`READY`,evidence:Im(e.assemblyReady)},{id:`WS02`,software:`READY`,evidence:e.interferenceStatus===`PASS`?`PASS`:`OPEN`},{id:`WS03`,software:`READY`,evidence:e.toeStatus===`CLEAR`?`PASS`:`OPEN`},{id:`WS04`,software:`READY`,evidence:e.plyRows>0?`PRESENT`:`OPEN`},{id:`WS05`,software:`READY`,evidence:e.traceStatus===`PASS`?`PASS`:`OPEN`},{id:`WS06`,software:`READY`,evidence:e.feaEvidence?`PRESENT`:`OPEN`},{id:`WS07`,software:`READY`,evidence:e.cfdEvidence?`PRESENT`:`OPEN`},{id:`WS08`,software:`READY`,evidence:e.manufacturingStatus===`PASS`?`PASS`:`OPEN`},{id:`WS09`,software:`READY`,evidence:e.qcStatus===`PASS`?`PASS`:`OPEN`},{id:`WS10`,software:`READY`,evidence:e.validationStatus===`PASS`?`PASS`:`OPEN`},{id:`WS11`,software:`READY`,evidence:e.massComplete?`PASS`:`OPEN`},{id:`WS12`,software:`READY`,evidence:e.bomComplete?`PASS`:`OPEN`},{id:`WS13`,software:`READY`,evidence:e.revisionCompared?`PRESENT`:`OPEN`},{id:`WS14`,software:`READY`,evidence:e.vyndiReceipt?`RECEIPT_CONFIRMED`:`OPEN`},{id:`WS15`,software:`READY`,evidence:e.releaseStatus===`READY_FOR_HUMAN_RELEASE_REVIEW`?`PASS`:`OPEN`}].map(e=>({...e,label:Fm.find(t=>t[0]===e.id)?.[1]||e.id})),n=t.every(e=>e.software===`READY`),r=t.every(e=>[`PASS`,`PRESENT`,`RECEIPT_CONFIRMED`].includes(e.evidence));return{status:n?r?`ALL_EVIDENCE_CLOSED`:`SOFTWARE_CLOSED_EVIDENCE_OPEN`:`SOFTWARE_OPEN`,softwareReady:n,evidenceClosed:r,rows:t,openEvidence:t.filter(e=>![`PASS`,`PRESENT`,`RECEIPT_CONFIRMED`].includes(e.evidence)).map(e=>e.id)}}function Rm(e){return String(e??``).trim()}function zm(e,t){if(!Array.isArray(e)||!e.length)throw Error(t+` requires at least one integer index`);let n=e.map(Number);if(n.some(e=>!Number.isInteger(e)||e<0))throw Error(t+` must contain non-negative integer indices`);return[...new Set(n)]}function Bm(e,t){let n=Number(e?.meshIndex);if(!Number.isInteger(n)||n<0)throw Error(`stepTargets[${t}].meshIndex must be a non-negative integer`);let r=Array.isArray(e?.brepFaceIndices)&&e.brepFaceIndices.length,i=Array.isArray(e?.triangleIndices)&&e.triangleIndices.length;if(!r&&!i)throw Error(`stepTargets[${t}] requires brepFaceIndices or triangleIndices`);return{meshIndex:n,brepFaceIndices:r?zm(e.brepFaceIndices,`stepTargets[${t}].brepFaceIndices`):[],triangleIndices:i?zm(e.triangleIndices,`stepTargets[${t}].triangleIndices`):[]}}function Vm(e,t){let n=Rm(e?.elementId),r=Number(e?.meshIndex);if(!n)throw Error(`feaElementTargets[${t}].elementId is required`);if(!Number.isInteger(r)||r<0)throw Error(`feaElementTargets[${t}].meshIndex must be a non-negative integer`);return{elementId:n,meshIndex:r,triangleIndices:zm(e?.triangleIndices,`feaElementTargets[${t}].triangleIndices`)}}function Hm(e,{configurationId:t,geometryFingerprint:n,cadGeometryFingerprint:r}={}){if(e?.schema!==`VYNDI_PATCH_MAPPING_V1`)throw Error(`unsupported mapping schema`);if(Rm(e.configurationId)!==Rm(t))throw Error(`mapping configuration mismatch`);if(Rm(e.geometryFingerprint)!==Rm(n))throw Error(`mapping geometry fingerprint does not match current Workbench`);if(!Rm(e.cadGeometryFingerprint))throw Error(`cadGeometryFingerprint (loaded STEP SHA-256) is required`);if(Rm(r)&&Rm(e.cadGeometryFingerprint)!==Rm(r))throw Error(`mapping STEP SHA-256 does not match the loaded CAD`);if(!Rm(e.meshFingerprint))throw Error(`meshFingerprint is required`);if(!Rm(e.evidenceRef))throw Error(`evidenceRef is required`);if(!Array.isArray(e.mappings)||!e.mappings.length)throw Error(`mappings array is required`);let i=new Set,a=e.mappings.map((e,t)=>{let n=Rm(e?.patchId),r=Rm(e?.cadFaceSet),a=Rm(e?.feaSet);if(!n)throw Error(`mappings[${t}].patchId is required`);if(i.has(n))throw Error(`duplicate patch mapping `+n);if(i.add(n),!r||!a)throw Error(`mappings[${t}] requires cadFaceSet and feaSet`);if(!Array.isArray(e.stepTargets)||!e.stepTargets.length)throw Error(`mappings[${t}].stepTargets is required for real STEP highlighting`);if(!Array.isArray(e.feaElementTargets)||!e.feaElementTargets.length)throw Error(`mappings[${t}].feaElementTargets is required for real FEA element highlighting`);return{patchId:n,cadFaceSet:r,feaSet:a,stepTargets:e.stepTargets.map(Bm),feaElementTargets:e.feaElementTargets.map(Vm),note:Rm(e.note)}});return{schema:`VYNDI_PATCH_MAPPING_V1`,configurationId:Rm(e.configurationId),geometryFingerprint:Rm(e.geometryFingerprint),cadGeometryFingerprint:Rm(e.cadGeometryFingerprint),meshFingerprint:Rm(e.meshFingerprint),evidenceRef:Rm(e.evidenceRef),mappings:a}}var Um=[`plyCutId`,`toolSide`,`layupDatum`,`startStationMm`,`endStationMm`];function Wm(e){let t=Um.filter(t=>e[t]===null||e[t]===void 0||String(e[t]).trim()===``);return String(e.termination)===`STAGGERED`&&(e.staggerPositionMm??t.push(`staggerPositionMm`),e.dropDistanceMm??t.push(`dropDistanceMm`)),String(e.termination)===`FEATHERED`&&(e.featherLengthMm??t.push(`featherLengthMm`),e.dropDistanceMm??t.push(`dropDistanceMm`)),t}function Gm(e,t){let n=new Map((t?.plies||[]).map(e=>[String(e.id),e])),r=[];for(let t of e?.patches||[])for(let e of[`LEFT`,`RIGHT`]){let i=t.stacks?.[e];if(!i?.layers?.length)continue;let a=new Set;for(let o of i.layers){if(a.has(o.sourcePlyId))continue;a.add(o.sourcePlyId);let s=n.get(String(o.sourcePlyId))||{},c={patchId:t.patchId,side:e,orderStatus:i.orderStatus,layupOrder:o.layupOrder,plyId:o.sourcePlyId,plyCutId:s.plyCutId||``,materialId:o.materialId,orientationDeg:o.orientationDeg,thicknessMm:o.thicknessMm,quantity:Number(s.quantity||1),toolSide:s.toolSide||``,layupDatum:s.layupDatum||``,startStationMm:s.startStationMm??null,endStationMm:s.endStationMm??null,clockingDeg:o.clockingDeg,overlapMm:o.overlapMm,termination:o.termination,dropDistanceMm:s.dropDistanceMm??null,staggerPositionMm:s.staggerPositionMm??null,featherLengthMm:s.featherLengthMm??null,debulkAfter:!!s.debulkAfter};c.missing=i.orderStatus===`VERIFIED_OML_TO_IML`?Wm(c):[`verifiedLayupOrder`],c.status=c.missing.length?`INCOMPLETE`:`READY_FOR_WORK_INSTRUCTION_REVIEW`,r.push(c)}}let i=r.filter(e=>e.status===`INCOMPLETE`);return{schema:`VYNDI_LAYUP_INSTRUCTIONS_V1`,configurationId:e?.configurationId||t?.configurationId||`UNSET`,revision:e?.revision||t?.revision||`UNSPECIFIED`,status:r.length&&!i.length?`COMPLETE`:`INCOMPLETE`,rows:r,incompleteCount:i.length}}function Km(e){let t=[`patchId`,`side`,`layupOrder`,`plyId`,`plyCutId`,`materialId`,`orientationDeg`,`thicknessMm`,`quantity`,`toolSide`,`layupDatum`,`startStationMm`,`endStationMm`,`clockingDeg`,`overlapMm`,`termination`,`dropDistanceMm`,`staggerPositionMm`,`featherLengthMm`,`debulkAfter`,`status`,`missing`];return[t.join(`,`),...(e?.rows||[]).map(e=>t.map(t=>JSON.stringify(t===`missing`?(e.missing||[]).join(`|`):e[t]??``)).join(`,`))].join(`
`)}var X=e=>document.getElementById(e),Z=(e,t=0)=>Number(X(e)?.value??t),Q=(e,t=``)=>String(X(e)?.value??t);function qm(e,t,n=`application/json`){let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),0)}function Jm(e){return e==null?`—`:String(e)}function Ym(e){let t=String(e||``).toUpperCase();return t.includes(`PASS`)||t.includes(`CLEAR`)||t.includes(`COMPLETE`)?`suite-ok`:t.includes(`FAIL`)||t.includes(`BLOCK`)||t.includes(`OVERLAP`)?`suite-bad`:`suite-warn`}function Xm({viewer:e,getPreview:t,getInputs:n,getState:r,getRevision:i,getConfigurationId:a,getCadMeta:o=()=>null,onValidatedFeaResult:s=()=>{},onHighlightMapping:c=()=>{}}){let l=null,u=null,f=null,p=Lf({configurationId:a(),revision:i(),plies:[]}),m=tp(),h=Cp({configurationId:a(),revision:i()}),g=kp([]),_=Np({configurationId:a()}),y=mp(),b=null,x=null,S=null,C=null,w=null,T=null,E=null,D=Em([]),O={},k={},A={...d.cards||{}},j=null,ee=`vyndi-engineering-workspace-v1`;function M(){return{configurationId:a(),revision:i(),plyBook:p,trace:m,manufacturing:h,qc:g,validation:_,bom:y,comparisonSnapshot:b,cfdResult:x,feaResult:S,laminateAnalysis:w,vyndiReceipt:T,verifiedMappings:E,evidenceRegistry:D,patchAreas:{...O},materialDensity:{...k},materialCards:A}}function te(t,{persist:n=!0}={}){let r=Pm(t);if(r.configurationId!==a())throw Error(`workspace configuration mismatch`);r.plyBook&&(p=r.plyBook),r.trace&&(m=r.trace),r.manufacturing&&(h=r.manufacturing),r.qc&&(g=r.qc),r.validation&&(_=r.validation),r.bom&&(y=r.bom),b=r.comparisonSnapshot||null,x=r.cfdResult||null,S=r.feaResult||null,w=r.laminateAnalysis||null,T=r.vyndiReceipt||null,E=r.verifiedMappings||null,D=r.evidenceRegistry||Em([]),Object.keys(O).forEach(e=>delete O[e]),Object.assign(O,r.patchAreas||{}),Object.keys(k).forEach(e=>delete k[e]),Object.assign(k,r.materialDensity||{}),A={...d.cards||{},...r.materialCards||{}},b?.preview&&e.updateRevisionGhost(b.preview,{visible:!0}),n&&ne()}function ne(){try{localStorage.setItem(ee,JSON.stringify(Nm(M())))}catch{}}function re(){try{let e=localStorage.getItem(ee);e&&te(JSON.parse(e),{persist:!1})}catch{}}function ie(){let e=hm(A),t=[...new Set((p.plies||[]).map(e=>e.materialId))],n=t.map(e=>({id:e,...mm(A[e]||{})}));return{...e,used:n,usedQualified:t.length>0&&n.every(e=>e.releaseReady)}}function ae(){let e=t(),r=n();return{schema:`VYNDI_GEOMETRY_SNAPSHOT_V1`,configurationId:a(),revision:i(),createdAt:new Date().toISOString(),inputs:JSON.parse(JSON.stringify(r)),preview:JSON.parse(JSON.stringify(e))}}function oe(){let e=t();if(!e)return null;let n=JSON.stringify({nodes:e.nodes,dimensions:e.dimensions}),r=2166136261;for(let e=0;e<n.length;e++)r^=n.charCodeAt(e),r=Math.imul(r,16777619);return`geo-`+(r>>>0).toString(16).padStart(8,`0`)}function se(e=`geometry changed`){E=null,c(null,`CLEAR`);for(let t of m.nodes.filter(e=>[`CAD_PATCH`,`FEA_SET`].includes(e.kind)))m=ip(m,t.id,{verification:`UNVERIFIED`,source:t.source,evidence:e});for(let t of m.links.filter(e=>[`APPLIES_TO`,`MESHED_AS`].includes(e.relation)))m=ap(m,{from:t.from,to:t.to,relation:t.relation,verification:`UNVERIFIED`,evidence:e})}function ce(){let n=t();if(!n)return;let r=j,i=Z(`tyreW`,35);l=bf({preview:n,config:{bb:{shellWidthMm:Z(`suiteBbWidth`,85.5)},seatpost:{diameterMm:Z(`suiteSeatpostDia`,27.2)},wheels:{tyreWidthMm:i,tyreHeightMm:Z(`tyreH`,35),rimInternalMm:Z(`suiteRimInternal`,25),rimDepthMm:Z(`suiteRimDepth`,45)},axles:{front:{widthMm:Z(`suiteFrontAxle`,100)},rear:{widthMm:Z(`suiteRearAxle`,142)}},brakes:{frontRotorMm:Z(`suiteFrontRotor`,160),rearRotorMm:Z(`suiteRearRotor`,140)},cockpit:{stemLengthMm:Z(`suiteStemLength`,90)},routing:{penetrationDiameterMm:Z(`suitePortDia`,6)}}}),u=jf({components:[...l.components,...xf(n)]},{minimumGapMm:Z(`suiteMinGap`,2)}),f=Nf({bb:n.nodes.bb,frontAxle:n.nodes.front,wheelRadius:n.wheelRadius,crankLength:Z(`crank`,170),tyreWidthMm:i,shoeLengthMm:Z(`suiteShoeLength`,275),cleatFromHeelMm:Z(`suiteCleatHeel`,165),shoeWidthMm:Z(`suiteShoeWidth`,100)}),j=oe(),r&&j!==r&&se(`geometry fingerprint changed`),e.updateAssembly(l,{visible:X(`suiteAssemblyVisible`)?.checked!==!1,showServiceEnvelopes:X(`suiteServiceVisible`)?.checked===!0}),e.updateToeOverlap(f,{visible:X(`suiteToeVisible`)?.checked===!0}),F()}function le(){let e=Xf(p,{patchAreas:O,materialDensity:k}),t=e.patches.flatMap(e=>[`LEFT`,`RIGHT`].map(t=>({patchId:e.patchId,side:t,stack:e.stacks?.[t]}))).filter(e=>e.stack?.layers?.length),n=t.length>0&&t.every(e=>e.stack.orderStatus===`VERIFIED_OML_TO_IML`);return{architecture:e,applicable:t,verified:n,status:n?`VERIFIED`:`UNVERIFIED`}}function N(){return Gm(le().architecture,p)}function ue(e){return Array.isArray(e)?e.map(e=>e.map(e=>Number(e).toExponential(4)).join(`  `)).join(`
`):`—`}function de(e){if(!e?.id)throw Error(`analysis evidence id required`);return D=km(D,{id:e.id,domain:`LAMINATE`,type:`ANALYSIS_SCREENING`,ref:e.ref||`Analysis Studio`,hash:e.hash||null,status:e.status||`SCREENING_ONLY`,note:e.note||``,metadata:e.metadata||{}}),F(),e.id}function fe(){let e={},t=new Set([...(p.plies||[]).map(e=>e.materialId),...Object.keys(k)]);for(let n of t){let t=A[n]||{},r=Number(k[n]||t.densityGcm3||t.density||0);e[n]={densityGcm3:Number.isFinite(r)&&r>0?r:null}}let n=cp({patches:Object.fromEntries(Object.entries(O).map(([e,t])=>[e,{areaMm2:t}])),plies:p.plies,materials:e,wastePct:Z(`suiteWastePct`,0)});return{result:n,roll:lp({laminateMassG:n.totalG,insertsG:Z(`suiteInsertMass`,0),paintG:Z(`suitePaintMass`,0),adhesiveG:Z(`suiteAdhesiveMass`,0),hardwareG:Z(`suiteHardwareMass`,0)})}}function pe(e){let t=e.patchId,n=`CAD:`+t,r=`FEA:`+t,i=`PLY:`+e.id,a=new Set(m.nodes.map(e=>e.id));for(let o of[{id:t,kind:`PLY_PATCH`,label:t},{id:n,kind:`CAD_PATCH`,label:n,verification:`UNVERIFIED`,source:`PLACEHOLDER_PATCH_MAPPING`},{id:r,kind:`FEA_SET`,label:r,verification:`UNVERIFIED`,source:`PLACEHOLDER_SOLVER_SET`},{id:i,kind:`EVIDENCE`,label:e.id}])a.has(o.id)||(m=np(m,o),a.add(o.id));let o=(e,t,n)=>m.links.some(r=>r.from===e&&r.to===t&&r.relation===n);o(t,n,`APPLIES_TO`)||(m=rp(m,{from:t,to:n,relation:`APPLIES_TO`,verification:`UNVERIFIED`})),o(n,r,`MESHED_AS`)||(m=rp(m,{from:n,to:r,relation:`MESHED_AS`,verification:`UNVERIFIED`})),o(t,i,`CONTAINS`)||(m=rp(m,{from:t,to:i,relation:`CONTAINS`,verification:`NOT_REQUIRED`}))}function me(){if(!X(`suiteAssemblySummary`))return;let e=u?.governing;X(`suiteAssemblySummary`).innerHTML=`<div class="suite-kpis">
        <span><b>${l?.components?.length||0}</b> components</span>
        <span class="${Ym(u?.status)}"><b>${Jm(u?.status)}</b> interference</span>
        <span class="${Ym(f?.status)}"><b>${Jm(f?.status)}</b> toe screen</span>
      </div>
      <div class="suite-mini">Governing envelope: ${e?e.a+` ↔ `+e.b+` · `+e.gapMm.toFixed(2)+` mm`:`—`}<br>
      Toe minimum: ${f?.governing?f.governing.clearanceMm.toFixed(1)+` mm @ crank `+f.governing.crankDeg+`°, steer `+f.governing.steeringDeg+`°`:`—`}<br>
      Method: shape-aware component screening + 3D steering/crank sweep. Controlled supplier CAD remains release authority.</div>`;let t=document.querySelector(`#clearanceCard .diag-value`),n=document.querySelector(`#clearanceCard .diag-caption`);if(t){let e=u?.status===`FAIL`||f?.status===`OVERLAP`?`BLOCKED`:u?.status===`PASS`&&f?.status===`CLEAR`?`SCREEN PASS`:`CAD / INPUT REQUIRED`;t.textContent=e,t.classList.toggle(`unsolved`,e!==`SCREEN PASS`)}n&&(n.textContent=`Assembly screening: ${u?.status||`UNSOLVED`} · toe: ${f?.status||`UNSOLVED`}. Exact release still requires controlled CAD/configured components.`)}function he(){if(!X(`suitePlyRows`))return;renderPatchRequirements(X(`plyRequirementRows`),{plyBook:p,laminateAnalysis:w});if(!w&&X(`suiteLaminateAnalysis`))X(`suiteLaminateAnalysis`).textContent=`UNSOLVED — run the selected patch-side laminate analysis.`;let e=Vf(p),t=fe(),n=le();if(X(`suiteCltPatch`)){let e=X(`suiteCltPatch`).value;X(`suiteCltPatch`).innerHTML=n.architecture.patches.map(e=>`<option value="${e.patchId}">${e.patchId}</option>`).join(``),n.architecture.patches.some(t=>t.patchId===e)&&(X(`suiteCltPatch`).value=e)}if(X(`suitePlyRows`).innerHTML=p.plies.length?p.plies.map(e=>`
      <div class="suite-row"><span>${e.id}</span><span>${e.patchId}</span><span>${e.materialId}</span><span>#${e.layupOrder??`?`} · ${e.orientationDeg}° × ${e.quantity}</span><button data-remove-ply="${e.id}">×</button></div>`).join(``):`<div class="suite-empty">No production ply schedule is assumed. Add controlled plies explicitly.</div>`,X(`suitePlySummary`).innerHTML=`Rows ${e.totalRows} · ply count ${e.totalPlyCount} · nominal t ${e.totalThicknessMm.toFixed(3)} mm · mass ${t.result.status===`PARTIAL`?`BLOCKED/PARTIAL`:t.roll.totalG.toFixed(1)+` g`} · layup order <b class="${Ym(n.status)}">${n.status}</b>`,X(`suiteLaminateAnalysis`)&&w){let e=w.abd||{},t=w.governing;X(`suiteLaminateAnalysis`).innerHTML=`CLT status <b class="${Ym(w.status)}">${w.status}</b> · ${w.patchId||`—`} ${w.side||``}<br>${t?`Governing ply ${t.ply} ${t.face} · FI ${Number(t.failure.FI).toFixed(3)}`:`Failure index blocked until the selected material cards contain complete controlled strength data and Tsai-Wu F12 where required.`}<details class="abd-matrices"><summary>Full CLT matrices</summary><div class="matrix-block"><b>A (N/mm)</b><pre>${ue(e.A)}</pre></div><div class="matrix-block"><b>B (N)</b><pre>${ue(e.B)}</pre></div><div class="matrix-block"><b>D (N·mm)</b><pre>${ue(e.D)}</pre></div><div class="matrix-block"><b>ABD</b><pre>${ue(e.ABD)}</pre></div></details>`}document.querySelectorAll(`[data-remove-ply]`).forEach(e=>e.onclick=()=>{p=Bf(p,e.dataset.removePly),w=null,F()})}function ge(){if(!X(`suiteMaterialQualification`))return;let e=ie(),t=e.used||[];X(`suiteMaterialQualification`).innerHTML=`Material set <b class="${Ym(e.status)}">${e.status}</b> · qualified cards ${e.qualified.length}<br>`+(t.length?t.map(e=>`${e.id}: <b class="${Ym(e.releaseReady?`PASS`:`BLOCKED`)}">${e.releaseReady?`QUALIFIED`:`INCOMPLETE`}</b> · missing ${e.missing.join(`, `)||`none`}`).join(`<br>`):`No material is referenced by the current Ply Book.`)}function _e(){if(!X(`suiteEvidenceRegistry`))return;let e=jm(D,Tm);X(`suiteEvidenceRegistry`).innerHTML=`Registry ${D.items.length} item(s) · coverage <b class="${Ym(e.status)}">${e.status}</b><br>`+(D.items.slice(-8).map(e=>`${e.domain} · ${e.id} · ${e.status} · ${e.ref||`—`}`).join(`<br>`)||`No governed evidence references attached.`)}function ve(){if(!X(`suiteTraceSummary`))return;let e=op(m,{requireVerifiedMappings:!0}),t=E?.mappings||[];X(`suiteTraceSummary`).innerHTML=`<span class="${Ym(e.status)}">${e.status}</span> · ${e.nodeCount} nodes · ${e.linkCount} links · isolated ${e.isolated.length}<br><span class="suite-mini">Mapping verification: ${e.unverifiedMappings?.length?`${e.unverifiedMappings.length} CAD/FEA mapping item(s) still UNVERIFIED`:`verified mapping evidence present`}</span>`+(t.length?`<div class="mapping-actions">${t.map(e=>`<div class="mapping-row"><span><b>${e.patchId}</b><small>${e.cadFaceSet} ↔ ${e.feaSet}</small></span><button data-highlight-cad="${e.patchId}">CAD highlight</button><button data-highlight-fea="${e.patchId}">FEA highlight</button></div>`).join(``)}</div>`:``),document.querySelectorAll(`[data-highlight-cad]`).forEach(e=>e.onclick=()=>{let n=t.find(t=>t.patchId===e.dataset.highlightCad);n&&c(n,`CAD`)}),document.querySelectorAll(`[data-highlight-fea]`).forEach(e=>e.onclick=()=>{let n=t.find(t=>t.patchId===e.dataset.highlightFea);n&&c(n,`FEA`)})}function ye(){if(!X(`suiteMfgSummary`))return;let e=Tp(h),t=Ap(g),n=Fp(_),r=N();X(`suiteMfgSummary`).innerHTML=`Manufacturing <b class="${Ym(e.status)}">${e.status}</b> · Layup instructions <b class="${Ym(r.status)}">${r.status}</b> · QC/NDT <b class="${Ym(t.status)}">${t.status}</b> · Validation <b class="${Ym(n.status)}">${n.status}</b><br><span class="suite-mini">Layup rows ${r.rows.length} · incomplete ${r.incompleteCount}</span>`,X(`suiteLayupRows`)&&(X(`suiteLayupRows`).innerHTML=r.rows.length?r.rows.map(e=>`<div class="suite-row"><span>${e.patchId} ${e.side}</span><span>#${e.layupOrder} ${e.plyId}</span><span>${e.plyCutId||`CUT ID ?`}</span><span class="${Ym(e.status)}">${e.status}</span><span>${e.missing.join(`, `)||`—`}</span></div>`).join(``):`<div class="suite-empty">No layup instruction rows yet.</div>`)}function be(){if(!X(`suiteBomSummary`))return;let e=fp(y),t=fe();X(`suiteBomSummary`).innerHTML=`Known BOM mass ${e.knownMassG.toFixed(1)} g · unknown items ${e.unknownItems.length} · frame laminate estimate ${t.result.status===`PARTIAL`?`PARTIAL`:t.roll.totalG.toFixed(1)+` g`}`}function xe(){if(!X(`suiteRevisionSummary`))return;if(!b?.preview){X(`suiteRevisionSummary`).textContent=`Export or load a VYNDI geometry snapshot to compare and ghost-overlay revisions.`;return}let e=ae(),t=_p(b.revision,e.revision,b.preview.dimensions||{},e.preview.dimensions||{}),n=vp(b.preview.nodes,e.preview.nodes).filter(e=>e.status===`OK`&&e.magnitudeMm>.01).sort((e,t)=>t.magnitudeMm-e.magnitudeMm);X(`suiteRevisionSummary`).innerHTML=`<b>${t.fromRevision} → ${t.toRevision}</b> · ${t.changes.length} dimension changes · ${n.length} moved datums<br>${n.slice(0,5).map(e=>e.id+`: `+e.magnitudeMm.toFixed(2)+` mm`).join(` · `)||`No moved datum`}`}function Se(){let e=r(),t=Tp(h),n=Ap(g),i=Fp(_),a=op(m,{requireVerifiedMappings:!0}),o=N(),s=ie().usedQualified,c=le().verified,l=(w?.status===`PASS`||e.laminate?.status===`SOLVED`)&&c,d=!!S||e.fea?.status===`SOLVED`;return Wp({cad:v(e.cad),clearance:u?.status===`PASS`&&f?.status===`CLEAR`?`PASS`:u?.status,material:s?`PASS`:`BLOCKED`,fea:d?`PASS`:`BLOCKED`,laminate:l?`PASS`:`BLOCKED`,manufacturing:t.status===`PASS`&&o.status===`COMPLETE`?`PASS`:`BLOCKED`,qc:n.status,validation:i.status,traceability:a.status})}function Ce(){let e=Tp(h),t=Ap(g),n=Fp(_),r=op(m,{requireVerifiedMappings:!0}),i=N(),a=fe(),o=fp(y),s=Se();return Lm({assemblyReady:!!l?.components?.length,interferenceStatus:u?.status,toeStatus:f?.status,plyRows:p.plies?.length||0,traceStatus:r.status,feaEvidence:!!S,cfdEvidence:!!x,manufacturingStatus:e.status===`PASS`&&i.status===`COMPLETE`?`PASS`:`OPEN`,qcStatus:t.status,validationStatus:n.status,massComplete:a.result.status!==`PARTIAL`&&a.roll.totalG>0,bomComplete:o.status===`COMPLETE`,revisionCompared:!!b,vyndiReceipt:!!T?.receiptId,releaseStatus:s.status})}function P(){if(!X(`suiteClosureMatrix`))return;let e=Ce();X(`suiteClosureMatrix`).innerHTML=`<div class="suite-box"><b class="${Ym(e.softwareReady?`PASS`:`BLOCKED`)}">SOFTWARE ${e.softwareReady?`CLOSED`:`OPEN`}</b> · engineering evidence ${e.evidenceClosed?`CLOSED`:`OPEN`}<br>Open evidence: ${e.openEvidence.join(` · `)||`none`}</div>`+e.rows.map(e=>`<div class="suite-row"><span>${e.id}</span><span>${e.label}</span><span class="${Ym(e.software)}">${e.software}</span><span class="${Ym(e.evidence)}">${e.evidence}</span><span></span></div>`).join(``)}function we(){if(!X(`suiteReadiness`))return;let e=Se();X(`suiteReadiness`).innerHTML=`<b class="${Ym(e.status)}">${e.status}</b><br><span class="suite-mini">Blocked: ${e.blocked.join(` · `)||`none`}<br>Human release approval remains mandatory.</span>`}function F(){me(),he(),ge(),_e(),ve(),ye(),be(),xe(),we(),P(),ne()}function Te(){X(`suiteMaterialOptions`)&&(X(`suiteMaterialOptions`).innerHTML=Object.entries(A).map(([e,t])=>`<option value="${e}">${t.label||e}</option>`).join(``)),[`suiteBbWidth`,`suiteSeatpostDia`,`suiteRimInternal`,`suiteRimDepth`,`suiteFrontRotor`,`suiteRearRotor`,`suiteFrontAxle`,`suiteRearAxle`,`suiteStemLength`,`suitePortDia`,`suiteMinGap`,`suiteShoeLength`,`suiteCleatHeel`,`suiteShoeWidth`].forEach(e=>X(e)?.addEventListener(`input`,ce));let t=()=>e.updateAssembly(l,{visible:X(`suiteAssemblyVisible`)?.checked!==!1,showServiceEnvelopes:X(`suiteServiceVisible`)?.checked===!0});X(`suiteAssemblyVisible`)?.addEventListener(`change`,t),X(`suiteServiceVisible`)?.addEventListener(`change`,t),X(`suiteToeVisible`)?.addEventListener(`change`,()=>e.updateToeOverlap(f,{visible:X(`suiteToeVisible`)?.checked===!0})),X(`suiteAddPly`)?.addEventListener(`click`,()=>{try{let e={id:Q(`suitePlyId`),patchId:Q(`suitePatchId`),materialId:Q(`suiteMaterialId`),orientationDeg:Z(`suitePlyOrientation`),thicknessMm:Z(`suitePlyThickness`),quantity:Z(`suitePlyQty`,1),side:Q(`suitePlySide`,`BOTH`),layupOrder:Q(`suitePlyOrder`).trim()===``?null:Z(`suitePlyOrder`),clockingDeg:Z(`suitePlyClocking`),overlapMm:Z(`suitePlyOverlap`),termination:Q(`suitePlyTermination`,`STAGGERED`),surface:Q(`suitePlySurface`,`OML`),plyCutId:Q(`suitePlyCutId`),toolSide:Q(`suiteToolSide`),layupDatum:Q(`suiteLayupDatum`),startStationMm:Q(`suiteStartStation`).trim()===``?null:Z(`suiteStartStation`),endStationMm:Q(`suiteEndStation`).trim()===``?null:Z(`suiteEndStation`),dropDistanceMm:Q(`suiteDropDistance`).trim()===``?null:Z(`suiteDropDistance`),staggerPositionMm:Q(`suiteStaggerPosition`).trim()===``?null:Z(`suiteStaggerPosition`),featherLengthMm:Q(`suiteFeatherLength`).trim()===``?null:Z(`suiteFeatherLength`),debulkAfter:!!X(`suiteDebulkAfter`)?.checked};if(!p.plies.length)p=Lf({configurationId:a(),revision:i(),plies:[]});validateSourcePlyBook({configurationId:a(),revision:i(),allowDistinctRevision:!0,plyBook:{...p,plies:[...p.plies.filter(t=>t.id!==e.id),e]}});p=p.plies.some(t=>t.id===e.id)?zf(p,e.id,e):Rf(p,e),O[e.patchId]=Z(`suitePatchArea`),k[e.materialId]=Z(`suiteMaterialDensity`),m.nodes.some(t=>t.id===`PLY:`+e.id)||pe(e),w=null,F()}catch(e){X(`suitePlySummary`).textContent=`Ply blocked: `+e.message}}),X(`suiteExportPly`)?.addEventListener(`click`,()=>qm(`VYNDI_ply_book.csv`,Hf(p),`text/csv`)),X(`suiteExportPlyJson`)?.addEventListener(`click`,()=>qm(`VYNDI_ply_book.json`,JSON.stringify({plyBook:p,patchAreas:O,materialDensity:k},null,2))),X(`suitePlyFile`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{let e=JSON.parse(await t.text()),n=e.plyBook||e;if(n.schema!==`VYNDI_PLY_BOOK_V1`||!Array.isArray(n.plies))throw Error(`unsupported Ply Book JSON`);validateSourcePlyBook({configurationId:a(),revision:i(),allowDistinctRevision:!0,plyBook:n});p=Lf({configurationId:n.configurationId,revision:n.revision,plies:n.plies}),Object.assign(O,e.patchAreas||{}),Object.assign(k,e.materialDensity||{}),m=tp();for(let e of p.plies)pe(e);w=null,F()}catch(e){X(`suitePlySummary`).textContent=`Ply import blocked: `+e.message}}),X(`suiteMappingTemplate`)?.addEventListener(`click`,()=>{let t=o?.();if(!t?.geometryFingerprint){X(`suiteTraceSummary`).textContent=`Mapping template blocked: load the controlled STEP first.`;return}let n=le().architecture.patches[0]?.patchId||`REPLACE_PATCH_ID`,r={schema:`VYNDI_PATCH_MAPPING_V1`,configurationId:a(),geometryFingerprint:oe(),cadGeometryFingerprint:t.geometryFingerprint,meshFingerprint:`REPLACE_WITH_SOLVER_MESH_FINGERPRINT`,evidenceRef:`REPLACE_WITH_CONTROLLED_MAPPING_EVIDENCE`,stepTopology:e.getReferenceTopology?.()||[],mappings:[{patchId:n,cadFaceSet:`REPLACE_WITH_CAD_FACESET_ID`,feaSet:`REPLACE_WITH_FEA_SET_ID`,stepTargets:[{meshIndex:0,brepFaceIndices:[0],triangleIndices:[]}],feaElementTargets:[{elementId:`REPLACE_ELEMENT_ID`,meshIndex:0,triangleIndices:[0]}],note:`Replace example indices with verified mapping evidence; do not submit placeholders.`}]};qm(`VYNDI_patch_mapping_template.json`,JSON.stringify(r,null,2))}),X(`suiteTraceMappingFile`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{let e=Hm(JSON.parse(await t.text()),{configurationId:a(),geometryFingerprint:oe(),cadGeometryFingerprint:o()?.geometryFingerprint||null});for(let t of e.mappings){let n=t.patchId,r=`CAD:`+n,i=`FEA:`+n;if(!m.nodes.some(e=>e.id===r)||!m.nodes.some(e=>e.id===i))throw Error(`mapping references unknown patch `+n);m=ip(m,r,{verification:`VERIFIED`,source:t.cadFaceSet,evidence:e.evidenceRef}),m=ip(m,i,{verification:`VERIFIED`,source:t.feaSet,evidence:e.evidenceRef+` · mesh `+e.meshFingerprint}),m=ap(m,{from:n,to:r,relation:`APPLIES_TO`,verification:`VERIFIED`,evidence:e.evidenceRef}),m=ap(m,{from:r,to:i,relation:`MESHED_AS`,verification:`VERIFIED`,evidence:e.evidenceRef})}E=e,D=km(D,{id:`TRACE:`+e.evidenceRef,domain:`TRACEABILITY`,type:`PATCH_MAPPING`,ref:e.evidenceRef,status:`VERIFIED`,metadata:{geometryFingerprint:e.geometryFingerprint,cadGeometryFingerprint:e.cadGeometryFingerprint,meshFingerprint:e.meshFingerprint,patches:e.mappings.map(e=>e.patchId)}}),F()}catch(e){E=null,c(null,`CLEAR`),X(`suiteTraceSummary`).textContent=`Trace mapping blocked: `+e.message}finally{e.target.value=``}}),X(`suiteMaterialFile`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{let e=JSON.parse(await t.text()),n=e?.schema===`VYNDI_TORAY_MATERIAL_SOURCE_V1`?wm(e.materialId,e.record||{}):e,r=n.cards||n.materials||n;if(!r||typeof r!=`object`||Array.isArray(r))throw Error(`material JSON must contain a cards object`);A={...A,...r},w=null,F(),X(`suiteMaterialOptions`).innerHTML=Object.entries(A).map(([e,t])=>`<option value="${e}">${t.label||e}</option>`).join(``),X(`suiteLaminateAnalysis`).textContent=`Loaded ${Object.keys(r).length} supplier material card(s). No values were silently substituted.`}catch(e){X(`suiteLaminateAnalysis`).textContent=`Material load blocked: `+e.message}}),[`suiteCltPatch`,`suiteCltSide`,`criterion`,`suiteNx`,`suiteNy`,`suiteNxy`,`suiteMx`,`suiteMy`,`suiteMxy`].forEach(e=>X(e)?.addEventListener([`suiteCltPatch`,`suiteCltSide`,`criterion`].includes(e)?`change`:`input`,()=>{w=null,F()})),X(`suiteAnalyseLaminate`)?.addEventListener(`click`,()=>{try{if(!p.plies.length)throw Error(`add at least one controlled ply`);let e=le().architecture,t=Q(`suiteCltPatch`),n=Q(`suiteCltSide`,`LEFT`),r=e.patches.find(e=>e.patchId===t);if(!r)throw Error(`select a controlled CLT patch`);let i=r.stacks?.[n];if(!i?.layers?.length)throw Error(`no plies apply to ${t} ${n}`);if(i.orderStatus!==`VERIFIED_OML_TO_IML`)throw Error(`${t} ${n} layup order is ${i.orderStatus}: ${i.orderReason}`);let a=i.layers.map(e=>{let t=A[e.materialId];if(!t)throw Error(`material card not found: `+e.materialId);return{thickness:Number(e.thicknessMm),angle:Number(e.orientationDeg),material:t,sourcePlyId:e.sourcePlyId,layupOrder:e.layupOrder}}),o={N:[Z(`suiteNx`),Z(`suiteNy`),Z(`suiteNxy`)],M:[Z(`suiteMx`),Z(`suiteMy`),Z(`suiteMxy`)]};w={...dm({plies:a,loads:o,criterion:Q(`criterion`,`tsai-wu`)}),patchId:t,side:n,orderStatus:i.orderStatus,loads:o},F()}catch(e){w=null,F(),X(`suiteLaminateAnalysis`).textContent=`Laminate solve blocked: `+e.message}}),X(`suiteExportLayupCsv`)?.addEventListener(`click`,()=>{qm(`VYNDI_layup_instructions.csv`,Km(N()),`text/csv`)}),X(`suiteExportLayupJson`)?.addEventListener(`click`,()=>{let e=N();qm(`VYNDI_layup_instructions.json`,JSON.stringify(e,null,2))}),X(`suiteMfgStage`)&&(X(`suiteMfgStage`).innerHTML=xp.map(e=>`<option>${e}</option>`).join(``)),X(`suiteSetMfg`)?.addEventListener(`click`,()=>{try{let e=Q(`suiteMfgEvidence`).trim();h=wp(h,Q(`suiteMfgStage`),{status:Q(`suiteMfgStatus`),evidence:e?[e]:[]}),e&&!D.items.some(e=>e.id===`MFG:`+Q(`suiteMfgStage`))&&(D=Om(D,{id:`MFG:`+Q(`suiteMfgStage`),domain:`MANUFACTURING`,ref:e,status:`ATTACHED`})),F()}catch(e){X(`suiteMfgSummary`).textContent=`Manufacturing update blocked: `+e.message}}),X(`suiteNdtMethod`)&&(X(`suiteNdtMethod`).innerHTML=Ep.map(e=>`<option>${e}</option>`).join(``)),X(`suiteAddInspection`)?.addEventListener(`click`,()=>{try{let e=Q(`suiteInspectionEvidence`).trim(),t=Op({id:Q(`suiteInspectionId`),zone:Q(`suiteInspectionZone`),method:Q(`suiteNdtMethod`),criterion:Q(`suiteInspectionCriterion`),result:Q(`suiteInspectionResult`),evidence:e?[e]:[]});g={...g,items:[...g.items,t]},e&&!D.items.some(e=>e.id===`QC:`+t.id)&&(D=Om(D,{id:`QC:`+t.id,domain:`QC_NDT`,ref:e,status:`ATTACHED`})),F()}catch(e){X(`suiteMfgSummary`).textContent=`Inspection blocked: `+e.message}}),X(`suiteValidationCase`)&&(X(`suiteValidationCase`).innerHTML=jp.map(e=>`<option>${e}</option>`).join(``)),X(`suiteSetValidation`)?.addEventListener(`click`,()=>{try{let e=Q(`suiteValidationEvidence`).trim(),t=Q(`suiteValidationCase`);_=Pp(_,t,{status:Q(`suiteValidationStatus`),evidence:e?[e]:[]}),e&&!D.items.some(e=>e.id===`VAL:`+t)&&(D=Om(D,{id:`VAL:`+t,domain:`VALIDATION`,ref:e,status:`ATTACHED`})),F()}catch(e){X(`suiteMfgSummary`).textContent=`Validation update blocked: `+e.message}}),[`suiteWastePct`,`suiteInsertMass`,`suitePaintMass`,`suiteAdhesiveMass`,`suiteHardwareMass`].forEach(e=>X(e)?.addEventListener(`input`,F)),X(`suiteBomSet`)?.addEventListener(`click`,()=>{y=pp(y,{id:Q(`suiteBomId`),description:Q(`suiteBomId`),qty:Z(`suiteBomQty`,1),massG:Z(`suiteBomMass`),status:`USER_ENTERED`}),F()}),X(`suiteExportSnapshot`)?.addEventListener(`click`,()=>qm(`VYNDI_${i().replaceAll(` `,`_`)}_geometry_snapshot.json`,JSON.stringify(ae(),null,2))),X(`suiteRevisionFile`)?.addEventListener(`change`,async t=>{let n=t.target.files?.[0];if(n)try{if(b=JSON.parse(await n.text()),b.schema!==`VYNDI_GEOMETRY_SNAPSHOT_V1`)throw Error(`unsupported snapshot schema`);e.updateRevisionGhost(b.preview,{visible:!0}),F()}catch(e){X(`suiteRevisionSummary`).textContent=`Revision load blocked: `+e.message}}),X(`suiteClearRevision`)?.addEventListener(`click`,()=>{b=null,e.clearRevisionGhost(),F()}),X(`suiteSimHealth`)?.addEventListener(`click`,async()=>{try{let e=new Ip({baseUrl:Q(`suiteSimUrl`,`http://127.0.0.1:8794`),token:Q(`suiteSimToken`)});X(`suiteSimOut`).textContent=JSON.stringify(await e.health(),null,2)}catch(e){X(`suiteSimOut`).textContent=`Bridge unavailable/gated: `+e.message}}),X(`suiteSimPrepare`)?.addEventListener(`click`,async()=>{try{let e=new Ip({baseUrl:Q(`suiteSimUrl`,`http://127.0.0.1:8794`),token:Q(`suiteSimToken`)}),t=Lp({configurationId:a(),geometryFingerprint:oe(),meshRef:`CONTROLLED_MESH_REQUIRED`,materialRef:`QUALIFIED_MATERIAL_CARD_REQUIRED`,loadCases:[`ISO4210_FRAME_FATIGUE_PEDALLING`,`ISO4210_FRAME_IMPACT`]}),n=await e.prepare(t);C=n.caseId||n.id||null,X(`suiteSimOut`).textContent=JSON.stringify({prepared:n,simCaseId:C},null,2)}catch(e){X(`suiteSimOut`).textContent=`Prepare blocked: `+e.message}}),X(`suiteSimRun`)?.addEventListener(`click`,async()=>{try{if(!C)throw Error(`prepare a case first`);let e=new Ip({baseUrl:Q(`suiteSimUrl`,`http://127.0.0.1:8794`),token:Q(`suiteSimToken`)});X(`suiteSimOut`).textContent=JSON.stringify(await e.run(C),null,2)}catch(e){X(`suiteSimOut`).textContent=`Run blocked: `+e.message}});async function n(e,t){let n=Rp(e,Lp({configurationId:a(),geometryFingerprint:oe(),meshRef:`CONTROLLED_MESH_REQUIRED`,materialRef:`QUALIFIED_MATERIAL_CARD_REQUIRED`,loadCases:[`ISO4210_FRAME_FATIGUE_PEDALLING`,`ISO4210_FRAME_IMPACT`]}));if(!n.ok)throw Error(n.errors.join(`; `));S=n.result,s(n.result,t),X(`suiteSimOut`).textContent=JSON.stringify({status:n.status,label:t,result:n.result},null,2),F()}X(`suiteSimFetch`)?.addEventListener(`click`,async()=>{try{if(!C)throw Error(`prepare a case first`);await n(await new Ip({baseUrl:Q(`suiteSimUrl`,`http://127.0.0.1:8794`),token:Q(`suiteSimToken`)}).result(C),`Simcenter bridge `+C)}catch(e){X(`suiteSimOut`).textContent=`FEA fetch blocked: `+e.message}}),X(`suiteFeaFile`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{await n(JSON.parse(await t.text()),t.name)}catch(e){X(`suiteSimOut`).textContent=`FEA result blocked: `+e.message}}),X(`suiteExportFeaCase`)?.addEventListener(`click`,()=>{let e=Lp({configurationId:a(),geometryFingerprint:oe(),meshRef:`CONTROLLED_MESH_REQUIRED`,materialRef:`QUALIFIED_MATERIAL_CARD_REQUIRED`,loadCases:[`ISO4210_FRAME_FATIGUE_PEDALLING`,`ISO4210_FRAME_IMPACT`]});qm(`VYNDI_simcenter_structural_case.json`,JSON.stringify(e,null,2))}),X(`suiteExportCfdCase`)?.addEventListener(`click`,()=>{let e=yp({configurationId:a(),geometryFingerprint:oe(),referenceAreaM2:null});qm(`VYNDI_cfd_case.json`,JSON.stringify(e,null,2))}),X(`suiteCfdFile`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{let e=JSON.parse(await t.text()),n=bp(e,yp({configurationId:a(),geometryFingerprint:oe(),referenceAreaM2:e.referenceAreaM2??null}));if(!n.ok)throw Error(n.errors.join(`; `));x=e,X(`suiteCfdOut`).textContent=`CFD result accepted for development · `+e.rows.length+` rows`}catch(e){X(`suiteCfdOut`).textContent=`CFD result blocked: `+e.message}}),X(`suiteEvidenceDomain`)&&(X(`suiteEvidenceDomain`).innerHTML=Tm.map(e=>`<option>${e}</option>`).join(``)),X(`suiteAddEvidence`)?.addEventListener(`click`,()=>{try{D=Om(D,{id:Q(`suiteEvidenceId`),domain:Q(`suiteEvidenceDomain`),ref:Q(`suiteEvidenceRef`),status:Q(`suiteEvidenceStatus`),type:`CONTROLLED_REFERENCE`}),F()}catch(e){X(`suiteEvidenceRegistry`).textContent=`Evidence attach blocked: `+e.message}}),X(`suiteExportWorkspace`)?.addEventListener(`click`,()=>qm(`VYNDI_engineering_workspace.json`,JSON.stringify(Nm(M()),null,2))),X(`suiteWorkspaceFile`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{te(JSON.parse(await t.text())),ce()}catch(e){X(`suiteEvidenceOut`).textContent=`Workspace import blocked: `+e.message}}),X(`suiteExportEvidence`)?.addEventListener(`click`,()=>{let e=fe(),t=Hp({configurationId:a(),revision:i(),geometry:ae(),assembly:l,clearance:{interference:u,toe:f},laminate:{plyBook:p,summary:Vf(p),analysis:w,layupInstructions:N()},manufacturing:h,qc:g,validation:_,cfd:x,traceability:{graph:m,verifiedMappings:E},bom:y,mass:e,readiness:Se()});qm(`VYNDI_engineering_evidence.json`,JSON.stringify(t,null,2))}),X(`suitePushEvidence`)?.addEventListener(`click`,async()=>{try{let e=fe(),t=Hp({configurationId:a(),revision:i(),geometry:ae(),assembly:l,clearance:{interference:u,toe:f},laminate:{plyBook:p,summary:Vf(p),analysis:w,layupInstructions:N()},manufacturing:h,qc:g,validation:_,cfd:x,traceability:{graph:m,verifiedMappings:E},bom:y,mass:e,readiness:Se()}),n=await new Up({baseUrl:Q(`suiteVyndiUrl`),token:Q(`suiteVyndiToken`)}).push(t);if(!n?.receiptId||n.fingerprint!==t.fingerprint)throw Error(`VYNDI OS receipt verification failed`);T=n,X(`suiteEvidenceOut`).textContent=JSON.stringify(n,null,2),F()}catch(e){X(`suiteEvidenceOut`).textContent=`Evidence push gated: `+e.message}})}return re(),Te(),ce(),{refreshGeometry:ce,render:F,recordAnalysisEvidence:de,invalidateTraceMappings:se,getState:()=>({assembly:l,interference:u,toe:f,plyBook:p,laminateAnalysis:w,trace:m,verifiedMappings:E,manufacturing:h,qc:g,validation:_,bom:y,cfdResult:x,feaResult:S,evidenceRegistry:D,vyndiReceipt:T,layupInstructions:N(),patchAreas:{...O},materialDensity:{...k},materialCards:{...A},readiness:Se(),closure:Ce(),lastGeometryFingerprint:j})}}function Zm(e,t){let n=e?.source;for(let e of[`configuration`,`size`,`cad_file`,`geometry_fingerprint`,`mesh_fingerprint`,`load_case`,`material_revision`,`solver`,`units`])if(!String(n?.[e]??``).trim())throw Error(`Missing source.${e}`);if(n.configuration!==t.configuration||n.size!==t.size||n.cad_file!==t.cadFile||n.geometry_fingerprint!==t.cadSha256)throw Error(`Ply result does not match the loaded STEP configuration, size, filename and SHA-256`);if(n.units!==`MPa`)throw Error(`Stress and strength units must be MPa`);if(!Array.isArray(e.plies)||!e.plies.length||e.plies.length>2e4)throw Error(`Expected 1–20000 ply samples`);let r=e.plies.map((e,t)=>{for(let n of[`region`,`ply`,`element_id`,`strength_source`])if(!String(e?.[n]??``).trim())throw Error(`Ply sample ${t+1} missing ${n}`);let n=e.stress,r=e.strength;for(let e of[`sigma1`,`sigma2`,`tau12`])if(typeof n?.[e]!=`number`||!Number.isFinite(n[e]))throw Error(`Ply sample ${t+1} invalid ${e}`);for(let e of[`Xt`,`Xc`,`Yt`,`Yc`,`S`])if(typeof r?.[e]!=`number`||!Number.isFinite(r[e])||r[e]<=0)throw Error(`Ply sample ${t+1} invalid ${e}`);if(typeof r.F12!=`number`||!Number.isFinite(r.F12))throw Error(`Ply sample ${t+1} requires approved F12`);let i=1/(r.Xt*r.Xc),a=1/(r.Yt*r.Yc);if(r.F12**2>=i*a)throw Error(`Ply sample ${t+1} F12 violates the convex interaction bound`);let o=om(n,r),s=cm(n,r);if(!o.ok||!s.ok||!Number.isFinite(o.FI)||!Number.isFinite(s.FI))throw Error(`Ply sample ${t+1} cannot be evaluated`);return{region:String(e.region),ply:String(e.ply),elementId:String(e.element_id),stress:n,tsaiWu:o.FI,hashin:s.FI,mode:s.governingMode,direction:s.governingMode===`fiber`?n.sigma1>=0?`fibre tension`:`fibre compression`:n.sigma2>=0?`matrix tension`:`matrix compression`}});return r.sort((e,t)=>Math.max(t.tsaiWu,t.hashin)-Math.max(e.tsaiWu,e.hashin)),{samples:r,worst:r[0],peak:Math.max(r[0].tsaiWu,r[0].hashin),source:n}}function Qm(e){return e?`${e.region} · ply ${e.ply} · ${e.direction}: ${{"fibre tension":`Review 0° fibre continuity and load path; assess local fibre-direction reinforcement.`,"fibre compression":`Check local buckling and fibre waviness; assess laminate stability and support.`,"matrix tension":`Review transverse tension at the junction and ±45°/90° ply transitions.`,"matrix compression":`Review transverse compression, shear, local contact and ply transitions.`}[e.direction]} Rebuild CAD and mesh, rerun every affected load case, then check clearances, mass and manufacturability.`:`Load traceable ply stresses and approved material allowables before proposing a frame adjustment.`}function $m(e,{loadCase:t=`CLT current load vector`,materialRevision:n=`CURRENT_WORKBENCH`}={}){let r=e?.points;if(!Array.isArray(r)||!r.length)throw Error(`CLT laminate analysis has no recoverable ply points`);let i=r.map((t,n)=>{let r=om(t.stress12,t.material),i=cm(t.stress12,t.material);if(!r.ok||!i.ok||!Number.isFinite(r.FI)||!Number.isFinite(i.FI))throw Error(`CLT point `+(n+1)+` lacks controlled strengths/F12 for direct failure screening`);let a=i.governingMode===`fiber`?t.stress12.sigma1>=0?`fibre tension`:`fibre compression`:t.stress12.sigma2>=0?`matrix tension`:`matrix compression`;return{region:e.patchId?`${e.patchId} ${e.side||``}`.trim():`CLT laminate`,ply:String(t.ply),elementId:`CLT-${t.ply}-${t.face}`,stress:t.stress12,tsaiWu:r.FI,hashin:i.FI,mode:i.governingMode,direction:a,face:t.face}}).sort((e,t)=>Math.max(t.tsaiWu,t.hashin)-Math.max(e.tsaiWu,e.hashin));return{sourceType:`CLT`,samples:i,worst:i[0],peak:Math.max(i[0].tsaiWu,i[0].hashin),source:{load_case:t,material_revision:n,solver:`VYNDI_CLT`,units:`MPa`}}}var eh=e=>document.getElementById(e);function th({getSource:e,getSuiteState:t,getCadStatus:n,onRecordEvidence:r=async()=>{}}){let i=null,a=`UNSOLVED · No matching solver ply results loaded.`,o=eh(`analysisStudio`);function s(){if(i)return i;let n=t?.()||{};if(n.feaResult?.plies&&n.feaResult?.source)try{return{...Zm(n.feaResult,e()),sourceType:`FEA`}}catch{}if(n.laminateAnalysis)try{return $m(n.laminateAnalysis,{loadCase:`CLT current load vector`,materialRevision:`CURRENT_WORKBENCH`})}catch{}return null}function c(e=`UNSOLVED · Geometry or CAD changed; import matching solver evidence again.`){i=null,a=e,u()}async function l(t){if(!t)throw Error(`no screening result is available to record`);let n=e?.()||{},r=t.worst||t.samples?.[0]||null,i={schema:`VYNDI_ANALYSIS_SCREENING_EVIDENCE_V1`,sourceType:t.sourceType||`SCREENING`,configuration:n.configuration||null,size:n.size||null,cadFile:n.cadFile||null,cadGeometryFingerprint:n.cadSha256||null,meshFingerprint:t.source?.mesh_fingerprint||null,loadCase:t.source?.load_case||null,materialRevision:t.source?.material_revision||null,criteria:[`Tsai-Wu`,`Hashin 2D`],governing:r?{region:r.region,ply:r.ply,elementId:r.elementId,tsaiWu:r.tsaiWu,hashin:r.hashin,direction:r.direction}:null,peak:t.peak,sampleCount:t.samples?.length||0},a=new TextEncoder().encode(JSON.stringify(i)),o=await crypto.subtle.digest(`SHA-256`,a),s=Array.from(new Uint8Array(o),e=>e.toString(16).padStart(2,`0`)).join(``);return{id:`ANL-`+s.slice(0,12).toUpperCase(),hash:s,ref:(t.sourceType||`SCREENING`)+` · `+(t.source?.load_case||`current load`),status:`SCREENING_ONLY`,note:`Recorded analysis screening; not physical certification or production release evidence.`,metadata:i}}function u(){let e=s(),r=eh(`plyGaugeFill`);!i&&e?.sourceType===`CLT`?a=`CLT SCREENING · Live Workbench laminate stresses are feeding this view directly. No 3D hotspot is implied.`:!i&&e?.sourceType===`FEA`&&(a=`FEA SCREENING · Live accepted ply-local solver evidence is feeding this view.`),eh(`plyScreenStatus`).textContent=a,eh(`plyGaugeValue`).textContent=e?e.peak.toFixed(3):`—`,r.style.width=e?`${Math.max(0,Math.min(100,e.peak/1.2*100))}%`:`0%`,eh(`plyGaugeCaption`).textContent=e?`${e.sourceType||`IMPORTED`} · Tsai–Wu ${Math.max(...e.samples.map(e=>e.tsaiWu)).toFixed(3)} · Hashin ${Math.max(...e.samples.map(e=>e.hashin)).toFixed(3)} · ${e.source.load_case} · ${e.peak>=1?`initiation threshold exceeded`:e.peak>=.8?`above 0.80 review target`:`below 0.80 review target`}. Screening only.`:`Awaiting solver or CLT evidence. 0.80 is a review target, not a design optimum.`;let o=eh(`plyHotspots`);e?o.replaceChildren(...e.samples.slice(0,20).map((e,t)=>{let n=document.createElement(`div`);n.className=`room-hotspot`;let r=e.face?`face `+e.face+` · `:``;return n.textContent=`${t+1}. ${e.region} · ply ${e.ply} · ${r}element ${e.elementId} · σ₁ ${e.stress.sigma1.toFixed(1)} / σ₂ ${e.stress.sigma2.toFixed(1)} / τ₁₂ ${e.stress.tau12.toFixed(1)} MPa · TW ${e.tsaiWu.toFixed(3)} / Hashin ${e.hashin.toFixed(3)} (${e.direction})`,n})):o.textContent=`No region, element or ply established.`,eh(`plyAdjustment`).textContent=Qm(e?.worst)+(e?.sourceType===`CLT`?` CLT has no verified STEP/mesh location; use FEA mapping before geometric hotspot action.`:``);let c=t?.()||{};eh(`roomFeaState`).textContent=`FEA: ${c.feaResult?`solver result present for review`:`no accepted solver result`} · CLT: ${c.laminateAnalysis?.status||`not solved`} · CAD: ${n()}.`,eh(`roomCfdState`).textContent=`CFD: ${c.cfdResult?.rows?.length??0} imported rows; flow solution and test correlation require independent review.`,eh(`roomNdtState`).textContent=`QC/NDT: ${c.qc?.items?.length??0} registered inspections. Verify method capability, criteria and physical evidence.`}return eh(`openAnalysisStudio`).addEventListener(`click`,()=>{o.hidden=!1,u(),eh(`closeAnalysisStudio`).focus()}),eh(`closeAnalysisStudio`).addEventListener(`click`,()=>{o.hidden=!0,eh(`openAnalysisStudio`).focus()}),document.addEventListener(`keydown`,e=>{e.key===`Escape`&&!o.hidden&&eh(`closeAnalysisStudio`).click()}),document.querySelectorAll(`.room-tab`).forEach(e=>e.addEventListener(`click`,()=>{document.querySelectorAll(`.room-tab`).forEach(t=>t.classList.toggle(`active`,t===e)),document.querySelectorAll(`[data-room-panel]`).forEach(t=>t.hidden=t.dataset.roomPanel!==e.dataset.room),u()})),eh(`recordAnalysisEvidence`)?.addEventListener(`click`,async()=>{let e=eh(`analysisEvidenceStatus`);try{let t=await l(s());await r(t),e&&(e.textContent=`RECORDED · ${t.id} · SHA-256 ${t.hash.slice(0,16)}… · SCREENING_ONLY`)}catch(t){e&&(e.textContent=`Record blocked: `+t.message)}}),eh(`plyScreenTemplate`).addEventListener(`click`,()=>{let t=e(),n={source:{configuration:t.configuration,size:t.size,cad_file:t.cadFile||`REPLACE_WITH_LOADED_STEP_FILENAME`,geometry_fingerprint:t.cadSha256||``,mesh_fingerprint:``,load_case:``,material_revision:``,solver:``,units:`MPa`},plies:[{region:``,ply:``,element_id:``,strength_source:``,stress:{sigma1:null,sigma2:null,tau12:null},strength:{Xt:null,Xc:null,Yt:null,Yc:null,S:null,F12:null}}]},r=URL.createObjectURL(new Blob([JSON.stringify(n,null,2)],{type:`application/json`})),i=document.createElement(`a`);i.href=r,i.download=`VAYU_PLY_SCREEN_INPUT_TEMPLATE.json`,i.click(),setTimeout(()=>URL.revokeObjectURL(r),1e3)}),eh(`plyScreenFile`).addEventListener(`change`,async t=>{let r=t.target.files?.[0];if(r)try{if(n()!==`SOLVED`)throw Error(`Matching CAD must be loaded and current`);i={...Zm(JSON.parse(await r.text()),e()),sourceType:`IMPORTED_FEA`},a=`SCREENING · ${r.name} · ${i.samples.length} ply samples; supplier allowables and solver mesh mapping require engineering review.`,u()}catch(e){c(`IMPORT BLOCKED · ${e.message}`)}finally{t.target.value=``}}),u(),{render:u,clear:c}}var nh=e=>document.getElementById(e),rh=e=>Number(e)>0?`+${Number(e)}°`:`${Number(e)}°`,ih=e=>String(e??``).replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e]);function ah(e,t,n=`application/json`){let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),0)}function oh(e){let t=Number(e);return t===0?`angle-0`:t===45?`angle-p45`:t===-45?`angle-m45`:Math.abs(t)===90?`angle-90`:`angle-other`}function sh(e){return e===`VERIFIED_OML_TO_IML`?`suite-ok`:`suite-warn`}function ch({getSuiteState:e,getRevision:t,getConfigurationId:n}){let r=null,i=null;function a(){let r=e?.()||{};return Xf(r.plyBook||{schema:`VYNDI_PLY_BOOK_V1`,configurationId:n?.()||`UNSET`,revision:t?.()||`UNSPECIFIED`,status:`DEVELOPMENT`,plies:[]},{patchAreas:r.patchAreas||{},materialDensity:r.materialDensity||{}})}function o(e){let t=nh(`plyArchitecturePatchList`);if(t){if(!e.patches.length){t.innerHTML=`<div class="ply-arch-empty">No controlled ply rows exist yet. Add or import plies in Integrated Engineering Suite → Ply Book.</div>`;return}t.innerHTML=e.patches.map(e=>{let t=[`LEFT`,`RIGHT`].filter(t=>e.stacks?.[t]?.orderStatus===`VERIFIED_OML_TO_IML`).length;return`<button type="button" class="ply-arch-patch ${e.patchId===r?`active`:``}" data-ply-arch-patch="${ih(e.patchId)}">
        <span><b>${ih(e.patchId)}</b><small>${e.layers.length} recorded plies · ${e.nominalThicknessMm.toFixed(3)} mm</small></span>
        <em>${Object.entries(e.orientationCounts).map(([e,t])=>`${rh(e)}×${t}`).join(` · `)} · order verified ${t}/2 sides</em>
      </button>`}).join(``),t.querySelectorAll(`[data-ply-arch-patch]`).forEach(e=>e.addEventListener(`click`,()=>{r=e.dataset.plyArchPatch,u()}))}}function s(e){return e?.layers?.length?`
      <div class="ply-side-status"><b>${e.side}</b><span class="${sh(e.orderStatus)}">${e.orderStatus}</span></div>
      <div class="ply-order-reason">${ih(e.orderReason)}</div>
      <div class="ply-stack-face horizontal">OML</div>
      <div class="ply-stack-layers">${e.layers.map((e,t)=>`
        <div class="ply-stack-layer ${oh(e.orientationDeg)}" title="${ih(e.layerId)} · order ${e.layupOrder??`?`} · ${rh(e.orientationDeg)} · ${ih(e.materialId)}">
          <span>#${e.layupOrder??`?`}.${e.sequenceWithinPly}</span><b>${rh(e.orientationDeg)}</b><small>${ih(e.sourcePlyId)} · ${e.thicknessMm.toFixed(3)} mm · ${ih(e.surface)}</small>
        </div>`).join(``)}</div>
      <div class="ply-stack-face horizontal">IML</div>`:`<div class="ply-arch-empty">No plies apply to this side.</div>`}function c(e){let t=nh(`plyArchitectureStack`),n=nh(`plyArchitecturePatchMeta`),r=nh(`plyArchitectureRows`);if(t&&n&&r){if(!e){t.innerHTML=`<div class="ply-arch-empty">Select a patch to inspect recorded laminate architecture.</div>`,n.textContent=`No patch selected.`,r.innerHTML=``;return}n.innerHTML=`<b>${ih(e.patchId)}</b> · ${e.layers.length} recorded physical rows · nominal ${e.nominalThicknessMm.toFixed(3)} mm · area ${e.areaMm2==null?`not governed`:e.areaMm2.toFixed(0)+` mm²`}<br>Materials: ${e.materials.map(ih).join(`, `)||`—`} · sides: ${e.sides.map(ih).join(`, `)||`—`} · terminations: ${e.terminations.map(ih).join(`, `)||`—`}`,t.innerHTML=`<div class="ply-side-stack">${s(e.stacks.LEFT)}</div><div class="ply-side-stack">${s(e.stacks.RIGHT)}</div>`,r.innerHTML=`<div class="ply-arch-row ply-arch-head"><span>Order</span><span>Ply</span><span>Material</span><span>Angle</span><span>t</span><span>Side</span><span>Surface</span><span>Termination</span></div>`+e.layers.map(e=>`<div class="ply-arch-row"><span>${e.layupOrder??`?`}</span><span>${ih(e.sourcePlyId)}</span><span>${ih(e.materialId)}</span><span>${rh(e.orientationDeg)}</span><span>${e.thicknessMm.toFixed(3)}</span><span>${ih(e.side)}</span><span>${ih(e.surface)}</span><span>${ih(e.termination)}</span></div>`).join(``)}}function l(e){let t=nh(`plyArchitectureDiff`);if(!t)return;if(!i){t.innerHTML=`<div class="ply-arch-empty">Load a prior controlled Ply Book JSON to compare Rev-to-Rev architecture. Nothing is inferred automatically.</div>`;return}let n=$f(e,i);t.innerHTML=`<div class="ply-arch-diff-head"><b>${ih(n.referenceRevision)} → ${ih(n.currentRevision)}</b><span class="${n.status===`UNCHANGED`?`suite-ok`:`suite-warn`}">${n.status}</span></div>
      <div class="ply-arch-diff-grid">
        <div><b>${n.added.length}</b><span>added</span><small>${n.added.map(e=>ih(e.id)).join(`, `)||`none`}</small></div>
        <div><b>${n.removed.length}</b><span>removed</span><small>${n.removed.map(e=>ih(e.id)).join(`, `)||`none`}</small></div>
        <div><b>${n.changed.length}</b><span>changed</span><small>${n.changed.map(e=>ih(e.id)+` [`+e.fields.map(ih).join(`, `)+`]`).join(` · `)||`none`}</small></div>
      </div>`}function u(){let e=a();(!r||!e.patches.some(e=>e.patchId===r))&&(r=e.patches[0]?.patchId||null),nh(`plyArchitectureIdentity`)&&(nh(`plyArchitectureIdentity`).textContent=`${e.configurationId} · ${e.revision} · ${e.status}`),nh(`plyArchitectureSummary`)&&(nh(`plyArchitectureSummary`).innerHTML=`
      <div><b>${e.patchCount}</b><span>patches</span></div>
      <div><b>${e.totalRowCount}</b><span>controlled rows</span></div>
      <div><b>${e.totalPlyCount}</b><span>recorded physical plies</span></div>
      <div><b>${e.totalNominalThicknessMm.toFixed(3)}</b><span>mm summed nominal t</span></div>`),o(e),c(e.patches.find(e=>e.patchId===r)||null),l(e)}return nh(`openPlyArchitectureStudio`)?.addEventListener(`click`,()=>{nh(`plyArchitectureStudio`).hidden=!1,u(),nh(`closePlyArchitectureStudio`)?.focus()}),nh(`closePlyArchitectureStudio`)?.addEventListener(`click`,()=>{nh(`plyArchitectureStudio`).hidden=!0,nh(`openPlyArchitectureStudio`)?.focus()}),nh(`plyArchitectureRefresh`)?.addEventListener(`click`,u),nh(`plyArchitectureExport`)?.addEventListener(`click`,()=>{let e=a();ah(`VYNDI_${e.revision.replaceAll(` `,`_`)}_ply_architecture.json`,JSON.stringify(e,null,2))}),nh(`plyArchitectureCompareFile`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{let e=qf(JSON.parse(await t.text()));i=Xf(e.plyBook,{patchAreas:e.patchAreas,materialDensity:e.materialDensity}),u()}catch(e){i=null,nh(`plyArchitectureDiff`)&&(nh(`plyArchitectureDiff`).textContent=`Comparison blocked: `+e.message)}finally{e.target.value=``}}),nh(`plyArchitectureClearCompare`)?.addEventListener(`click`,()=>{i=null,u()}),document.addEventListener(`keydown`,e=>{e.key===`Escape`&&!nh(`plyArchitectureStudio`)?.hidden&&nh(`closePlyArchitectureStudio`)?.click()}),u(),{render:u,getArchitecture:a,clearComparison:()=>{i=null,u()}}}var $=e=>document.getElementById(e),lh=b(),uh=`M`,dh=`5.3.9 E-K75`,fh=null,ph=new Map,mh=!1,hh=null,gh=null,_h=null,vh=null,yh=null,bh=`DOWN_TUBE`,xh=qe(l),Sh=`bb`,Ch={},wh=null,Th=null,Eh=null,Dh=null,Oh=null,kh=`/vaea-workbench/cad/VELOXIS_R539_EK75_M_R4_POLISHED_VISUAL_FRAMESET.step`,Ah=new df($(`viewport`),{onSelect:e=>{$(`selection`).textContent=`NAME: ${e.name}\nSOURCE: ${e.kind}\nMESH INDEX: ${e.meshIndex??`n/a`}\nTRIANGLE INDEX: ${e.triangleIndex??`n/a`}\nB-REP FACE INDEX: ${e.brepFaceIndex??`n/a`}\n\nUse these indices only with the exact loaded STEP SHA-256.`,e.kind===`VAEA_FRAME_SURFACE`&&Lg(e.memberGroup||e.name),e.kind===`DATUM_POINT`&&e.datumKey&&(Sh=e.datumKey,$(`datumSelect`).value=Sh,lg(),dg(),zg(`datumStudio`))}});function jh(){return l.sizes[uh]}function Mh(){document.querySelectorAll(`[data-quick-size]`).forEach(e=>e.classList.toggle(`active`,e.dataset.quickSize===uh));let e=Number($(`tyreW`)?.value||35);document.querySelectorAll(`[data-quick-tyre]`).forEach(t=>t.classList.toggle(`active`,Number(t.dataset.quickTyre)===e))}function Nh(e,t,n=.001){return Math.abs(Number(e)-Number(t))<=n}function Ph(e){return e==null?`n/a`:`${e>=0?`+`:``}${e.toFixed(1)}%`}function Fh(e){return Number(e).toExponential(3)}function Ih(e){return e===`KAMM_NACA`?`Kamm-tail / NACA`:e===`ELLIPSE`?`Ellipse`:`Superellipse`}function Lh(e){let t=String(e||``).toLowerCase().replaceAll(`-`,`_`);return t.includes(`sigma1`)||t.includes(`σ1`)?`sigma1`:t.includes(`sigma2`)||t.includes(`σ2`)?`sigma2`:t.includes(`tau12`)||t.includes(`τ12`)||t.includes(`shear`)?`tau12`:t.includes(`tsai`)||t.includes(`failure`)||t.includes(`_fi`)?`failure`:t.includes(`disp`)?`displacement`:t.includes(`stiff`)?`stiffness`:t.includes(`von_mises`)||t.includes(`mises`)?`von_mises`:t||`scalar`}function Rh(e){if(!e||typeof e!=`object`)throw Error(`result JSON must be an object`);if(!e.field)throw Error(`result field is required`);let t=e.source;if(!t||typeof t!=`object`)throw Error(`result source lineage is required`);let n=[`configuration`,`geometry_fingerprint`,`mesh_fingerprint`,`load_case`],r=Lh(e.field);[`sigma1`,`sigma2`,`tau12`,`failure`,`stiffness`,`von_mises`].includes(r)&&n.push(`material_revision`);let i=n.filter(e=>!String(t[e]??``).trim());if(i.length)throw Error(`result lineage missing: `+i.join(`, `));if(t.configuration!==l.configuration_id)throw Error(`configuration mismatch: result ${t.configuration} vs workbench ${l.configuration_id}`);if(lh.cad.status!==`SOLVED`||!Th?.geometryFingerprint)throw Error(`matching CAD must be loaded before a result field`);if(t.size!==uh||t.cad_file!==Th.fileName||t.geometry_fingerprint!==Th.geometryFingerprint)throw Error(`result size, STEP filename or SHA-256 does not match current CAD`);if(!Array.isArray(e.meshes)||!e.meshes.length)throw Error(`result meshes array is required`);return{key:r,source:t}}function zh(e,t,n=``){let r=$(`resultLegend`);if(!r)return;let i=Number(e.min),a=Number(e.max),o=a-i,s=e=>Number.isFinite(i)&&Number.isFinite(a)?i+o*e:null;r.hidden=!1,$(`resultLegendTitle`).textContent=String(t.field||`SCALAR FIELD`).replaceAll(`_`,` `).toUpperCase(),$(`resultLegendLoadCase`).textContent=t.source?.load_case||`Load case —`,$(`resultLegendMax`).textContent=Number.isFinite(a)?a.toPrecision(5):`—`,$(`resultLegendQ3`).textContent=s(.75)?.toPrecision(4)??`—`,$(`resultLegendMid`).textContent=s(.5)?.toPrecision(4)??`—`,$(`resultLegendQ1`).textContent=s(.25)?.toPrecision(4)??`—`,$(`resultLegendMin`).textContent=Number.isFinite(i)?i.toPrecision(5):`—`,$(`resultLegendSource`).textContent=n||`Validated solver result`,$(`viewportModeLabel`)&&($(`viewportModeLabel`).textContent=`FEA / scalar result`)}function Bh(){$(`resultLegend`)&&($(`resultLegend`).hidden=!0),$(`viewportModeLabel`)&&($(`viewportModeLabel`).textContent=`Engineering geometry`)}function Vh(e,t){let n=Lh(e.field);S(lh,`fea`,t),[`sigma1`,`sigma2`,`tau12`,`failure`].includes(n)&&S(lh,`plyStress`,t),n===`failure`&&S(lh,`failure`,t)}function Hh(e,t,{store:n=!0}={}){let r=Rh(e);Ah.resetMaterial();let i=Ah.applyScalarField(e);if(i.applied!==e.meshes.length)throw Error(`one or more scalar fields did not match the STEP mesh vertices`);return Ah.setResultMode(!0),Ah.setView(`SIDE`),fh=e,Vh(e,{file:t||`loaded result`,field:i.field,min:i.min,max:i.max,source:e.source}),n&&ph.set(r.key,{payload:e,fileName:t,result:i}),zh(i,e,t),{result:i,key:r.key}}function Uh(){$(`authorityRevision`).value=dh,$(`size`).innerHTML=Object.keys(l.sizes).map(e=>`<option>${e}</option>`).join(``),$(`profilePreset`).innerHTML=`<option value="">Custom / current</option>`+Object.entries(me).map(([e,t])=>`<option value="${e}">${t.label}</option>`).join(``),$(`datumSelect`).innerHTML=yt.map(e=>`<option value="${e.id}">${e.label}</option>`).join(``),$(`datumSelect`).value=Sh,$(`size`).value=uh,Wh(uh)}function Wh(e){uh=e;let t=jh();$(`size`).value=e,$(`tyreW`).value=35,$(`tyreH`).value=35,$(`wheelbase`).value=t.wheelbase_reference,$(`chainstay`).value=t.cs,$(`seatstay`).value=500,$(`seatTubeLength`).value=t.seat_tube,$(`bbDrop`).value=t.bb_drop,$(`crank`).value=t.crank,$(`offset`).value=t.fork_offset,$(`headAngle`).value=t.ha,$(`junctionX`).value=0,$(`junctionY`).value=0,$(`junctionZ`).value=0,$(`seatstayDrop`).value=0,Ch={},Sh=`bb`,$(`datumSelect`).value=Sh,lg(),xh=qe(l,+$(`station`).value||.35),$(`profilePreset`).value=``,qh(bh),Cg(),Mh(),cg(`size/baseline reset`,{captureMember:!1})}function Gh(){return{tyre:{bsd:622,inflatedHeight:+$(`tyreH`).value,inflatedWidth:+$(`tyreW`).value},wheelbase:+$(`wheelbase`).value,chainstay:+$(`chainstay`).value,seatstay:+$(`seatstay`).value,seatTubeLength:+$(`seatTubeLength`).value,bbDrop:+$(`bbDrop`).value,crankLength:+$(`crank`).value,pedalThickness:0,forkOffset:+$(`offset`).value,headAngleDeg:+$(`headAngle`).value,junctionDeltaX:+$(`junctionX`).value,junctionDeltaY:+$(`junctionY`).value,junctionDeltaZ:+$(`junctionZ`).value,station:+$(`station`).value,seatstayDropMm:+$(`seatstayDrop`).value,datumOverrides:JSON.parse(JSON.stringify(Ch)),profile:{family:$(`profileFamily`).value,chord:+$(`kammChord`).value,thickness:+$(`kammThickness`).value,lambda:+$(`kammLambda`).value,exponent:+$(`superExp`).value,rotationDeg:+$(`profileRotation`).value,wallThicknessMm:+$(`wallThickness`).value,densityGcm3:+$(`profileDensity`).value}}}function Kh(){let e=Gh();return{family:e.profile.family,chord:e.profile.chord,thickness:e.profile.thickness,lambda:e.profile.lambda,exponent:e.profile.exponent,rotationDeg:e.profile.rotationDeg}}function qh(e,{station:t=null}={}){let n=B(e),r=xh[n]||{station:Number(t??$(`station`).value??.35),profile:Ke(n,Number(t??$(`station`).value??.35),l),dirty:!1};xh=Je(xh,n,r),$(`station`).value=Number(t??r.station);let i=r.profile||Ke(n,+$(`station`).value,l);$(`profileFamily`).value=i.family,$(`kammChord`).value=Number(i.chord).toFixed(2),$(`kammThickness`).value=Number(i.thickness).toFixed(2),$(`kammLambda`).value=Number(i.lambda??.75).toFixed(3),$(`superExp`).value=Number(i.exponent??2.5).toFixed(2),$(`profileRotation`).value=Number(i.rotationDeg??0).toFixed(2),$(`profilePreset`).value=``,Cg()}function Jh({dirty:e=!0}={}){let t=B(bh),n=xh[t]||{};return xh=Je(xh,t,{...n,station:+$(`station`).value,profile:Kh(),dirty:e||!!n.dirty}),xh[t]}function Yh(e){let t=B(e);return t===bh?{station:+$(`station`).value,profile:Kh(),dirty:!!xh[t]?.dirty}:xh[t]}function Xh(e,t=Yh(e)){if(!t)return!0;let n=Ke(e,t.station,l);return Ye(t.profile,n)}function Zh(){return Xh(`DOWN_TUBE`)}function Qh(){return{enabled:$(`loftEnabled`).checked,continuity:$(`loftContinuity`).value,ringCount:+$(`loftRings`).value,pointsPerRing:+$(`loftPoints`).value,twistDeg:+$(`loftTwist`).value,useCurrent:$(`loftUseCurrent`).checked,wireframe:$(`loftWireframe`).checked}}function $h(e=Yh(`DOWN_TUBE`)){if(!e)return!1;let t=l.k75.section_morph.find(t=>Math.abs(Number(t[0])-e.station)<1e-8),n=e.profile;return!!t&&n.family===`KAMM_NACA`&&Nh(n.chord,Number(t[1]),.05)&&Nh(n.thickness,Number(t[2]),.05)&&Nh(n.lambda,l.k75.lambda,5e-4)&&Nh(n.rotationDeg,0,5e-4)}function eg(){return Object.entries(xh).some(([e,t])=>t?.dirty&&!Xh(e,t))}function tg(){if(!Qh().useCurrent)return{};let e={};for(let[t,n]of Object.entries(xh)){let r=B(t);if(!Be[r]||n?.member&&B(n.member)!==r||!n?.dirty)continue;let i=he({...n.profile,samples:180});e[r]={station:n.station,profile:i,authorityMatch:r===`DOWN_TUBE`&&$h(n)}}return e}function ng(){return Object.values(Ch).some(e=>Math.abs(Number(e?.x||0))>5e-4||Math.abs(Number(e?.y||0))>5e-4||Math.abs(Number(e?.z||0))>5e-4)}function rg(){let e=Qh();return e.continuity===`C2`&&Nh(e.twistDeg,0,5e-4)&&!eg()&&!ng()&&Nh(+$(`seatstayDrop`).value,0,5e-4)&&Nh(+$(`headAngle`).value,jh().ha,.05)}function ig(){let e=Gh(),t=jh();return Nh(e.wheelbase,t.wheelbase_reference,.05)&&Nh(e.chainstay,t.cs,.05)&&Nh(e.seatTubeLength,t.seat_tube,.05)&&Nh(e.bbDrop,t.bb_drop,.05)&&Nh(e.crankLength,t.crank,.05)&&Nh(e.forkOffset,t.fork_offset,.05)&&Nh(e.headAngleDeg,t.ha,.05)&&Nh(e.junctionDeltaX,0)&&Nh(e.junctionDeltaY,0)&&Nh(e.junctionDeltaZ,0)&&Nh(e.seatstayDropMm,0,.05)&&!ng()&&!eg()&&Zh()&&rg()}function ag(){return tg().DOWN_TUBE||null}function og(e){let t=Qh(),n=ag();return Fe({baseline:l,start:e.nodes.bb,end:e.nodes.junction,continuity:t.continuity,ringCount:t.ringCount,pointsPerRing:t.pointsPerRing,twistDeg:t.twistDeg,override:n})}function sg(){let e=Gh(),t=Ct({size:jh(),inputs:e});yh=t,$(`seatstay`).value=t.dimensions.seatstay.toFixed(1),Ah.updatePreview(t,{dirty:lh.cad.status!==`SOLVED`,tyreHeight:e.tyre.inflatedHeight,tyreWidth:e.tyre.inflatedWidth,showSkeleton:!1});let n=Qh();try{let e=tg();_h=og(t),vh=_t({baseline:l,preview:t,downTubeOverride:e.DOWN_TUBE||null,memberOverrides:e,continuity:n.continuity,downTubeRingCount:n.ringCount,downTubePoints:n.pointsPerRing,downTubeTwistDeg:n.twistDeg}),wh=null,Ah.clearLoft(),Ah.updateFrameSurfaces(vh,{visible:n.enabled,wireframe:n.wireframe,opacity:.91}),Ah.highlightFrameMember(bh,{notify:!1}),Eh?.refreshGeometry()}catch(e){_h=null,vh=null,wh=e,Ah.clearLoft(),Ah.clearFrameSurfaces()}}function cg(e=`geometry edited`,{captureMember:t=!1}={}){t&&Jh({dirty:!0}),x(lh,`geometry`,e),fh=null,ph.clear(),Dh?.clear(),Ah.resetMaterial(),Ah.setResultMode(!1),Bh(),$(`profilePreset`).value=``,$(`resultStatus`).className=`warning`,$(`resultStatus`).textContent=`STALE / UNSOLVED — geometry changed; regenerate/re-solve before loading engineering results.`,sg(),Ng()}function lg(){let e=Ch[Sh]||{x:0,y:0,z:0};$(`datumX`).value=Number(e.x||0),$(`datumY`).value=Number(e.y||0),$(`datumZ`).value=Number(e.z||0)}function ug(){Ch[Sh]={x:+$(`datumX`).value||0,y:+$(`datumY`).value||0,z:+$(`datumZ`).value||0},cg(`datum override: `+Sh)}function dg(){let e=yh?.nodes?.[Sh],t=Ch[Sh]||{x:0,y:0,z:0};e&&($(`datumReadout`).textContent=`DATUM          ${Sh}\nLIVE XYZ       ${e.x.toFixed(2)} / ${e.y.toFixed(2)} / ${e.z.toFixed(2)} mm\nLOCAL OFFSET   ${Number(t.x||0).toFixed(2)} / ${Number(t.y||0).toFixed(2)} / ${Number(t.z||0).toFixed(2)} mm\nSTATUS         ${Math.abs(t.x||0)+Math.abs(t.y||0)+Math.abs(t.z||0)>0?`DEVELOPMENT OVERRIDE`:`BASE DATUM`}`);let n=Number($(`seatstayDrop`).value||0);$(`dssStatus`).textContent=n>0?`DSS+ ACTIVE · ${n.toFixed(1)} mm drop along seat-tube axis · DEVELOPMENT / UNFROZEN`:`UNFROZEN · 0 mm · conventional top attachment`}function fg(){return u.revisions.find(e=>e.id===dh)||u.revisions[1]}function pg(){let e=fg();$(`revisionContext`).innerHTML=`<div class="governance-line"><span>Selected view</span><b>${e.label}</b></div><div class="governance-line"><span>Role</span><b>${String(e.role).replaceAll(`_`,` `)}</b></div><div class="governance-line"><span>State</span><b class="status-${String(e.state).toLowerCase()}">${e.state}</b></div><p>${e.note}</p>`+(e.id===`5.3.9 E-K75`?`<p class="governance-caution">This is the live frame-geometry authority used by the parametric controls.</p>`:`<p class="governance-caution">Context/compare view only. Changing this selector does not silently rewrite the active E-K75 geometry.</p>`)}function mg(){$(`interfaceRegister`).innerHTML=u.interfaces.map(e=>{let t=String(e.state).toLowerCase().replaceAll(`_`,`-`);return`<article class="interface-card">
      <div class="interface-head"><b>${e.id} · ${e.label}</b><span class="${t}">${e.state}</span></div>
      <p>${e.requirement}</p>
      <small>${e.evidence}</small>
    </article>`}).join(``)}function hg(){let e=Object.entries(d.cards||{}),t=e.filter(([,e])=>e.cltReady&&e.failureReady).length,n=e.filter(([,e])=>e.cltReady&&!e.failureReady).length,r=e.map(([e,t])=>{let n=[t.E1==null?`E1`:null,t.E2==null?`E2`:null,t.v12==null?`ν12`:null,t.G12==null?`G12`:null,t.Xt==null?`Xt`:null,t.Xc==null?`Xc`:null,t.Yt==null?`Yt`:null,t.Yc==null?`Yc`:null,t.S==null?`S12`:null,t.thickness==null?`cured ply t`:null].filter(Boolean);return`<article class="material-card">
      <b>${t.label}</b>
      <span>${t.failureReady?`FAILURE READY`:t.cltReady?`STIFFNESS ONLY`:`INCOMPLETE`}</span>
      <small>${n.length?`Missing: `+n.join(`, `):`Required orthotropic fields present`}</small>
    </article>`}).join(``),i=u.materialQualificationRequired.map(e=>`<li>${e}</li>`).join(``),a=Object.entries(d.blocked_families||{}).map(([e,t])=>`<li><b>${e}</b> — ${t}</li>`).join(``);$(`materialQualification`).innerHTML=`<div class="qualification-summary">
       <span>Cards ${e.length}</span><span>Stiffness-only ${n}</span><span>Failure-ready ${t}</span>
     </div>
     <div class="governance-warning">Failure criteria remain blocked where strength/shear/process allowables are incomplete. Published fibre values are not silently promoted to laminate allowables.</div>
     <div class="material-card-grid">${r}</div>
     <details><summary>Required qualification dataset</summary><ul class="gate-list">${i}</ul></details>
     <details><summary>Blocked / incomplete families</summary><ul class="gate-list">${a}</ul></details>`}function gg(){$(`manufacturingValidationState`).innerHTML=`<div class="governance-line"><span>Laminate</span><b>${lh.laminate.status}</b></div><div class="governance-line"><span>Manufacturing</span><b>${lh.manufacturing.status}</b></div><div class="governance-line"><span>Validation</span><b>${lh.validation.status}</b></div><p>Manufacturing cannot become current until the upstream laminate/geometry evidence is current. Validation remains downstream of manufactured prototype, QC/NDT and applicable physical-test evidence.</p>`}function _g(){$(`stateStrip`).innerHTML=Object.entries(lh).map(([e,t])=>{let n=e===`cad`&&t.status===`SOLVED`&&t.evidence?.cadAuthority?.releaseEligible===!1;return`<span class="state ${n?`reference`:t.status.toLowerCase()}">${e.toUpperCase()} · ${n?`DEV REF`:t.status}</span>`}).join(``)}function vg(){let e=Gh(),t=ee(e),n=jh();$(`metrics`).innerHTML=`
    <article><b>Size</b><strong>${uh}</strong><small>Stack ${n.stack} · Reach ${n.reach}</small></article>
    <article><b>Trail</b><strong>${t.trail.toFixed(1)} mm</strong><small>HA ${e.headAngleDeg.toFixed(1)}° · offset ${e.forkOffset} mm</small></article>
    <article><b>Wheelbase</b><strong>${e.wheelbase.toFixed(1)} mm</strong><small>Front centre ${t.frontCentre.toFixed(1)} mm</small></article>
    <article><b>BB height</b><strong>${t.bbHeight.toFixed(1)} mm</strong><small>BB drop ${e.bbDrop} mm</small></article>
    <article><b>Crank ground clr.</b><strong>${t.crankGroundClearance.toFixed(1)} mm</strong><small>Crank ${e.crankLength} mm</small></article>
    <article><b>${He(bh)}</b><strong>${Ih(e.profile.family)}</strong><small>${e.profile.chord.toFixed(1)} × ${e.profile.thickness.toFixed(1)} mm · rot ${e.profile.rotationDeg.toFixed(1)}°</small></article>`}function yg({resetLambda:e=!1,markClean:t=!0}={}){let n=+$(`station`).value,r=Ke(bh,n,l);$(`profileFamily`).value=r.family,$(`kammChord`).value=r.chord.toFixed(2),$(`kammThickness`).value=r.thickness.toFixed(2),(e||r.family===`KAMM_NACA`)&&($(`kammLambda`).value=Number(r.lambda??.75).toFixed(3)),$(`superExp`).value=Number(r.exponent??2.5).toFixed(2),$(`profileRotation`).value=Number(r.rotationDeg??0).toFixed(2),xh=Je(xh,bh,{station:n,profile:Kh(),dirty:!t})}function bg(){let e=Gh();return he({family:e.profile.family,chord:e.profile.chord,thickness:e.profile.thickness,lambda:e.profile.lambda,exponent:e.profile.exponent,rotationDeg:e.profile.rotationDeg,samples:180})}function xg(e){let t=e.filter(Boolean);return{minX:Math.min(...t.map(e=>e.bounds.minX)),maxX:Math.max(...t.map(e=>e.bounds.maxX)),minY:Math.min(...t.map(e=>e.bounds.minY)),maxY:Math.max(...t.map(e=>e.bounds.maxY))}}function Sg(e,t,n,{stroke:r=`#5ad4ff`,dash:i=[],lineWidth:a=2,fill:o=null}={}){let s=e.canvas.width,c=e.canvas.height,l=Math.max(n.maxX-n.minX,1),u=Math.max(n.maxY-n.minY,1),d=Math.min((s-50)/l,(c-50)/u),f=25-n.minX*d,p=c/2+(n.minY+n.maxY)*d/2;return e.save(),e.setLineDash(i),e.lineWidth=a,e.strokeStyle=r,o&&(e.fillStyle=o),e.beginPath(),t.points.forEach((t,n)=>{let r=f+t.x*d,i=p-t.y*d;n===0?e.moveTo(r,i):e.lineTo(r,i)}),e.closePath(),o&&e.fill(),e.stroke(),e.restore(),{scale:d,ox:f,oy:p}}function Cg(){let e=$(`profileFamily`).value;document.querySelectorAll(`.kamm-only`).forEach(t=>t.hidden=e!==`KAMM_NACA`),document.querySelectorAll(`.super-only`).forEach(t=>t.hidden=e!==`SUPERELLIPSE`)}function wg(){if(!hh&&!gh){$(`compareStats`).textContent=`Capture two sections to compare area and stiffness geometry.`;return}if(hh&&!gh){$(`compareStats`).textContent=`A captured · ${Ih(hh.family)} · area ${hh.area.toFixed(1)} mm² · Ix ${Fh(hh.ix)} · Iy ${Fh(hh.iy)}\nCapture B to calculate deltas.`;return}if(!hh&&gh){$(`compareStats`).textContent=`B captured · ${Ih(gh.family)} · area ${gh.area.toFixed(1)} mm² · Ix ${Fh(gh.ix)} · Iy ${Fh(gh.iy)}\nCapture A to calculate deltas.`;return}let e=_e(hh,gh);$(`compareStats`).textContent=`A ${Ih(hh.family)} → B ${Ih(gh.family)}\narea Δ ${e.areaDeltaMm2.toFixed(1)} mm² (${Ph(e.areaDeltaPct)}) · perimeter ${Ph(e.perimeterDeltaPct)}\nIx ${Ph(e.ixDeltaPct)} · Iy ${Ph(e.iyDeltaPct)} · Jp ${Ph(e.polarDeltaPct)}\nenvelope width Δ ${e.widthDeltaMm.toFixed(2)} mm · height Δ ${e.heightDeltaMm.toFixed(2)} mm\nNOTE: section inertias are geometry-only; composite ABD/ply stiffness is evaluated separately.`}function Tg(){$(`junctionXo`).value=(+$(`junctionX`).value).toFixed(1)+` mm`,$(`junctionYo`).value=(+$(`junctionY`).value).toFixed(1)+` mm`,$(`junctionZo`).value=(+$(`junctionZ`).value).toFixed(1)+` mm`;let e=+$(`station`).value;$(`stationO`).value=Math.round(e*100)+`%`,Cg();let t=B(bh),n=He(t);$(`tubeDesigner`).dataset.activeMember=t;let r=$(`memberEditScope`);r&&(r.textContent=t===`DOWN_TUBE`?`EDIT TARGET · DOWN TUBE ONLY — all other member drafts are locked`:`EDIT TARGET · `+n.toUpperCase()+` ONLY — DOWN TUBE IS LOCKED TO ITS OWN K75 DRAFT`);let i=Ke(t,e,l),a=$(`memberAuthorityNote`);a&&(a.textContent=t===`DOWN_TUBE`?`Down tube uses the controlled K75 station family. Edited values remain a development override until CAD is regenerated.`:t===`SEATPOST`?`Seatpost is a separate 27.2 mm component envelope; it is not fused into the monocoque frame.`:n+` uses a member-specific development section. Exact joint closure remains the loaded STEP authority.`);let o=$(`exportStationSweep`);o&&(o.disabled=t!==`DOWN_TUBE`);let s=$(`kammCanvas`).getContext(`2d`);s.clearRect(0,0,s.canvas.width,s.canvas.height);try{let r=bg(),a=null;r.family===`KAMM_NACA`&&(a=he({family:`KAMM_NACA`,chord:r.parentChord,thickness:Gh().profile.thickness,lambda:1,exponent:2,rotationDeg:r.rotationDeg,samples:200}));let o=xg([r,a,hh,gh].filter(Boolean));s.save(),s.strokeStyle=`#243746`,s.lineWidth=1,s.beginPath(),s.moveTo(18,s.canvas.height/2),s.lineTo(s.canvas.width-18,s.canvas.height/2),s.stroke(),s.restore(),a&&Sg(s,a,o,{stroke:`#526578`,dash:[5,5],lineWidth:1.1}),hh&&Sg(s,hh,o,{stroke:`#8aa3b5`,dash:[3,4],lineWidth:1}),gh&&Sg(s,gh,o,{stroke:`#c29a5b`,dash:[3,4],lineWidth:1}),Sg(s,r,o,{stroke:`#5ad4ff`,lineWidth:2.5,fill:`rgba(90,212,255,.08)`});let c=Gh(),u=ge(r,{wallThicknessMm:c.profile.wallThicknessMm,densityGcm3:c.profile.densityGcm3}),d=r.family===`KAMM_NACA`?`parent chord ${r.parentChord.toFixed(3)} mm · λ ${r.lambda.toFixed(3)} · tail ${r.tailThickness.toFixed(2)} mm · tail/t ${(r.tailThicknessRatio*100).toFixed(1)}%`:r.family===`SUPERELLIPSE`?`superellipse n ${r.exponent.toFixed(2)} · rotation ${r.rotationDeg.toFixed(1)}°`:`ellipse · rotation ${r.rotationDeg.toFixed(1)}°`,f=Ye(c.profile,i),p=t===`DOWN_TUBE`?j(l,e).relief:null;$(`kammStats`).textContent=`${n.toUpperCase()} · station ${(e*100).toFixed(0)}% | reference envelope ${i.chord.toFixed(1)} × ${i.thickness.toFixed(1)} mm${p==null?``:` | relief `+p.toFixed(2)+` mm`}\n${Ih(r.family)} · edited envelope ${r.bounds.width.toFixed(2)} × ${r.bounds.height.toFixed(2)} mm\n${d}\narea ${r.area.toFixed(1)} mm² · perimeter ${r.perimeter.toFixed(1)} mm · centroid (${r.centroid.x.toFixed(2)}, ${r.centroid.y.toFixed(2)}) mm\nIx ${Fh(r.ix)} · Iy ${Fh(r.iy)} · Ixy ${Fh(r.ixy)} mm⁴ · principal ${r.principalAngleDeg.toFixed(2)}°\nuniform-wall estimate: ${u.massPerMetreG.toFixed(1)} g/m @ ${u.wallThicknessMm.toFixed(2)} mm, ${u.densityGcm3.toFixed(2)} g/cm³\nmember reference match: ${f?`YES`:`NO — DEVELOPMENT OVERRIDE`}`;let m=vh?.surfaces?.filter(e=>B(e.memberGroup||e.id)===t)||[],h=m.reduce((e,t)=>e+Number(t.surfaceAreaMm2||0),0),g=m.length?`ACTIVE MEMBER   ${n.toUpperCase()}\nSURFACES        ${m.map(e=>e.id).join(` / `)}\nSURFACE AREA    ${h.toFixed(0)} mm²\n\n`:``;$(`tubeEngineering`).textContent=g+`${n.toUpperCase()} PROFILE EDITOR\nPROFILE FAMILY  ${Ih(r.family)}\nENVELOPE        ${r.bounds.width.toFixed(3)} × ${r.bounds.height.toFixed(3)} mm\nAREA            ${r.area.toFixed(3)} mm²\nPERIMETER       ${r.perimeter.toFixed(3)} mm\nIx / Iy         ${Fh(r.ix)} / ${Fh(r.iy)} mm⁴\nI1 / I2         ${Fh(r.i1)} / ${Fh(r.i2)} mm⁴\nJp (geom.)      ${Fh(r.polarCentroid)} mm⁴\nPRINCIPAL AXIS  ${r.principalAngleDeg.toFixed(3)}°\nMASS EST.       ${u.massPerMetreG.toFixed(1)} g/m\nCAD JOINT       ${mh?`STEP REFERENCE LOADED`:`LOAD FRAMESET STEP`}\nLAMINATE ABD    SEPARATE SOLVER GATE`}catch(e){$(`kammStats`).textContent=`PROFILE INVALID — `+e.message,$(`tubeEngineering`).textContent=`PROFILE INVALID — `+e.message}wg()}function Eg(e,t,n=`text/plain`){let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),0)}function Dg(){return{configuration:l.configuration_id,size:uh,member:B(bh),station:+$(`station`).value,status:`DEVELOPMENT_NOT_RELEASED`,authority_match:Xh(bh)}}function Og(){if(wh){$(`loftStats`).textContent=`LOFT INVALID — `+wh.message;return}if(!_h){$(`loftStats`).textContent=`Loft preview not generated.`;return}let e=_h,t=e.indices.length/3;$(`loftStats`).textContent=`path ${e.path.lengthMm.toFixed(1)} mm · ${e.ringCount} rings × ${e.pointsPerRing} points · ${t} triangles\nmorph ${e.continuity} (order ${e.continuityOrder}) · twist ${e.twistDeg.toFixed(1)}° · surface ${e.surfaceAreaMm2.toFixed(0)} mm²\nsection area ${e.sectionEnvelope.minAreaMm2.toFixed(1)} → ${e.sectionEnvelope.maxAreaMm2.toFixed(1)} mm²\ncontrols ${e.controls.length} · authority ${e.authorityMatch?`CONTROLLED STATION SET`:`DEVELOPMENT OVERRIDE`}\nframe surfaces ${vh?.surfaces?.length??0} members · active ${bh}\nCAD G1/G2 certification: NO — development parametric mesh only`}function kg(){let e=Gh();$(`trace`).textContent=`BASELINE: ${l.configuration_id}\nAXES: X fore/aft · Y transverse · Z up\nDT/HT shifted E-K75 junction = datum zero\nCURRENT: HA ${e.headAngleDeg.toFixed(1)}° · ΔX ${e.junctionDeltaX.toFixed(1)} / ΔY ${e.junctionDeltaY.toFixed(1)} / ΔZ ${e.junctionDeltaZ.toFixed(1)} mm\nMEMBER: ${He(bh).toUpperCase()} · ${Ih(e.profile.family)} · ${e.profile.chord.toFixed(2)} × ${e.profile.thickness.toFixed(2)} mm · rot ${e.profile.rotationDeg.toFixed(2)}°\nSECTION: ${Xh(bh)?`MEMBER REFERENCE MATCH`:`DEVELOPMENT OVERRIDE`}\nLOFT: ${_h?_h.continuity+` · `+(_h.authorityMatch?`CONTROLLED DT`:`DEVELOPMENT DT`):`INVALID/UNAVAILABLE`}\nDSS+: ${e.seatstayDropMm>0?e.seatstayDropMm.toFixed(1)+` mm DROP · DEVELOPMENT`:`0 mm · UNFROZEN`}\nDATUM OVERRIDES: ${ng()?`ACTIVE`:`NONE`}\nVISUAL: ${mh?`STEP = primary monocoque; cyan = selected development member`:`development envelope only; load STEP for exact monocoque`}\nRESULT FIELD: ${fh?.field||`UNSOLVED`}`}function Ag(){let e=$(`previewBadge`),t=$(`stepSource`);if(!mh)e.textContent=`DEVELOPMENT ENVELOPE · LOAD STEP`,e.className=`preview-badge`,t&&(t.textContent=`Exact monocoque source: `+kh.split(`/`).at(-1));else if(lh.cad.status===`SOLVED`&&lh.cad.evidence?.cadAuthority?.releaseEligible===!1){let n=lh.cad.evidence?.cadAuthority?.developmentReference;e.textContent=`STEP DEV REF · `+(Th?.size||uh),e.className=`preview-badge reference`,t&&(t.textContent=(Th?.fileName||`STEP`)+` · `+(n?.id||`recognized development reference`)+` · ANALYSIS ONLY / NOT RELEASE AUTHORITY`)}else lh.cad.status===`SOLVED`?(e.textContent=`STEP PRIMARY · `+(Th?.size||uh),e.className=`preview-badge solved`,t&&(t.textContent=(Th?.fileName||`STEP`)+` · frame/fork/seatpost B-rep reference`)):(e.textContent=`STEP REFERENCE · CAD STALE`,e.className=`preview-badge stale`,t&&(t.textContent=(Th?.fileName||`STEP`)+` · reference only; controls or selected size differ`))}function jg(e,{wire:t=!1}={}){let n=e?.tubes||[];if(!n.length)return``;let r=n.flatMap(e=>[e.a,e.b]).filter(Boolean),i=Math.min(...r.map(e=>e.x)),a=Math.max(...r.map(e=>e.x)),o=Math.min(...r.map(e=>e.z)),s=Math.max(...r.map(e=>e.z)),c=Math.max(1,a-i),l=Math.max(1,s-o),u=Math.min(152/c,70/l),d=c*u,f=l*u,p=(180-d)/2-i*u,m=(90-f)/2+s*u,h=e=>({x:p+e.x*u,y:m-e.z*u}),g=t?`#2587ad`:`#35cfff`,_=t?`#1a607c`:`#1c718f`,v=n.map(e=>{let t=h(e.a),n=h(e.b),r=String(e.id).startsWith(`FORK`),i=Math.max(1.8,Math.min(4.6,Number(e.r||8)*.18));return`<line x1="${t.x.toFixed(2)}" y1="${t.y.toFixed(2)}" x2="${n.x.toFixed(2)}" y2="${n.y.toFixed(2)}" stroke="${r?_:g}" stroke-width="${i.toFixed(2)}" stroke-linecap="round"/>`}).join(``),y=e.nodes?.bb?h(e.nodes.bb):null;return`<svg viewBox="0 0 180 90" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g fill="none">${v}${y?`<circle cx="${y.x.toFixed(2)}" cy="${y.y.toFixed(2)}" r="3.1" fill="none" stroke="${g}" stroke-width="1.5"/>`:``}</g></svg>`}function Mg(){let e=Gh(),t=jh(),n=ee(e),r=document.getElementById(`dashboardKeyDimensions`);r&&(r.innerHTML=[[`Reach`,t.reach.toFixed(0)+` mm`],[`Stack`,t.stack.toFixed(0)+` mm`],[`Head Angle`,e.headAngleDeg.toFixed(1)+`°`],[`Seat Angle`,t.sa.toFixed(1)+`°`],[`BB Drop`,e.bbDrop.toFixed(0)+` mm`],[`Front Centre`,n.frontCentre.toFixed(1)+` mm`],[`Wheelbase`,e.wheelbase.toFixed(1)+` mm`],[`Trail`,n.trail.toFixed(1)+` mm`],[`Tyre`,`700 × `+e.tyre.inflatedWidth.toFixed(0)]].map(([e,t])=>`<div><span>${e}</span><b>${t}</b></div>`).join(``));let i=document.getElementById(`dashboardSectionSummary`);if(i)try{let t=bg(),n=ge(t,{wallThicknessMm:e.profile.wallThicknessMm,densityGcm3:e.profile.densityGcm3});i.textContent=`${Ih(t.family)}\nEnvelope  ${t.bounds.width.toFixed(2)} × ${t.bounds.height.toFixed(2)} mm\nArea      ${t.area.toFixed(1)} mm²\nIx        ${Fh(t.ix)} mm⁴\nIy        ${Fh(t.iy)} mm⁴\nMass est. ${n.massPerMetreG.toFixed(1)} g/m`;let r=document.getElementById(`dashboardSectionCanvas`);if(r){let e=r.getContext(`2d`);e.clearRect(0,0,r.width,r.height),Sg(e,t,t.bounds,{stroke:`#7edcff`,lineWidth:2,fill:`rgba(74,178,221,.12)`})}}catch(e){i.textContent=`Section summary unavailable — `+e.message}let a=document.getElementById(`clearanceAnalysis`);a&&(a.textContent=`HEAD ANGLE      ${e.headAngleDeg.toFixed(1)}°\nFORK OFFSET     ${e.forkOffset.toFixed(1)} mm\nTYRE ENVELOPE   ${e.tyre.inflatedWidth.toFixed(1)} mm width\nMINIMUM GATE    ${l.clearance_gate_mm.minimum.toFixed(1)} mm\nPREFERRED       ${l.clearance_gate_mm.preferred[0]}–${l.clearance_gate_mm.preferred[1]} mm\nEXACT SURFACE   ${lh.clearance.status===`SOLVED`?`SOLVED`:`UNSOLVED / STALE`}`);let o=[...document.querySelectorAll(`.result-tile`)],s=fh?Lh(fh.field):null;for(let e of o){let t=e.querySelector(`.mini-frame-glyph`);t&&(t.innerHTML=jg(yh,{wire:t.classList.contains(`wire`)}));let n=e.querySelector(`span`),r=e.querySelector(`small`);if(!n||!r)continue;let i=ph.get(e.dataset.result);e.classList.toggle(`result-loaded`,!!i),e.classList.toggle(`result-active`,!!i&&e.dataset.result===s),i?(n.textContent=`${Number(i.result.min).toPrecision(3)} → ${Number(i.result.max).toPrecision(3)}`,r.textContent=i.payload.source?.load_case||`Validated result loaded`):(n.textContent=`NO DATA`,r.textContent=`Load validated solver result JSON`)}renderPatchRequirements(document.getElementById(`plyRequirementRows`),Eh?.getState?.());Mh()}function Ng(){_g(),vg(),dg(),Tg(),Og(),kg(),pg(),mg(),hg(),gg(),Ag(),Mg(),Eh?.render(),Oh?.render()}function Pg(e){let t=me[e];t&&($(`profileFamily`).value=t.family,$(`kammChord`).value=t.chord,$(`kammThickness`).value=t.thickness,$(`kammLambda`).value=t.lambda,$(`superExp`).value=t.exponent,$(`profileRotation`).value=t.rotationDeg,$(`profilePreset`).value=e,Cg(),Jh({dirty:!0}),cg(`${He(bh)} profile preset ${e}`))}$(`authorityRevision`).addEventListener(`change`,e=>{dh=e.target.value,pg()}),$(`size`).addEventListener(`change`,e=>Wh(e.target.value)),[`tyreW`,`tyreH`,`wheelbase`,`chainstay`,`seatstay`,`seatTubeLength`,`bbDrop`,`crank`,`offset`,`headAngle`,`junctionX`,`junctionY`,`junctionZ`,`seatstayDrop`].forEach(e=>{$(e).addEventListener(`input`,()=>cg(e+` changed`))}),[`profileFamily`,`kammChord`,`kammThickness`,`kammLambda`,`superExp`,`profileRotation`].forEach(e=>{$(e).addEventListener(`input`,()=>cg(He(bh)+` `+e+` changed`,{captureMember:!0}))}),$(`station`).addEventListener(`input`,()=>{let e=+$(`station`).value,t=!!xh[bh]?.dirty;xh=Je(xh,bh,{station:e,profile:Ke(bh,e,l),dirty:!1}),qh(bh,{station:e}),cg(He(bh)+` station changed`,{captureMember:!1}),t&&($(`resultStatus`).textContent=`Selected-member station changed; the prior local section override was cleared.`)}),[`wallThickness`,`profileDensity`].forEach(e=>$(e).addEventListener(`input`,Ng)),[`loftContinuity`,`loftTwist`,`loftUseCurrent`].forEach(e=>$(e).addEventListener(`input`,()=>cg(e+` changed`))),[`loftRings`,`loftPoints`,`loftEnabled`,`loftWireframe`].forEach(e=>$(e).addEventListener(`input`,()=>{sg(),Ng()})),$(`datumSelect`).addEventListener(`change`,e=>{Sh=e.target.value,lg(),dg(),Ah.highlightFrameMember(Sh===`seatstayAttach`?`SEATSTAY_L`:Sh===`headTop`||Sh===`headBottom`?`HEAD_TUBE`:Sh===`seatTop`?`SEAT_TUBE`:Sh===`forkMid`||Sh===`front`?`FORK_BLADE_L`:Sh===`rear`?`CHAINSTAY_L`:Sh===`bb`?`BB_SHELL`:`DOWN_TUBE`)}),[`datumX`,`datumY`,`datumZ`].forEach(e=>$(e).addEventListener(`input`,ug)),$(`datumReset`).addEventListener(`click`,()=>{Ch[Sh]={x:0,y:0,z:0},lg(),cg(`reset datum: `+Sh)}),$(`datumResetAll`).addEventListener(`click`,()=>{Ch={},lg(),cg(`reset all datum overrides`)}),$(`profilePreset`).addEventListener(`change`,e=>Pg(e.target.value)),$(`resetEk75`).addEventListener(`click`,()=>Wh(uh)),$(`kammFromStation`).addEventListener(`click`,()=>{yg({resetLambda:!0,markClean:!0}),Cg(),cg(He(bh)+` loaded its reference station section`)}),$(`kammReset`).addEventListener(`click`,()=>{let e=+$(`station`).value;xh=Je(xh,bh,{station:e,profile:Ke(bh,e,l),dirty:!1}),qh(bh),cg(He(bh)+` reset to member reference`)}),$(`saveProfileA`).addEventListener(`click`,()=>{try{hh=bg(),Ng()}catch(e){alert(e.message)}}),$(`saveProfileB`).addEventListener(`click`,()=>{try{gh=bg(),Ng()}catch(e){alert(e.message)}}),$(`clearCompare`).addEventListener(`click`,()=>{hh=null,gh=null,Ng()}),$(`exportKammDxf`).addEventListener(`click`,()=>{try{let e=bg();Eg(`VELOXIS_${B(bh)}_${uh}_S${Math.round(Gh().station*100)}.dxf`,ye(e),`application/dxf`)}catch(e){alert(`Profile export blocked: `+e.message)}}),$(`exportKammSvg`).addEventListener(`click`,()=>{try{let e=bg();Eg(`VELOXIS_${B(bh)}_${uh}_S${Math.round(Gh().station*100)}.svg`,be(e),`image/svg+xml`)}catch(e){alert(`Profile export blocked: `+e.message)}}),$(`exportKammCsv`).addEventListener(`click`,()=>{try{let e=bg();Eg(`VELOXIS_${B(bh)}_${uh}_S${Math.round(Gh().station*100)}.csv`,ve(e),`text/csv`)}catch(e){alert(`Profile export blocked: `+e.message)}}),$(`exportKammJson`).addEventListener(`click`,()=>{try{let e=bg();Eg(`VELOXIS_${B(bh)}_${uh}_S${Math.round(Gh().station*100)}.json`,xe(e,Dg()),`application/json`)}catch(e){alert(`Profile export blocked: `+e.message)}}),$(`exportStationSweep`).addEventListener(`click`,()=>{try{let e=[...new Set(l.k75.section_morph.map(e=>e[0]))].sort((e,t)=>e-t).map(e=>{let t=j(l,e),n=he({family:`KAMM_NACA`,chord:t.length,thickness:t.thickness,lambda:l.k75.lambda,rotationDeg:0,samples:180});return{station:e,wheel_relief_mm:t.relief,chord_mm:t.length,thickness_mm:t.thickness,parent_chord_mm:n.parentChord,tail_thickness_mm:n.tailThickness,area_mm2:n.area,perimeter_mm:n.perimeter,ix_mm4:n.ix,iy_mm4:n.iy,coordinates_mm:n.points}});Eg(`VELOXIS_R539_EK75_CONTROLLED_STATION_SWEEP.json`,JSON.stringify({schema:`veloxis.k75.station-sweep.v1`,configuration:l.configuration_id,status:`DEVELOPMENT_NOT_RELEASED`,lambda:l.k75.lambda,sections:e},null,2),`application/json`)}catch(e){alert(`Station sweep export blocked: `+e.message)}}),$(`exportLoftObj`).addEventListener(`click`,()=>{try{if(!_h)throw wh||Error(`loft unavailable`);Eg(`VELOXIS_K75_LOFT_${uh}_${_h.continuity}.obj`,Ie(_h),`text/plain`)}catch(e){alert(`Loft OBJ export blocked: `+e.message)}}),$(`exportLoftStl`).addEventListener(`click`,()=>{try{if(!_h)throw wh||Error(`loft unavailable`);Eg(`VELOXIS_K75_LOFT_${uh}_${_h.continuity}.stl`,Le(_h),`model/stl`)}catch(e){alert(`Loft STL export blocked: `+e.message)}}),$(`exportLoftJson`).addEventListener(`click`,()=>{try{if(!_h)throw wh||Error(`loft unavailable`);Eg(`VELOXIS_K75_LOFT_${uh}_${_h.continuity}.json`,Re(_h,{configuration:l.configuration_id,size:uh,selected_station:+$(`station`).value,status:`DEVELOPMENT_NOT_RELEASED`}),`application/json`)}catch(e){alert(`Loft JSON export blocked: `+e.message)}}),document.querySelectorAll(`[data-view]`).forEach(e=>e.addEventListener(`click`,()=>Ah.setView(e.dataset.view)));function Fg(e,t,{bundled:n=!1}={}){mh=!0;let r=Eh?.getState?.().verifiedMappings||null;Th={...t,fileName:e,size:t.size||null,bundled:n},r?.cadGeometryFingerprint&&r.cadGeometryFingerprint!==t.geometryFingerprint&&Eh?.invalidateTraceMappings?.(`loaded STEP SHA-256 changed`),fh=null,ph.clear(),Dh?.clear(`UNSOLVED · CAD source changed; import matching solver data again.`);let i=_({manifest:f,size:uh,fileName:e,componentClasses:t.componentClasses||[],liveBaseline:ig(),geometryFingerprint:t.geometryFingerprint,developmentReferences:p.references||[]});i.canBePrimary?(Ah.setReferenceMode(`PRIMARY`),S(lh,`cad`,{file:e,size:t.size||uh,meshCount:t.meshCount,componentClasses:t.componentClasses,axisConvention:t.axisConvention,alignment:t.alignment,cadAuthority:i,analysisOnly:!1,at:new Date().toISOString()})):i.canBeAnalysisReference?(Ah.setReferenceMode(`PRIMARY`),S(lh,`cad`,{file:e,size:t.size||uh,meshCount:t.meshCount,componentClasses:t.componentClasses,axisConvention:t.axisConvention,alignment:t.alignment,cadAuthority:i,analysisOnly:!0,geometryAudit:i.developmentReference?.geometryAudit||null,at:new Date().toISOString()})):(Ah.setReferenceMode(`GHOST`),lh.cad={...lh.cad,status:`STALE`,evidence:{reason:i.status,file:e,size:t.size||uh,cadAuthority:i}}),sg(),Ah.setView(`SIDE`),Ng()}$(`stepFile`).addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{let e=ee(Gh()).wheelRadius,n=await Ah.loadStep(t,{wheelRadius:e,preview:yh});Fg(t.name,n)}catch(e){alert(`STEP load failed: `+e.message)}});async function Ig(){try{let e=ee(Gh()).wheelRadius,t=await Ah.loadStepUrl(kh,{wheelRadius:e,preview:yh});Fg(t.fileName,t,{bundled:!0})}catch{Ag()}}$(`resultFile`).addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t){if(lh.cad.status!==`SOLVED`){$(`resultStatus`).className=`warning`,$(`resultStatus`).textContent=`BLOCKED — CAD is stale. Regenerate/load matching CAD before applying a result field.`,e.target.value=``;return}try{let e=JSON.parse(await t.text()),{result:n,key:r}=Hh(e,t.name,{store:!0});$(`resultStatus`).className=`ok`,$(`resultStatus`).textContent=`${n.field.toUpperCase()} · ${e.source.load_case} · mapped to ${n.applied} mesh(es); range ${n.min} … ${n.max}`,Rg(`structure`),Ng(),document.querySelector(`.result-tile[data-result="${r}"]`)?.scrollIntoView({behavior:`smooth`,block:`nearest`})}catch(e){$(`resultStatus`).className=`warning`,$(`resultStatus`).textContent=`Result load blocked: `+e.message}}}),$(`resetField`).addEventListener(`click`,()=>{Ah.resetMaterial(),Ah.setResultMode(!1),fh=null,Bh(),sg(),Ah.setView(`SIDE`),$(`resultStatus`).className=`warning`,$(`resultStatus`).textContent=ph.size?`Result display reset. ${ph.size} validated field(s) remain available in the analysis cards.`:`UNSOLVED — load solver/ply result data.`,Ng()}),$(`bridgeHealth`).addEventListener(`click`,async()=>{try{let e=new pf;$(`bridgeOut`).textContent=JSON.stringify(await e.health(),null,2)}catch(e){$(`bridgeOut`).textContent=e.message}}),$(`bridgeRun`).addEventListener(`click`,async()=>{let e=new pf({token:$(`bridgeToken`).value.trim()}),t=Gh();if(uh!==`M`||!ig()){$(`bridgeOut`).textContent=`BLOCKED — the installed Fusion v0.6.1 candidate/audit contract is documented for the controlled E-K75 Size-M geometry only. Other sizes, datum moves, tube-section edits and changed frame dimensions need an upgraded native CAD command. The preview remains a development model.`;return}let n={configuration:`R539-EK75`,size:uh,parameters:{tyre_width_mm:t.tyre.inflatedWidth,tyre_height_mm:t.tyre.inflatedHeight,wheelbase_mm:t.wheelbase,chainstay_mm:t.chainstay,seatstay_mm:t.seatstay,bb_drop_mm:t.bbDrop,crank_length_mm:t.crankLength,fork_offset_mm:t.forkOffset,dt_ht_delta_x_mm:t.junctionDeltaX,dt_ht_delta_y_mm:t.junctionDeltaY,dt_ht_delta_z_mm:t.junctionDeltaZ,k75_station:t.station}};try{$(`bridgeOut`).textContent=`Setting DEVELOP mode…`,await e.setDevelopMode(),$(`bridgeOut`).textContent=`Sending current E-K75 variant to local CAD bridge…`;let t=await e.runEk75Candidate(n);lh.cad={...lh.cad,status:`STALE`,evidence:{reason:`Fusion regenerated CAD; a matching audited STEP must be loaded`,bridge:`run_r539_ek75_candidate`,payload:n,response:t,at:new Date().toISOString()}},sg(),Ng(),$(`bridgeOut`).textContent=`Checking regenerated CAD against the local development audit…`;let r=await e.auditEk75(),i=r?.result||{};if(i.pass!==!0||i.development_execution_pass!==!0)throw Error(`CAD audit did not pass. Review the Fusion add-in audit and do not use this geometry as solved CAD.`);$(`bridgeOut`).textContent=JSON.stringify({generation:t,audit:r},null,2)+`

Development audit passed. Export and load the matching STEP before CAD can return to SOLVED.`}catch(e){$(`bridgeOut`).textContent=`Bridge command failed: `+e.message+`

The cyan preview remains valid only as a visual design preview; exact B-rep regeneration did not complete.`}});function Lg(e){let t=B(e);if(Be[bh])try{Jh({dirty:!!xh[bh]?.dirty})}catch{}bh=Be[t]?t:`DOWN_TUBE`,qh(bh),document.querySelectorAll(`.result-tile`).forEach(e=>e.addEventListener(`click`,()=>{let t=ph.get(e.dataset.result);if(t)try{let{result:e}=Hh(t.payload,t.fileName,{store:!1});$(`resultStatus`).className=`ok`,$(`resultStatus`).textContent=`${e.field.toUpperCase()} · ${t.payload.source.load_case} · active stress/result map`,Ng()}catch(e){$(`resultStatus`).className=`warning`,$(`resultStatus`).textContent=`Stored result blocked: `+e.message}})),document.querySelectorAll(`.member-tab`).forEach(e=>{e.classList.toggle(`active`,B(e.dataset.member)===bh)}),Ah.highlightFrameMember(bh,{notify:!1})}function Rg(e){document.querySelectorAll(`.analysis-tab`).forEach(t=>{t.classList.toggle(`active`,t.dataset.panel===e)}),document.querySelectorAll(`[data-analysis-view]`).forEach(t=>{let n=(t.dataset.analysisView||``).split(/\s+/).filter(Boolean);t.classList.toggle(`analysis-view-hidden`,!n.includes(e))})}function zg(e){let t=document.getElementById(e);t&&(t.scrollIntoView({behavior:`smooth`,block:`nearest`}),t.classList.remove(`panel-focus`),requestAnimationFrame(()=>t.classList.add(`panel-focus`)),setTimeout(()=>t.classList.remove(`panel-focus`),900))}function Bg(e,t){let n=document.getElementById(`dashboardStageName`);n&&(n.textContent=t),{design:()=>{Rg(`structure`),zg(`tubeDesigner`)},geometry:()=>{Rg(`structure`),zg(`geometryPanel`)},clearance:()=>{Rg(`clearance`),zg(`clearanceCard`)},structure:()=>{Rg(`structure`),zg(`structurePanel`)},laminate:()=>{Rg(`laminate`),zg(`compositesControlDeck`)},manufacturing:()=>{Rg(`structure`),zg(`manufacturingEvidencePanel`)},validation:()=>{Rg(`validation`),zg(`validationPanel`)}}[e]?.()}function Vg(){document.querySelectorAll(`.stage-tab`).forEach(e=>{e.addEventListener(`click`,()=>{document.querySelectorAll(`.stage-tab`).forEach(e=>e.classList.remove(`active`)),e.classList.add(`active`);let t=e.textContent.replace(/^\s*\d+\.\s*/,``).trim();Bg(e.dataset.stage,t)})}),document.querySelectorAll(`.analysis-tab`).forEach(e=>{e.addEventListener(`click`,()=>Rg(e.dataset.panel))});let e=(e,t=e)=>{Rg(`laminate`);let n=$(e);n&&(n.open=!0),zg(t)};$(`compositesPlyBookBtn`)?.addEventListener(`click`,()=>e(`compositesPlyDetails`,`suitePlyRows`)),$(`compositesMaterialsBtn`)?.addEventListener(`click`,()=>e(`compositesPlyDetails`,`suiteMaterialQualification`)),$(`compositesCltBtn`)?.addEventListener(`click`,()=>e(`compositesPlyDetails`,`suiteLaminateAnalysis`)),$(`compositesTraceBtn`)?.addEventListener(`click`,()=>e(`compositesPlyDetails`,`suiteTraceSummary`)),$(`compositesLayupBtn`)?.addEventListener(`click`,()=>e(`compositesManufacturingDetails`,`suiteLayupRows`)),document.querySelectorAll(`[data-quick-size]`).forEach(e=>e.addEventListener(`click`,()=>Wh(e.dataset.quickSize))),document.querySelectorAll(`[data-quick-tyre]`).forEach(e=>e.addEventListener(`click`,()=>{let t=Number(e.dataset.quickTyre);$(`tyreW`).value=t,$(`tyreH`).value=t,cg(`tyre quick select `+t),Mh()})),$(`dashboardRunFea`)?.addEventListener(`click`,()=>{let e=$(`dashboardLoadCase`)?.value||`Selected load case`;Rg(`structure`),zg(`engineeringSuitePanel`);let t=$(`suiteSimOut`);t&&(t.textContent=`${e} selected. Prepare/run through the governed Simcenter bridge; no synthetic solver result will be generated.`)}),document.querySelectorAll(`.member-tab`).forEach(e=>{e.addEventListener(`click`,()=>{Lg(e.dataset.member),Ng()})}),document.querySelectorAll(`[data-menu]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.menu;t===`file`?$(`stepFile`).click():t===`view`?Ah.setView(`ISO`):t===`tools`?zg(`tubeDesigner`):t===`settings`?zg(`geometryPanel`):t===`help`&&($(`selection`).textContent=`WORKBENCH HELP
1. Geometry controls regenerate the live VAEA surface model.
2. Load STEP overlays exact CAD reference geometry.
3. Load result JSON only after matching CAD is solved.
4. Stage and analysis tabs switch/focus real engineering panels.`,zg(`selectionPanel`))})}),$(`criterion`).addEventListener(`change`,()=>{let e=$(`criterion`).selectedOptions[0]?.textContent||$(`criterion`).value;$(`resultStatus`).className=`warning`,$(`resultStatus`).textContent=fh?`Criterion changed to ${e}. Load a validated matching failure-result field to evaluate this criterion.`:`${e} selected — UNSOLVED until validated ply/solver result data is loaded.`,Ng()}),Rg(`structure`)}Eh=Xm({viewer:Ah,getPreview:()=>yh,getInputs:Gh,getState:()=>lh,getRevision:()=>dh,getConfigurationId:()=>l.configuration_id,getCadMeta:()=>Th,onHighlightMapping:(e,t)=>{if(!e||t===`CLEAR`){Ah.clearMappingHighlight();return}if(lh.cad.status!==`SOLVED`){$(`selection`).textContent=`MAPPING HIGHLIGHT BLOCKED
Matching controlled STEP is not current.`;return}Ah.setResultMode(!1),Ah.setReferenceMode(`PRIMARY`);let n=t===`FEA`?Ah.highlightFeaElementTargets(e.feaElementTargets,{label:`${e.patchId} · ${e.feaSet}`}):Ah.highlightStepTargets(e.stepTargets,{label:`${e.patchId} · ${e.cadFaceSet}`});$(`selection`).textContent=`${t} MAPPING · ${e.patchId}\n${t===`FEA`?e.feaSet:e.cadFaceSet}\nOVERLAYS: ${n.applied}\n\nOnly verified mapping targets are shown.`,Ah.setView(`SIDE`)},onValidatedFeaResult:(e,t)=>{if(S(lh,`fea`,{source:t||`validated FEA result`,at:new Date().toISOString()}),e?.field&&e?.source&&Array.isArray(e?.meshes))try{Hh(e,t||`validated FEA result`,{store:!0})}catch{}Ng()}}),Dh=th({getSource:()=>({configuration:l.configuration_id,size:uh,cadFile:Th?.fileName||null,cadSha256:Th?.geometryFingerprint||null}),getSuiteState:()=>Eh?.getState?.(),getCadStatus:()=>lh.cad.status,onRecordEvidence:async e=>Eh?.recordAnalysisEvidence?.(e)}),Oh=ch({getSuiteState:()=>Eh?.getState?.(),getRevision:()=>dh,getConfigurationId:()=>l.configuration_id}),initDesignThread(()=>({...Eh.getState(),configurationId:l.configuration_id,revision:dh,size:uh,cadSha256:lh.cad.status===`SOLVED`?Th?.geometryFingerprint||null:null})),Vg(),Uh(),sg(),Ah.setView(`SIDE`),Ng(),Ig();