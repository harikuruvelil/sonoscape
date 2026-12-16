(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=48e3,t={deep_focus:0,study:1,creative:2,wind_down:3},n={off:0,weak:1,medium:2,strong:3},r={off:0,rain:1,brown:2,vinyl:3},i={build:0,slow:1,deliberate_pulse:2,deliberate_calm:3,hold:4,thin:5},a=`6`;function o(e){let t=new URL(e,document.baseURI);return t.searchParams.set(`v`,a),t.toString()}function s(){let e=new Uint32Array(2);return crypto.getRandomValues(e),[e[0]||1,e[1]||1343292874]}function c(e,t,n){let r=!!(e&1),i=e>>>1&7,a=e>>>8&65535,o=e>>>24&255|(t&255)<<8,s=t>>>8&65535,c=i===1?`release`:i===2?`deep_rest`:i===3?`reentry`:null;return{onRampActive:r,onRampRemainingSecs:a,currentHz:o/10,targetHz:s/10,breakPhase:c,rms:n}}async function l(t,n){let r=await t.decodeAudioData(n.slice(0));if(r.sampleRate===e){let e=new Float32Array(r.getChannelData(0));return[e,r.numberOfChannels>1?new Float32Array(r.getChannelData(1)):new Float32Array(e)]}let i=Math.max(1,Math.round(r.length*e/r.sampleRate)),a=new OfflineAudioContext(2,i,e),o=a.createBufferSource();o.buffer=r,o.connect(a.destination),o.start(0);let s=await a.startRendering();return[new Float32Array(s.getChannelData(0)),new Float32Array(s.getChannelData(1))]}var u=class{ctx=null;node=null;initPromise=null;wasmBytesCache=null;loadedWorlds=new Set;loadingWorlds=new Map;manifestCache=new Map;engineInitialized=!1;activeWorkKey=null;prevWorkKey=null;reqCounter=1;pending=new Map;telemetryListener=null;loadProgressListener=null;wakeLock=null;onTelemetry(e){this.telemetryListener=e}onLoadProgress(e){this.loadProgressListener=e}async fetchCatalog(){let e=await fetch(o(`worlds/catalog.json`));if(!e.ok)throw Error(`Failed to load soundscape catalog (${e.status})`);return await e.json()}sendRequest(e,t=[]){if(!this.node)return Promise.reject(Error(`AudioWorklet not ready`));let n=this.reqCounter++;return new Promise((r,i)=>{this.pending.set(n,{resolve:e=>r(e),reject:i}),this.node.port.postMessage({...e,reqId:n},t)})}post(e){this.node?.port.postMessage(e)}async ensureContext(){if(this.initPromise)await this.initPromise,this.ctx?.state===`suspended`&&await this.ctx.resume();else{this.initPromise=(async()=>{let t=new(window.AudioContext||window.webkitAudioContext)({sampleRate:e,latencyHint:`playback`});if(this.ctx=t,!this.wasmBytesCache){let e=await fetch(o(`sonoscape_engine.wasm`));if(!e.ok)throw Error(`Failed to fetch WASM audio engine (${e.status})`);this.wasmBytesCache=await e.arrayBuffer()}await t.audioWorklet.addModule(o(`sonoscape-worklet.js`));let n=new AudioWorkletNode(t,`sonoscape-engine`,{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});n.connect(t.destination),n.port.onmessage=e=>{let t=e.data;if(t){if(t.type===`telemetry`)this.telemetryListener?.(c(t.lo,t.hi,t.rms));else if(t.reqId!==void 0){let e=this.pending.get(t.reqId);e&&(this.pending.delete(t.reqId),t.type===`error`?e.reject(Error(String(t.error||`WASM error`))):e.resolve(t))}}},this.node=n;let r=this.wasmBytesCache.slice(0);await this.sendRequest({type:`init_wasm`,wasmBytes:r},[r]),t.state===`suspended`&&await t.resume()})();try{await this.initPromise}catch(e){throw this.initPromise=null,e}}}async ensureWorldLoaded(e){if(await this.ensureContext(),this.loadedWorlds.has(e))return;let t=this.loadingWorlds.get(e);if(t){await t;return}let n=(async()=>{this.loadProgressListener?.(e,5);let t=this.manifestCache.get(e);if(!t){let n=await fetch(o(`worlds/${e}/world.json`));if(!n.ok)throw Error(`Failed to fetch world manifest for ${e}`);t=await n.json(),this.manifestCache.set(e,t)}let n=[];t.stems.forEach((e,t)=>{e.procedural||(e.url&&n.push({stemIndex:t,variantIndex:0,url:e.url}),(e.variants??[]).forEach((e,r)=>{n.push({stemIndex:t,variantIndex:r+1,url:e})}))});let r=0,i=Math.max(1,n.length),a=[],s=[];await Promise.all(n.map(async t=>{let n=await fetch(o(t.url));if(!n.ok)throw Error(`Failed to fetch stem ${t.url} (${n.status})`);let c=await n.arrayBuffer(),[u,d]=await l(this.ctx,c);a.push({stemIndex:t.stemIndex,variantIndex:t.variantIndex,left:u,right:d}),s.push(u.buffer,d.buffer),r+=1,this.loadProgressListener?.(e,Math.round(10+r/i*85))}));let c=new TextEncoder().encode(JSON.stringify(t));s.push(c.buffer),await this.sendRequest({type:`load_world`,worldKey:e,metaBytes:c,stems:a},s),this.loadedWorlds.add(e),this.loadProgressListener?.(null,100)})();this.loadingWorlds.set(e,n);try{await n}finally{this.loadingWorlds.delete(e),this.loadProgressListener?.(null,100)}}evictUnusedWorlds(e,t){for(let n of Array.from(this.loadedWorlds))n!==`break_air`&&n!==e&&n!==t&&(this.post({type:`unload_world`,worldKey:n}),this.loadedWorlds.delete(n))}async prepareWorld(e){await Promise.all([this.ensureWorldLoaded(e),this.ensureWorldLoaded(`break_air`)]);let[t,n]=s();this.engineInitialized?this.activeWorkKey!==e&&(await this.sendRequest({type:`swap_work`,workKey:e,seedLo:t,seedHi:n}),this.prevWorkKey=this.activeWorkKey,this.activeWorkKey=e,this.evictUnusedWorlds(this.activeWorkKey,this.prevWorkKey)):(await this.sendRequest({type:`init_engine`,workKey:e,breakKey:`break_air`,seedLo:t,seedHi:n}),this.engineInitialized=!0,this.prevWorkKey=this.activeWorkKey,this.activeWorkKey=e)}async swapWork(e){if(await this.ensureWorldLoaded(e),!this.engineInitialized){await this.prepareWorld(e);return}let[t,n]=s();await this.sendRequest({type:`swap_work`,workKey:e,seedLo:t,seedHi:n}),this.prevWorkKey=this.activeWorkKey,this.activeWorkKey=e,this.evictUnusedWorlds(this.activeWorkKey,this.prevWorkKey)}startWork(e){this.post({type:`start_work`,lengthSeconds:e}),this.requestWakeLock()}startAdaptiveWork(){this.post({type:`start_adaptive_work`}),this.requestWakeLock()}startBreak(e,t,n){this.post({type:`start_break`,adaptive:e,silent:t,durationSeconds:n})}stop(){this.post({type:`stop`}),this.releaseWakeLock()}setTransport(e){let t=e===`paused`?1:e===`idle`?2:e===`yielded`?3:0;this.post({type:`set_transport`,code:t}),e===`running`?this.requestWakeLock():this.releaseWakeLock()}setVolume(e){this.post({type:`set_volume`,volume:Math.max(0,Math.min(1,e))})}setMentalGoal(e){this.post({type:`set_mental_goal`,code:t[e]})}setFocusIntensity(e){this.post({type:`set_focus_intensity`,code:n[e]})}setOnRampMinutes(e){this.post({type:`set_on_ramp_minutes`,minutes:Math.max(0,Math.min(15,Math.round(e)))})}setToneTilt(e){this.post({type:`set_tone_tilt`,tilt:Math.max(-1,Math.min(1,e))})}setUnderlay(e,t){this.post({type:`set_underlay`,styleCode:r[e],level:Math.max(0,Math.min(1,t))})}setSpeechShield(e){this.post({type:`set_speech_shield`,level:Math.max(0,Math.min(1,e))})}setCircadianEvening(e){this.post({type:`set_circadian_evening`,factor:Math.max(0,Math.min(1,e))})}setFocusAnchor(e){this.post({type:`set_focus_anchor`,enabled:e})}setAnchorDistracted(e){this.post({type:`set_anchor_distracted`,distracted:e})}setFlowProtection(e){this.post({type:`set_flow_protection`,enabled:e})}setPulseHzOverride(e){this.post({type:`set_pulse_hz_override`,hz:e??0})}triggerStartRitual(e){this.post({type:`trigger_start_ritual`,withExhale:e})}cueReturn(){this.post({type:`cue_return`})}startEarRest(e){let t=e===null?-1:+!!e;this.post({type:`start_ear_rest`,bedMode:t})}setAdaptiveSound(e,t,n,r=0){this.post({type:`set_adaptive_sound`,energy:e,extraStems:t,changeCode:i[n],levelDb:r})}triggerMrt(e,t=180){let n=e===`pivot`?1:e===`pulse_boost`?2:3;this.post({type:`trigger_mrt`,kind:n,seconds:t})}sampleRate(){return this.ctx?.sampleRate??e}async requestWakeLock(){if(`wakeLock`in navigator&&!this.wakeLock)try{this.wakeLock=await navigator.wakeLock.request(`screen`),this.wakeLock.addEventListener(`release`,()=>{this.wakeLock=null})}catch{}}async releaseWakeLock(){if(this.wakeLock){try{await this.wakeLock.release()}catch{}this.wakeLock=null}}},d={SU:0,MO:1,TU:2,WE:3,TH:4,FR:5,SA:6};function f(e){let t=e.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`),n=[];for(let e of t)(e.startsWith(` `)||e.startsWith(`	`))&&n.length>0?n[n.length-1]+=e.slice(1):n.push(e);return n}function p(e){return e.replace(/\\n/gi,` `).replace(/\\,/g,`,`).replace(/\\;/g,`;`).replace(/\\\\/g,`\\`).trim()}function m(e){let t=e.trim(),n=/^(\d{4})(\d{2})(\d{2})$/.exec(t);if(n){let[,e,t,r]=n;return{ms:new Date(Number(e),Number(t)-1,Number(r),0,0,0,0).getTime(),allDay:!0}}let r=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(t);if(!r)return null;let[,i,a,o,s,c,l,u]=r;return{ms:u===`Z`?Date.UTC(Number(i),Number(a)-1,Number(o),Number(s),Number(c),Number(l)):new Date(Number(i),Number(a)-1,Number(o),Number(s),Number(c),Number(l)).getTime(),allDay:!1}}function h(e){let t=/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(e.trim());if(!t)return 18e5;let n=Number(t[1]||0),r=Number(t[2]||0),i=Number(t[3]||0),a=Number(t[4]||0),o=Number(t[5]||0);return(((n*7+r)*24+i)*60+a)*6e4+o*1e3}function g(e){let t=f(e),n=[],r=!1,i=``,a=`Calendar event`,o=null,s=null,c=null,l=!1,u=!1,d,g=new Set;for(let e of t){if(e===`BEGIN:VEVENT`){r=!0,i=``,a=`Calendar event`,o=null,s=null,c=null,l=!1,u=!1,d=void 0,g=new Set;continue}if(e===`END:VEVENT`){if(r&&o&&!l&&!u){let e=s?s.ms:o.ms+(c??(o.allDay?864e5:18e5));e>o.ms&&n.push({uid:i||`${o.ms}-${a}`,summary:a,startMs:o.ms,endMs:e,allDay:o.allDay,cancelled:l,transparent:u,rrule:d,exdates:g})}r=!1;continue}if(!r)continue;let t=e.indexOf(`:`);if(t<0)continue;let f=e.slice(0,t),_=e.slice(t+1),v=f.split(`;`)[0].toUpperCase();if(v===`UID`)i=_.trim();else if(v===`SUMMARY`)a=p(_)||`Calendar event`;else if(v===`DTSTART`)o=m(_);else if(v===`DTEND`)s=m(_);else if(v===`DURATION`)c=h(_);else if(v===`STATUS`&&_.trim().toUpperCase()===`CANCELLED`)l=!0;else if(v===`TRANSP`&&_.trim().toUpperCase()===`TRANSPARENT`)u=!0;else if(v===`RRULE`)d=_.trim();else if(v===`EXDATE`)for(let e of _.split(`,`)){let t=m(e);t&&g.add(t.ms)}}return n}function _(e,t,n){if(e.allDay)return[];let r=e.endMs-e.startMs,i=t.getTime(),a=n.getTime();if(!e.rrule)return e.endMs>i&&e.startMs<a?[{startMs:e.startMs,endMs:e.endMs}]:[];let o=new Map;for(let t of e.rrule.split(`;`)){let[e,n]=t.split(`=`);e&&n&&o.set(e.toUpperCase(),n.toUpperCase())}let s=o.get(`FREQ`),c=Math.max(1,Number(o.get(`INTERVAL`)||`1`)),l=o.get(`UNTIL`),u=l?m(l)?.ms??1/0:1/0,f=o.has(`COUNT`)?Number(o.get(`COUNT`)):1/0;if(e.startMs>a||u<i)return[];let p=new Date(e.startMs),h=new Date(t.getFullYear(),t.getMonth(),t.getDate(),p.getHours(),p.getMinutes(),p.getSeconds()).getTime();if(h<e.startMs||h>u||e.exdates.has(h))return[];let g=Math.round((t.getTime()-new Date(p.getFullYear(),p.getMonth(),p.getDate()).getTime())/864e5);if(g<0)return[];let _=!1,v=0;if(s===`DAILY`)_=g%c===0,v=Math.floor(g/c)+1;else if(s===`WEEKLY`){let e=o.get(`BYDAY`),n=e?e.split(`,`).map(e=>d[e.slice(-2)]).filter(e=>e!==void 0):[p.getDay()],r=Math.floor(g/7);_=r%c===0&&n.includes(t.getDay()),v=r*Math.max(1,n.length)+1}else if(s===`MONTHLY`){let e=(t.getFullYear()-p.getFullYear())*12+(t.getMonth()-p.getMonth());_=e>=0&&e%c===0&&t.getDate()===p.getDate(),v=Math.floor(e/c)+1}return!_||v>f?[]:[{startMs:h,endMs:h+r}]}function v(e){return new Date(e).toLocaleTimeString([],{hour:`numeric`,minute:`2-digit`})}function y(e,t,n=Date.now()){if(!e||!e.trim())return{enabled:!1,source_name:null,next_event:null,in_event_now:null,suggested_fit_minutes:null,today_events:[],open_windows:[]};let r=new Date(n),i=new Date(r.getFullYear(),r.getMonth(),r.getDate(),0,0,0,0),a=new Date(r.getFullYear(),r.getMonth(),r.getDate(),23,59,59,999),o=g(e),s=[];for(let e of o)for(let t of _(e,i,a))s.push({id:`${e.uid}-${t.startMs}`,summary:e.summary,start_label:v(t.startMs),end_label:v(t.endMs),minutes_until:Math.max(0,Math.round((t.startMs-n)/6e4)),duration_minutes:Math.max(1,Math.round((t.endMs-t.startMs)/6e4)),start_epoch:t.startMs,end_epoch:t.endMs});s.sort((e,t)=>e.start_epoch-t.start_epoch);let c=s.find(e=>e.start_epoch<=n&&e.end_epoch>n)??null,l=s.find(e=>e.start_epoch>n)??null,u=null;if(!c&&l){let e=Math.floor((l.start_epoch-n)/6e4)-8;e>=15&&(u=Math.min(90,Math.floor(e/5)*5))}let d=[],f=Math.max(n,i.getTime()),p=new Date(r.getFullYear(),r.getMonth(),r.getDate(),20,0,0,0).getTime();for(let e of s)if(!(e.end_epoch<=f)){if(e.start_epoch>f){let t=Math.floor((e.start_epoch-f)/6e4);t>=25&&d.push({label:`${v(f)} – ${v(e.start_epoch)}`,minutes:t})}f=Math.max(f,e.end_epoch)}if(p>f){let e=Math.floor((p-f)/6e4);e>=25&&d.push({label:`${v(f)} – ${v(p)}`,minutes:e})}return{enabled:!0,source_name:t||`calendar.ics`,next_event:l,in_event_now:c?.summary??null,suggested_fit_minutes:u,today_events:s,open_windows:d.slice(0,4)}}var b=[{id:0,pulse:`off`,pink_shield:!1,label:`No pulse`,intensity:`off`,hz_override:null},{id:1,pulse:`off`,pink_shield:!0,label:`No pulse + chatter shield`,intensity:`off`,hz_override:null},{id:2,pulse:`light_alpha_10`,pink_shield:!1,label:`Light pulse (10.5 Hz)`,intensity:`weak`,hz_override:10.5},{id:3,pulse:`light_alpha_10`,pink_shield:!0,label:`Light pulse + chatter shield`,intensity:`weak`,hz_override:10.5},{id:4,pulse:`medium_beta_15`,pink_shield:!1,label:`Medium pulse (15.5 Hz)`,intensity:`medium`,hz_override:15.5},{id:5,pulse:`medium_beta_15`,pink_shield:!0,label:`Medium pulse + chatter shield`,intensity:`medium`,hz_override:15.5}],ee=[`How often do you have trouble wrapping up the final details of a project once the challenging parts are done?`,`How often do you have difficulty getting things in order when a task requires organization?`,`How often do you have problems remembering appointments or obligations?`,`When you have a task that requires a lot of thought, how often do you avoid or delay getting started?`,`How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?`,`How often do you feel overly active and compelled to do things, like you were driven by a motor?`],te=[`Never`,`Rarely`,`Sometimes`,`Often`,`Very often`],ne=[2,2,2,3,3,3];function re(e){if(!e||e.length!==6)return null;let t=0;for(let n=0;n<6;n++)(e[n]??0)>=ne[n]&&(t+=1);return t>=4}function ie(e){return b.map(t=>{let n=2,r=2;return e===!0&&t.pulse===`medium_beta_15`?(n=2.6,r=1.6):e===!1&&t.pulse===`light_alpha_10`&&(n=2.3,r=1.8),{prior_alpha:n,prior_beta:r,obs_alpha:0,obs_beta:0,pulls:0,score_sum:0,score_sq_sum:0,too_much_count:0}})}function ae(){let e=[];for(let t=0;t<5;t++){let t=Math.random()<.5;e.push(t,!t)}return e}function oe(e=null){let t=re(e);return{phase:`calibrate_abba`,scored_blocks:0,abba_order:ae(),abba_index:0,arms:ie(t),best_arm_id:null,recent_scores:[],baseline_mean:null,baseline_sd:null,asrs_high_prior:t}}function se(e,t){let n=re(t),r=e.arms.map((e,t)=>{let r=ie(n)[t];return{...e,prior_alpha:r.prior_alpha,prior_beta:r.prior_beta}});return{...e,asrs_high_prior:n,arms:r}}function ce(e){switch(e){case`calibrate_abba`:return`Calibrating (Pulse on vs. off)`;case`calibrate_bandit`:return`Fine-tuning your mix`;case`consolidate`:return`Locked in for habit building`;case`retune`:return`Re-tuning after a dip`}}function x(e){return b[e]??b[0]}function le(e){let t=Math.max(.5,e.prior_alpha+e.obs_alpha);return t/(t+Math.max(.5,e.prior_beta+e.obs_beta))}function S(e){if(e<1)return S(e+1)*Math.max(1e-9,Math.random())**(1/e);let t=e-1/3,n=1/Math.sqrt(9*t);for(let e=0;e<64;e++){let e=0,r=0;do{let t=Math.max(1e-9,Math.random()),i=Math.random();e=Math.sqrt(-2*Math.log(t))*Math.cos(2*Math.PI*i),r=1+n*e}while(r<=0);r=r*r*r;let i=Math.random();if(i<1-.0331*e*e*e*e||Math.log(Math.max(1e-9,i))<.5*e*e+t*(1-r+Math.log(r)))return t*r}return t}function ue(e,t){let n=S(Math.max(.5,e)),r=S(Math.max(.5,t));return n/Math.max(1e-9,n+r)}function C(e){let t=4,n=-1;return e.forEach((e,r)=>{let i=le(e);i>n&&(n=i,t=r)}),t}function de(e,t){if(e.phase===`calibrate_abba`)return{arm:x(e.abba_order[e.abba_index%e.abba_order.length]??!0?t?5:4:+!!t),blinded:!0,exploratory:!0,phase:e.phase};if(e.phase===`consolidate`){let t=e.best_arm_id??C(e.arms);if(!(Math.random()<.05))return{arm:x(t),blinded:!1,exploratory:!1,phase:e.phase}}let n=0,r=-1;return e.arms.forEach((e,t)=>{let i=ue(Math.max(.5,e.prior_alpha+e.obs_alpha),Math.max(.5,e.prior_beta+e.obs_beta));i>r&&(r=i,n=t)}),{arm:x(n),blinded:e.phase!==`consolidate`,exploratory:!0,phase:e.phase}}function fe(e){if(e.too_much||e.early_stop)return 0;let t=e.rating===`done`?1:e.rating===`progress`?.5:e.rating===`scattered`?0:e.completed?.6:.3,n=Math.max(0,Math.min(1,e.work_ratio)),r=Math.exp(-Math.max(0,e.diverting_switches_per_min)/1.5);return Math.max(0,Math.min(1,.5*t+.3*n+.2*r))}function pe(e,t,n){let r=fe(n),i=e.arms.map(e=>({...e})),a=i[t];a&&(a.pulls+=1,a.obs_alpha+=r,a.obs_beta+=1-r,a.score_sum+=r,a.score_sq_sum+=r*r,n.too_much&&(a.too_much_count+=1));let o=e.scored_blocks+1,s=e.phase===`calibrate_abba`?e.abba_index+1:e.abba_index,c=[...e.recent_scores,r].slice(-12),l=e.phase,u=e.best_arm_id,d=e.baseline_mean,f=e.baseline_sd;if(l===`calibrate_abba`&&o>=10&&(l=`calibrate_bandit`),(l===`calibrate_bandit`||l===`retune`)&&o>=12){u=C(i),l=`consolidate`;let e=c.reduce((e,t)=>e+t,0)/Math.max(1,c.length),t=c.reduce((t,n)=>t+(n-e)*(n-e),0)/Math.max(1,c.length);d=e,f=Math.max(.12,Math.sqrt(t))}else if(l===`consolidate`&&c.length>=6&&d!==null&&f!==null){let e=c.slice(-6);e.reduce((e,t)=>e+t,0)/e.length<d-f&&(l=`retune`)}return{score:r,state:{...e,phase:l,scored_blocks:o,abba_index:s,arms:i,best_arm_id:u??C(i),recent_scores:c,baseline_mean:d,baseline_sd:f}}}function me(e){let t=0,n=0,r=0,i=0,a=0,o=0;e.arms.forEach((e,s)=>{x(s).pulse===`off`?(i+=e.pulls,a+=e.score_sum,o+=e.score_sq_sum):(t+=e.pulls,n+=e.score_sum,r+=e.score_sq_sum)});let s=t>0?n/t:null,c=i>0?a/i:null,l=null,u=null;if(s!==null&&c!==null&&t>=2&&i>=2){l=Math.round((s-c)*100);let e=Math.max(.01,r/t-s*s),n=Math.max(.01,o/i-c*c),a=Math.sqrt(e/t+n/i);u=Math.round(1.96*a*100)}let d=e.scored_blocks>0?e.best_arm_id??C(e.arms):null,f=d===null?null:x(d).label,p;return p=e.scored_blocks<4?`Rate ${10-e.scored_blocks} more blocks so Sonoscape can prove whether rhythmic pulse helps your focus.`:e.scored_blocks<10?`Blinded A/B running (${e.scored_blocks}/10 blocks). Keep rating honestly after each block.`:l!==null&&u!==null?l-u>2?`Pulse boosts your focus blocks by +${l}% (±${u}%). Best mix: ${f}.`:l+u<-2?`You focus better without pulse (${l}% ±${u}%). Sonoscape prefers calm unmodulated beds for you.`:`Pulse and steady beds score within ${Math.abs(l)}% (±${u}%). Locking your highest-scoring mix: ${f}.`:`Best-scoring mix so far: ${f??`Medium pulse (15.5 Hz)`}.`,{phase:e.phase,phase_label:ce(e.phase),scored_blocks:e.scored_blocks,abba_target:10,lock_target:12,pulse_on_blocks:t,pulse_off_blocks:i,pulse_on_mean:s,pulse_off_mean:c,pulse_delta_pct:l,pulse_ci_half_pct:u,best_arm_id:d,best_arm_label:f,verdict:p,asrs_high_prior:e.asrs_high_prior}}function he(e){let t=[{label:`Morning`,minH:5,maxH:11,sum:0,count:0},{label:`Midday`,minH:11,maxH:14,sum:0,count:0},{label:`Afternoon`,minH:14,maxH:18,sum:0,count:0},{label:`Evening`,minH:18,maxH:24,sum:0,count:0}],n=e.filter(e=>e.focused_seconds>=300);for(let e of n){let n=e.score??(e.completed?.72:.45),r=t.find(t=>e.hour>=t.minH&&e.hour<t.maxH)??t[3];r.sum+=n,r.count+=1}let r=t.map(e=>({label:e.label,blocks:e.count,avg_score_pct:e.count>0?Math.round(e.sum/e.count*100):0})),i=r.filter(e=>e.blocks>=2).sort((e,t)=>t.avg_score_pct-e.avg_score_pct)[0]?.label??null,a=n.filter(e=>e.completed).map(e=>Math.round(e.focused_seconds/60));a.sort((e,t)=>e-t);let o=a.length>=4?a[Math.floor(a.length*.65)]:null,s=o?Math.max(25,Math.min(60,Math.round(o/5)*5)):null,c=new Date().getHours(),l=t.find(e=>c>=e.minH&&c<e.maxH)??t[3],u=n.length<4?`Complete 4+ blocks to map your peak focus hours and natural break rhythm.`:i===l.label?`${l.label} is your strongest focus window — great time for hard analytical work.`:i?`Your peak window is ${i}. In the ${l.label.toLowerCase()}, shorter blocks keep momentum high.`:`Building your daily focus curve from completed blocks.`;return{total_blocks:n.length,peak_period:i,fatigue_knee_minutes:o,recommended_minutes:s,current_period_note:u,periods:r}}var w={prefs:`sonoscape.v1.prefs`,sessions:`sonoscape.v1.sessions`,breaks:`sonoscape.v1.breaks`,parking:`sonoscape.v1.parking`,learner:`sonoscape.v1.learner`,resume:`sonoscape.v1.resume_note`,icsText:`sonoscape.v1.calendar_ics`,icsName:`sonoscape.v1.calendar_name`,earRests:`sonoscape.v1.ear_rests`,blocksSinceLong:`sonoscape.v1.blocks_since_long`,visitMeta:`sonoscape.v1.visit_meta`},ge=`sonoscape.v1.visit_counted`,_e=18e5,ve={mode:`adaptive`,ear_rests:!0,ear_rest_bed:null,silent_breaks:!1,focus_intensity:`medium`,mental_goal:`deep_focus`,on_ramp_minutes:3,circadian_evening:!0,evening_start_hour:21,personal_tuning:!1,start_ritual:!1,exhale_cue:!1,focus_anchor:!1,flow_protection:!0,preflight_check:!1,habit_cue:``,asrs_answers:null,volume:.72,last_world:`warm_synth`,underlay_style:`off`,underlay_level:.35,tone_warmth:0,speech_shield:!1,notifications_enabled:!1,theme:`system`};function T(e,t){try{let n=localStorage.getItem(e);return n?JSON.parse(n):t}catch{return t}}function E(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch{}}function D(e=new Date){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}var ye=class{loadPreferences(){let e=T(w.prefs,{});return{...ve,...e}}savePreferences(e){E(w.prefs,e)}loadSessions(){return T(w.sessions,[])}saveSessions(e){E(w.sessions,e.slice(-500))}loadBreaks(){return T(w.breaks,[])}saveBreaks(e){E(w.breaks,e.slice(-500))}loadEarRests(){return T(w.earRests,[])}recordEarRest(){let e=this.loadEarRests();e.push({date:D(),at:Date.now()}),E(w.earRests,e.slice(-300))}loadParking(){return T(w.parking,[])}saveParking(e){E(w.parking,e)}loadLearner(e){let t=T(w.learner,null);return t&&Array.isArray(t.arms)&&t.arms.length===6?t:oe(e)}saveLearner(e){E(w.learner,e)}loadResumeNote(){try{return localStorage.getItem(w.resume)||``}catch{return``}}saveResumeNote(e){try{let t=e.trim();t?localStorage.setItem(w.resume,t):localStorage.removeItem(w.resume)}catch{}}loadCalendar(){try{return{text:localStorage.getItem(w.icsText),name:localStorage.getItem(w.icsName)}}catch{return{text:null,name:null}}}saveCalendar(e,t){try{e&&e.trim()?(localStorage.setItem(w.icsText,e),localStorage.setItem(w.icsName,t||`calendar.ics`)):(localStorage.removeItem(w.icsText),localStorage.removeItem(w.icsName))}catch{}}loadBlocksSinceLong(){return T(w.blocksSinceLong,0)}saveBlocksSinceLong(e){E(w.blocksSinceLong,e)}recordVisit(e=Date.now()){let t=T(w.visitMeta,null),n;if(!t||typeof t.first_visit_ms!=`number`)n={first_visit_ms:e,last_visit_ms:e,visit_count:1,autolearn_nudge_dismissed:!1};else{let r=!1;try{r=sessionStorage.getItem(ge)===`1`}catch{}let i=e-(t.last_visit_ms??e),a=!r||i>=_e;n={first_visit_ms:t.first_visit_ms,last_visit_ms:e,visit_count:Math.max(1,Number(t.visit_count||1))+ +!!a,autolearn_nudge_dismissed:!!t.autolearn_nudge_dismissed}}try{sessionStorage.setItem(ge,`1`)}catch{}return E(w.visitMeta,n),n}saveVisitMeta(e){E(w.visitMeta,e)}buildTodayStats(e,t){let n=D(),r=e.filter(e=>e.date===n),i=t.filter(e=>e.date===n),a=r.reduce((e,t)=>e+t.focused_seconds,0);return{focusedMinutes:Math.round(a/60),completedBlocks:r.filter(e=>e.completed).length,breaksTaken:i.filter(e=>e.taken).length,breaksSkipped:i.filter(e=>e.skipped).length,todaySessions:[...r].reverse()}}buildInsights(e,t,n,r){let i=[],a=new Date;for(let e=6;e>=0;e--){let t=new Date(a.getFullYear(),a.getMonth(),a.getDate()-e);i.push({date:D(t),label:e===0?`Today`:t.toLocaleDateString([],{weekday:`short`})})}let o=new Set(i.map(e=>e.date)),s=i.map(({date:t,label:n})=>{let r=e.filter(e=>e.date===t);return{date:t,label:n,focused_minutes:Math.round(r.reduce((e,t)=>e+t.focused_seconds,0)/60),sessions_completed:r.filter(e=>e.completed).length}}),c=e.filter(e=>o.has(e.date)),l=t.filter(e=>o.has(e.date)),u=this.loadEarRests().filter(e=>o.has(e.date)).length,d=new Map,f=e=>r.find(t=>t.id===e)?.name??e;for(let e of c){let t=d.get(e.world)??{world:f(e.world),world_id:e.world,focused_minutes:0,flow_minutes:0,positive_reports:0};t.focused_minutes+=Math.round(e.focused_seconds/60),t.flow_minutes+=Math.round(e.flow_seconds/60),(e.rating===`done`||e.rating===`progress`)&&(t.positive_reports+=1),d.set(e.world,t)}let p=Array.from(d.values()).sort((e,t)=>t.focused_minutes-e.focused_minutes),m=he(e),h=me(n);return{days:s,week_focused_minutes:Math.round(c.reduce((e,t)=>e+t.focused_seconds,0)/60),week_sessions:c.filter(e=>e.completed).length,week_breaks_taken:l.filter(e=>e.taken).length,week_breaks_skipped:l.filter(e=>e.skipped).length,week_ear_rests:u,week_flow_minutes:Math.round(c.reduce((e,t)=>e+t.flow_seconds,0)/60),best_world:p[0]??null,worlds:p,peak_period:m.peak_period,proof:h,rhythm:m}}downloadJsonExport(e,t){let n=this.loadSessions(),r=this.loadBreaks(),i=this.loadPreferences(),a=this.loadLearner(i.asrs_answers),o=this.buildInsights(n,r,a,t),s={exported_at:new Date().toISOString(),app:`sonoscape-web`,version:`0.5.0`,summary:{week_focused_minutes:o.week_focused_minutes,week_sessions:o.week_sessions,week_breaks_taken:o.week_breaks_taken,week_breaks_skipped:o.week_breaks_skipped,week_ear_rests:o.week_ear_rests,focus_proof:o.proof,rhythm:o.rhythm},sessions:n.map(t=>({date:t.date,hour:t.hour,world:t.world,goal:t.goal,mode:t.mode,planned_minutes:t.planned_minutes,focused_seconds:t.focused_seconds,completed:t.completed,rating:t.rating,arm_id:t.arm_id,score:t.score,...e?{intention:t.intention}:{}})),breaks:r};be(`focus-stats-${D()}.json`,JSON.stringify(s,null,2),`application/json`)}downloadSessionsCsv(){let e=this.loadSessions().map(e=>[e.date,e.hour,e.world,e.goal,e.mode,e.planned_minutes??``,e.focused_seconds,e.completed,e.rating??``,e.arm_id??``,e.score===null?``:e.score.toFixed(3)].join(`,`)).join(`
`);be(`sonoscape-sessions-${D()}.csv`,`date,hour,world,goal,mode,planned_min,focused_sec,completed,rating,arm_id,score
`+e,`text/csv`)}};function be(e,t,n){let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),1e3)}var xe=2592e5,Se={onRampActive:!1,onRampRemainingSecs:0,currentHz:0,targetHz:0,breakPhase:null,rms:0};function Ce(e){if(!e.circadian_evening)return 0;let t=new Date,n=t.getHours()+t.getMinutes()/60,r=e.evening_start_hour;return n>=r?Math.min(1,(n-r)/2):+(n<5)}var we=class{audio=new u;store=new ye;catalog=[];prefs;sessions;breaks;parking;learner;resumeNote;blocksSinceLong;visitMeta;calendarText=null;calendarName=null;calendar;stage=`ready`;paused=!1;worldId;intention=``;firstStep=``;firstStepDone=!1;plannedMinutes=45;plannedSeconds=2700;activeSessionId=null;sessionStartMs=0;lastTickMs=0;focusedSecondsFloat=0;flowSecondsFloat=0;earLoadSecondsFloat=0;earRestActive=!1;earRestRemainingFloat=0;breakTotalSeconds=300;breakRemainingFloat=300;breakPhase=`release`;breakReturnCued=!1;isLongBreak=!1;activeBreakRecordId=null;activeArm=null;tuningOverridden=!1;tooMuchFlag=!1;tabSwitches=0;lastHiddenAt=0;offerCounter=1;checkinEpoch=1;lastBreakOfferAtSec=0;warnedMeetingIds=new Set;previewWorldId=null;previewTimer=null;loadingWorldId=null;loadingPct=0;switchToken=0;telemetry={...Se};breakOffer=null;pendingCheckin=null;meetingNudge=null;statusMessage=null;statusTimer=null;errorMessage=null;listeners=new Set;tickInterval=null;calInterval=null;constructor(){this.prefs=this.store.loadPreferences(),this.sessions=this.store.loadSessions(),this.breaks=this.store.loadBreaks(),this.parking=this.store.loadParking(),this.learner=this.store.loadLearner(this.prefs.asrs_answers),this.resumeNote=this.store.loadResumeNote(),this.blocksSinceLong=this.store.loadBlocksSinceLong(),this.visitMeta=this.store.recordVisit(),this.worldId=this.prefs.last_world||`warm_synth`,this.plannedMinutes=this.prefs.mode===`classic`?45:null,this.plannedSeconds=this.plannedMinutes===null?null:this.plannedMinutes*60;let e=this.store.loadCalendar();this.calendarText=e.text,this.calendarName=e.name,this.calendar=y(this.calendarText,this.calendarName),this.audio.onTelemetry(e=>{this.telemetry=e,this.emit()}),this.audio.onLoadProgress((e,t)=>{this.loadingWorldId=e,this.loadingPct=t,this.emit()}),document.addEventListener(`visibilitychange`,()=>{if(!(this.stage!==`work`||this.paused)){if(document.hidden)this.lastHiddenAt=Date.now(),this.prefs.focus_anchor&&this.audio.setAnchorDistracted(!0);else{this.prefs.focus_anchor&&this.audio.setAnchorDistracted(!1);let e=Date.now()-this.lastHiddenAt;this.lastHiddenAt>0&&e>1500&&e<2e4&&(this.tabSwitches+=1)}}})}async init(){try{this.catalog=await this.audio.fetchCatalog(),this.catalog.some(e=>e.id===this.worldId&&e.category!==`break`)||(this.worldId=this.catalog.find(e=>e.category===`focus`)?.id??`warm_synth`)}catch(e){this.errorMessage=e instanceof Error?e.message:`Could not load soundscape catalog.`}this.applyTheme(),this.startTimers(),this.emit()}subscribe(e){return this.listeners.add(e),e(this.snapshot()),()=>this.listeners.delete(e)}snapshot(){let e=Math.floor(this.focusedSecondsFloat),t=this.stage===`work`&&this.prefs.mode===`classic`&&this.plannedSeconds!==null?Math.max(0,this.plannedSeconds-e):null;return{catalog:this.catalog,prefs:this.prefs,stage:this.stage,paused:this.paused,worldId:this.worldId,intention:this.intention,firstStep:this.firstStep,firstStepDone:this.firstStepDone,plannedMinutes:this.plannedMinutes,plannedSeconds:this.plannedSeconds,elapsedSeconds:e,remainingSeconds:t,breakTotalSeconds:this.breakTotalSeconds,breakRemainingSeconds:Math.max(0,Math.ceil(this.breakRemainingFloat)),breakPhase:this.breakPhase,isLongBreak:this.isLongBreak,earLoadMinutes:Math.floor(this.earLoadSecondsFloat/60),earRestActive:this.earRestActive,earRestRemainingSeconds:Math.max(0,Math.ceil(this.earRestRemainingFloat)),telemetry:this.telemetry,previewWorldId:this.previewWorldId,loadingWorldId:this.loadingWorldId,loadingPct:this.loadingPct,blindedArm:this.activeArm,tuningOverridden:this.tuningOverridden,showAutoLearnBanner:!this.prefs.personal_tuning&&!this.visitMeta.autolearn_nudge_dismissed&&(this.visitMeta.visit_count>=3||Date.now()-this.visitMeta.first_visit_ms>=xe),visitMeta:this.visitMeta,breakOffer:this.breakOffer,pendingCheckin:this.pendingCheckin,meetingNudge:this.meetingNudge,statusMessage:this.statusMessage,errorMessage:this.errorMessage,resumeNote:this.resumeNote,parking:this.parking,calendar:this.calendar,today:this.store.buildTodayStats(this.sessions,this.breaks),insights:this.store.buildInsights(this.sessions,this.breaks,this.learner,this.catalog)}}emit(){let e=this.snapshot();for(let t of this.listeners)t(e)}flashStatus(e,t=3600){this.statusMessage=e,this.statusTimer!==null&&window.clearTimeout(this.statusTimer),this.statusTimer=window.setTimeout(()=>{this.statusMessage=null,this.emit()},t),this.emit()}startTimers(){this.tickInterval===null&&(this.lastTickMs=performance.now(),this.tickInterval=window.setInterval(()=>this.onTick(),1e3),this.calInterval=window.setInterval(()=>{this.calendar=y(this.calendarText,this.calendarName),this.checkCalendarWrapUp(),this.stage===`work`&&this.audio.setCircadianEvening(Ce(this.prefs)),this.emit()},15e3))}onTick(){let e=performance.now(),t=Math.min(5,Math.max(0,(e-this.lastTickMs)/1e3));if(this.lastTickMs=e,this.stage===`work`&&!this.paused){if(this.focusedSecondsFloat+=t,this.earRestActive?(this.earRestRemainingFloat-=t,this.earRestRemainingFloat<=0&&(this.earRestActive=!1,this.earRestRemainingFloat=0,this.earLoadSecondsFloat=0,this.flashStatus(`Ear rest complete — returning gently to focus`))):this.earLoadSecondsFloat+=t,this.tabSwitches<=2&&(this.flowSecondsFloat+=t),this.prefs.mode===`classic`&&this.plannedSeconds!==null){if(this.focusedSecondsFloat>=this.plannedSeconds){this.finishWorkBlock(!0,!0);return}}else{let e=this.focusedSecondsFloat/60,t=this.focusedSecondsFloat-this.lastBreakOfferAtSec;e>=75&&t>=300&&!this.breakOffer?(this.lastBreakOfferAtSec=this.focusedSecondsFloat,this.breakOffer={id:this.offerCounter++,reason:`hard_cap`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`75 minutes deep — time to recharge`,detail:`A short break locks in memory consolidation and keeps the next block crisp.`}):this.prefs.ear_rests&&!this.earRestActive&&this.earLoadSecondsFloat>=3e3&&t>=600&&!this.breakOffer&&(this.lastBreakOfferAtSec=this.focusedSecondsFloat,this.breakOffer={id:this.offerCounter++,reason:`natural_boundary`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`50 minutes of listening — rest your ears?`,detail:`Take a 3-minute soft ear rest without stopping your timer, or step into a break.`})}this.emit()}else if(this.stage===`break`){if(!this.paused){this.breakRemainingFloat-=t;let e=1-Math.max(0,this.breakRemainingFloat)/Math.max(1,this.breakTotalSeconds),n=e<.2?`release`:e<.8?`deep_rest`:`reentry`;if(this.breakPhase=n,!this.breakReturnCued&&this.breakRemainingFloat<=20&&this.breakRemainingFloat>0&&(this.breakReturnCued=!0,this.audio.cueReturn()),this.breakRemainingFloat<=0){this.completeBreak(!1);return}}this.emit()}}checkCalendarWrapUp(){if(this.stage!==`work`||!this.calendar.next_event)return;let e=this.calendar.next_event;e.minutes_until<=5&&e.minutes_until>=1&&!this.warnedMeetingIds.has(e.id)&&(this.warnedMeetingIds.add(e.id),this.meetingNudge={id:e.id,summary:e.summary,minutes_until:e.minutes_until,start_label:e.start_label},this.notify(`Upcoming meeting`,`${e.summary} starts in ${e.minutes_until} min (${e.start_label}).`))}applyAudioParams(e){let t=this.prefs,n=e&&!this.tuningOverridden?e.arm.intensity:t.focus_intensity,r=e&&!this.tuningOverridden?e.arm.hz_override:null,i=e&&!this.tuningOverridden?e.arm.pink_shield:t.speech_shield;this.audio.setVolume(t.volume),this.audio.setMentalGoal(t.mental_goal),this.audio.setFocusIntensity(n),this.audio.setPulseHzOverride(r),this.audio.setOnRampMinutes(t.on_ramp_minutes),this.audio.setToneTilt(t.tone_warmth),this.audio.setUnderlay(t.underlay_style,t.underlay_level),this.audio.setSpeechShield(i?.55:0),this.audio.setCircadianEvening(Ce(t)),this.audio.setFocusAnchor(t.focus_anchor),this.audio.setAnchorDistracted(!1),this.audio.setFlowProtection(t.flow_protection)}async togglePreview(e){if(this.stage===`ready`){if(this.errorMessage=null,this.previewWorldId===e)this.stopPreview();else{this.stopPreview(!1),this.previewWorldId=e,this.emit();try{if(await this.audio.prepareWorld(e),this.previewWorldId!==e||this.stage!==`ready`)return;this.applyAudioParams(null),this.audio.setOnRampMinutes(0),this.audio.startAdaptiveWork(),this.audio.setTransport(`running`),this.previewTimer=window.setTimeout(()=>{this.previewWorldId===e&&this.stage===`ready`&&this.stopPreview()},14e3),this.emit()}catch(e){this.previewWorldId=null,this.errorMessage=e instanceof Error?e.message:`Preview failed to start.`,this.emit()}}}}stopPreview(e=!0){this.previewTimer!==null&&(window.clearTimeout(this.previewTimer),this.previewTimer=null),this.previewWorldId!==null&&(this.previewWorldId=null,this.stage===`ready`&&this.audio.stop(),e&&this.emit())}selectWorld(e){this.worldId=e,this.updatePreferences({last_world:e})}async playOrSwitchWorld(e){if(this.stage===`ready`)await this.startSession({worldId:e,seconds:this.prefs.mode===`classic`?this.plannedSeconds:null,intention:this.intention,firstStep:this.firstStep});else if(this.stage===`work`){if(this.worldId===e){this.paused&&this.togglePause();return}await this.switchWorldLive(e)}}setDurationPreset(e){if(e===null){this.plannedSeconds=null,this.plannedMinutes=null,this.prefs.mode===`adaptive`?this.emit():this.updatePreferences({mode:`adaptive`});return}let t=Math.max(60,Math.round(e*60)),n=Math.floor(this.focusedSecondsFloat);this.plannedSeconds=this.stage===`work`&&n>=t?n+t:t,this.plannedMinutes=Math.max(1,Math.round(this.plannedSeconds/60)),this.prefs.mode===`classic`?this.emit():this.updatePreferences({mode:`classic`})}setCustomDurationSeconds(e){if(e===null||e<=0){this.plannedSeconds=null,this.plannedMinutes=null,this.prefs.mode===`adaptive`?this.emit():this.updatePreferences({mode:`adaptive`});return}let t=Math.max(10,Math.min(43200,Math.round(e)));this.stage===`work`?(this.plannedSeconds=Math.floor(this.focusedSecondsFloat)+t,this.plannedMinutes=Math.max(1,Math.round(this.plannedSeconds/60))):(this.plannedSeconds=t,this.plannedMinutes=Math.max(1,Math.round(t/60))),this.prefs.mode===`classic`?this.emit():this.updatePreferences({mode:`classic`})}setBreakRemainingSeconds(e){if(this.stage!==`break`)return;let t=Math.max(10,Math.min(7200,Math.round(e)));this.breakRemainingFloat=t,this.breakTotalSeconds=Math.max(this.breakTotalSeconds,t),this.breakReturnCued=t<=20,this.emit()}setPlannedMinutes(e){this.plannedMinutes=e,this.plannedSeconds=e===null?null:Math.max(60,Math.round(e*60)),this.emit()}setDraftInputs(e,t){this.intention=e,this.firstStep=t}toggleFirstStepDone(){this.firstStepDone=!this.firstStepDone,this.emit()}async startSession(e){this.errorMessage=null,this.stopPreview(!1),e?.worldId&&(this.worldId=e.worldId,this.prefs={...this.prefs,last_world:e.worldId},this.store.savePreferences(this.prefs)),e?.seconds===void 0?e?.minutes!==void 0&&(this.plannedMinutes=e.minutes,this.plannedSeconds=e.minutes===null?null:Math.max(60,Math.round(e.minutes*60))):(this.plannedSeconds=e.seconds,this.plannedMinutes=e.seconds===null?null:Math.max(1,Math.round(e.seconds/60))),e?.intention!==void 0&&(this.intention=e.intention.trim()),e?.firstStep!==void 0&&(this.firstStep=e.firstStep.trim()),this.firstStepDone=!1,this.breakOffer=null,this.pendingCheckin=null,this.meetingNudge=null,this.tooMuchFlag=!1,this.tabSwitches=0,this.lastHiddenAt=0,this.earRestActive=!1,this.earRestRemainingFloat=0,this.focusedSecondsFloat=0,this.flowSecondsFloat=0,this.lastBreakOfferAtSec=0,this.tuningOverridden=!1;let t=++this.switchToken,n=this.worldId;try{if(await this.audio.prepareWorld(n),t!==this.switchToken)return;this.activeArm=this.prefs.personal_tuning?de(this.learner,this.prefs.speech_shield):null,this.applyAudioParams(this.activeArm),this.prefs.mode===`classic`&&this.plannedSeconds!==null?this.audio.startWork(this.plannedSeconds):this.audio.startAdaptiveWork(),this.audio.setTransport(`running`),this.prefs.start_ritual&&this.audio.triggerStartRitual(this.prefs.exhale_cue),this.stage=`work`,this.paused=!1,this.sessionStartMs=Date.now(),this.lastTickMs=performance.now(),this.activeSessionId=Date.now(),this.updateMediaSession(),this.emit()}catch(e){this.errorMessage=e instanceof Error?e.message:`Unable to start audio engine.`,this.emit()}}togglePause(){this.stage!==`ready`&&(this.paused=!this.paused,this.audio.setTransport(this.paused?`paused`:`running`),this.lastTickMs=performance.now(),this.updateMediaSession(),this.emit())}async switchWorldLive(e){if(e!==this.worldId&&(this.worldId=e,this.prefs={...this.prefs,last_world:e},this.store.savePreferences(this.prefs),this.emit(),this.stage===`work`)){let t=++this.switchToken;try{if(await this.audio.swapWork(e),t!==this.switchToken)return;this.applyAudioParams(this.activeArm),this.updateMediaSession();let n=this.catalog.find(t=>t.id===e)?.name??e;this.flashStatus(`Crossfading into ${n}`)}catch(e){this.errorMessage=e instanceof Error?e.message:`Failed to switch soundscape.`,this.emit()}}}setAutoLearn(e){this.prefs={...this.prefs,personal_tuning:e},this.store.savePreferences(this.prefs),this.tuningOverridden=!1,e?(this.visitMeta.autolearn_nudge_dismissed||(this.visitMeta={...this.visitMeta,autolearn_nudge_dismissed:!0},this.store.saveVisitMeta(this.visitMeta)),this.activeArm=this.stage===`work`?de(this.learner,this.prefs.speech_shield):null,this.stage===`work`&&this.applyAudioParams(this.activeArm),this.flashStatus(`Auto-learn on — tuning oscillations over your upcoming blocks`)):(this.activeArm=null,(this.stage===`work`||this.previewWorldId!==null)&&this.applyAudioParams(null),this.flashStatus(`Auto-learn off — manual oscillation control active`)),this.emit()}selectManualOscillation(e){let t=this.prefs.personal_tuning;this.prefs={...this.prefs,focus_intensity:e,personal_tuning:!1},this.store.savePreferences(this.prefs),this.activeArm=null,this.tuningOverridden=!1,(this.stage===`work`||this.previewWorldId!==null)&&(this.applyAudioParams(null),this.previewWorldId!==null&&this.audio.setOnRampMinutes(0)),t?this.flashStatus(`Switched to manual oscillation level`):this.emit()}dismissAutoLearnBanner(){this.visitMeta={...this.visitMeta,autolearn_nudge_dismissed:!0},this.store.saveVisitMeta(this.visitMeta),this.emit()}overridePersonalTuning(){this.setAutoLearn(!1)}startEarRest(){this.stage===`work`&&(this.earRestActive=!0,this.earRestRemainingFloat=180,this.breakOffer=null,this.audio.startEarRest(this.prefs.ear_rest_bed),this.store.recordEarRest(),this.flashStatus(`Resting ears for 3 minutes — your timer stays running`),this.emit())}reportFeedback(e){if(this.stage===`work`)switch(e){case`in_the_zone`:this.audio.setAdaptiveSound(1,2,`hold`,0),this.flashStatus(`Holding steady — keeping this exact balance`);break;case`drifting`:this.audio.triggerMrt(`pulse_boost`,180),this.flashStatus(`Gentle 3-minute focus pulse boost + scene refresh`);break;case`tired`:this.breakOffer={id:this.offerCounter++,reason:`fatigue`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`Feeling low energy — take a quick reset?`,detail:`A 5-minute guided break restores alertness faster than pushing through.`},this.audio.setAdaptiveSound(.7,1,`slow`,-1.5),this.emit();break;case`too_much`:this.tooMuchFlag=!0,this.audio.setAdaptiveSound(.55,1,`deliberate_calm`,-2.5),this.prefs.focus_intensity===`strong`?this.updatePreferences({focus_intensity:`medium`}):this.prefs.focus_intensity===`medium`&&this.updatePreferences({focus_intensity:`weak`}),this.flashStatus(`Dialed back — softer energy and lighter texture`);break;case`too_little`:this.audio.triggerMrt(`energy_lift`,180),this.audio.setAdaptiveSound(1.35,3,`deliberate_pulse`,.8),this.flashStatus(`Lifting drive — fuller rhythm and forward momentum`)}}nextBreakMinutes(){return this.blocksSinceLong>=2?20:5}takeBreakNow(){this.stage===`work`&&this.finishWorkBlock(!0,!0)}endSessionNow(){this.stage===`break`?this.completeBreak(!0):this.stage===`work`&&this.finishWorkBlock(!1,!1)}finishWorkBlock(e,t){let n=Math.round(this.focusedSecondsFloat),r=this.plannedSeconds??(this.plannedMinutes?this.plannedMinutes*60:1500),i=t||n>=Math.min(720,r*.5),a=this.activeSessionId??Date.now();if(n>=60){let t={id:a,date:D(new Date(this.sessionStartMs||Date.now())),started_at:this.sessionStartMs||Date.now(),hour:new Date(this.sessionStartMs||Date.now()).getHours(),world:this.worldId,goal:this.prefs.mental_goal,mode:this.prefs.mode,planned_minutes:this.prefs.mode===`classic`?this.plannedMinutes:null,focused_seconds:n,completed:i,intention:this.intention,rating:null,arm_id:this.activeArm&&!this.tuningOverridden?this.activeArm.arm.id:null,score:null,too_much:this.tooMuchFlag,flow_seconds:Math.round(this.flowSecondsFloat),tab_switches:this.tabSwitches};this.sessions=[...this.sessions,t],this.store.saveSessions(this.sessions),i&&(this.blocksSinceLong=(this.blocksSinceLong+1)%3,this.store.saveBlocksSinceLong(this.blocksSinceLong)),n>=180&&(this.pendingCheckin={epoch:this.checkinEpoch++,sessionId:a,focused_minutes:Math.max(1,Math.round(n/60)),going_to_break:e,blinded:!(!this.activeArm?.blinded||this.tuningOverridden),existing_next_step:this.resumeNote})}if(this.breakOffer=null,this.earRestActive=!1,this.earLoadSecondsFloat=0,e){let e=this.nextBreakMinutes();this.isLongBreak=e>=20,this.breakTotalSeconds=e*60,this.breakRemainingFloat=e*60,this.breakPhase=`release`,this.breakReturnCued=!1,this.stage=`break`,this.paused=!1;let t={id:Date.now(),date:D(),started_at:Date.now(),planned_minutes:e,taken:!1,skipped:!1,extended_minutes:0};this.activeBreakRecordId=t.id,this.breaks=[...this.breaks,t],this.store.saveBreaks(this.breaks),this.audio.startBreak(this.prefs.mode===`adaptive`,this.prefs.silent_breaks,this.breakTotalSeconds),this.audio.setTransport(`running`),this.notify(this.isLongBreak?`Long recharge break`:`Time for a break`,`Step away for ${e} minutes — 4s inhale, 6s exhale.`)}else this.stage=`ready`,this.paused=!1,this.audio.stop();this.updateMediaSession(),this.emit()}extendBreak(e=5){this.stage===`break`&&(this.breakTotalSeconds+=e*60,this.breakRemainingFloat+=e*60,this.breakReturnCued=!1,this.activeBreakRecordId!==null&&(this.breaks=this.breaks.map(t=>t.id===this.activeBreakRecordId?{...t,extended_minutes:t.extended_minutes+e}:t),this.store.saveBreaks(this.breaks)),this.flashStatus(`Extended break by ${e} minutes`),this.emit())}skipBreak(){this.stage===`break`&&this.completeBreak(!0)}completeBreak(e){this.activeBreakRecordId!==null&&(this.breaks=this.breaks.map(t=>t.id===this.activeBreakRecordId?{...t,taken:!e,skipped:e}:t),this.store.saveBreaks(this.breaks),this.activeBreakRecordId=null),this.stage=`ready`,this.paused=!1,this.audio.stop(),e||(this.notify(`Break complete`,`Ready whenever you want to start your next focus block.`),this.flashStatus(`Break complete — ready for your next block`)),this.updateMediaSession(),this.emit()}submitCheckin(e,t){let n=this.pendingCheckin;if(this.pendingCheckin=null,t.trim()&&(this.resumeNote=t.trim(),this.store.saveResumeNote(this.resumeNote)),n){let t=this.sessions.findIndex(e=>e.id===n.sessionId);if(t>=0){let n=this.sessions[t],r=n.score;if(n.arm_id!==null&&e!==null){let t=Math.max(1,n.focused_seconds/60),{state:i,score:a}=pe(this.learner,n.arm_id,{rating:e,work_ratio:Math.min(1,n.flow_seconds/Math.max(1,n.focused_seconds)),diverting_switches_per_min:n.tab_switches/t,completed:n.completed,too_much:n.too_much,early_stop:!n.completed});this.learner=i,this.store.saveLearner(this.learner),r=a}let i={...n,rating:e,score:r};this.sessions=[...this.sessions.slice(0,t),i,...this.sessions.slice(t+1)],this.store.saveSessions(this.sessions)}}this.emit()}dismissBreakOffer(){this.breakOffer=null,this.emit()}dismissMeetingNudge(){this.meetingNudge=null,this.emit()}clearResumeNote(){this.resumeNote=``,this.store.saveResumeNote(``),this.emit()}addParkingItem(e){let t=e.trim();if(!t)return;let n={id:Date.now(),created_at:new Date().toISOString(),text:t,done:!1};this.parking=[n,...this.parking],this.store.saveParking(this.parking),this.flashStatus(`Parked for later — back to focus`),this.emit()}toggleParkingItem(e){this.parking=this.parking.map(t=>t.id===e?{...t,done:!t.done}:t),this.store.saveParking(this.parking),this.emit()}deleteParkingItem(e){this.parking=this.parking.filter(t=>t.id!==e),this.store.saveParking(this.parking),this.emit()}importIcsFile(e,t){this.calendarText=e,this.calendarName=t,this.store.saveCalendar(e,t),this.calendar=y(e,t),this.flashStatus(`Loaded ${this.calendar.today_events.length} event${this.calendar.today_events.length===1?``:`s`} for today`),this.emit()}clearCalendar(){this.calendarText=null,this.calendarName=null,this.store.saveCalendar(null,null),this.calendar=y(null,null),this.meetingNudge=null,this.emit()}saveAsrsAnswers(e){this.updatePreferences({asrs_answers:e}),this.learner=se(this.learner,e),this.store.saveLearner(this.learner),this.flashStatus(e?`Focus check saved — tuning prior updated`:`Focus check cleared`),this.emit()}resetLearner(){this.learner=oe(this.prefs.asrs_answers),this.store.saveLearner(this.learner),this.flashStatus(`Personal focus calibration reset`),this.emit()}async requestNotifications(){if(!(`Notification`in window)){this.flashStatus(`Browser notifications are not supported here`);return}let e=await Notification.requestPermission()===`granted`;this.updatePreferences({notifications_enabled:e}),this.flashStatus(e?`Gentle break notifications enabled`:`Notification permission declined`)}updatePreferences(e){if(this.prefs={...this.prefs,...e},this.store.savePreferences(this.prefs),e.theme!==void 0&&this.applyTheme(),this.stage===`work`||this.previewWorldId!==null){let e=this.stage===`work`?this.activeArm:null;this.applyAudioParams(e),this.previewWorldId!==null&&this.audio.setOnRampMinutes(0)}else this.stage===`break`&&this.audio.setVolume(this.prefs.volume);this.emit()}applyTheme(){let e=document.documentElement;this.prefs.theme===`dark`?e.dataset.theme=`dark`:this.prefs.theme===`light`?e.dataset.theme=`light`:delete e.dataset.theme}notify(e,t){if(this.prefs.notifications_enabled&&`Notification`in window&&Notification.permission===`granted`)try{new Notification(e,{body:t,silent:!0})}catch{}}updateMediaSession(){if(!(`mediaSession`in navigator))return;let e=navigator.mediaSession;if(this.stage===`ready`){e.playbackState=`none`;return}let t=this.stage===`break`?`Break Air`:this.catalog.find(e=>e.id===this.worldId)?.name??this.worldId;try{e.metadata=new MediaMetadata({title:this.intention||(this.stage===`break`?`Guided Recovery Break`:`Deep Focus Session`),artist:`Sonoscape · ${t}`,album:`Sonoscape Focus Audio`}),e.playbackState=this.paused?`paused`:`playing`,e.setActionHandler(`play`,()=>{this.paused&&this.togglePause()}),e.setActionHandler(`pause`,()=>{this.paused||this.togglePause()}),e.setActionHandler(`stop`,()=>this.endSessionNow()),e.setActionHandler(`nexttrack`,()=>{if(this.stage!==`work`)return;let e=this.catalog.filter(e=>e.category!==`break`);if(e.length<2)return;let t=e[(e.findIndex(e=>e.id===this.worldId)+1)%e.length];this.switchWorldLive(t.id)})}catch{}}},O=[{id:`deep_focus`,label:`Focus`,band:`15–16 Hz Beta`,hint:`Steady rhythmic drive & beta phase-locking for deep analytical work.`},{id:`study`,label:`Study`,band:`11–12 Hz Alpha`,hint:`Calm alpha focus with melody pulled -16 dB & speech-band masking so reading stays clear.`},{id:`creative`,label:`Create`,band:`8–9 Hz Alpha-Theta`,hint:`Looser harmonic motion and melodic blooms for open ideation.`},{id:`wind_down`,label:`Unwind`,band:`5–6 Hz Theta`,hint:`Slower theta rhythm and warmer tilt for decompression.`}],Te=[{id:`off`,label:`Off`},{id:`weak`,label:`Light`},{id:`medium`,label:`Medium`},{id:`strong`,label:`Strong`}],Ee=[0,3,5,8],De=[{id:`off`,label:`None`},{id:`rain`,label:`Rain`},{id:`brown`,label:`Brown`},{id:`vinyl`,label:`Vinyl`}],Oe=[{id:`all`,label:`All`},{id:`house`,label:`House`},{id:`synth`,label:`Synth`},{id:`keys`,label:`Keys`},{id:`acoustic`,label:`Acoustic`},{id:`ambient`,label:`Ambient`}],ke={dub_coast:`house`,velvet_house:`house`,micro_pulse:`house`,warm_synth:`synth`,kinetic_flow:`synth`,orbital_glass:`synth`,midnight_study:`keys`,tape_loft:`keys`,kyoto_felt:`keys`,ignition_pulse:`acoustic`,cedar_guitar:`acoustic`,calm_horizon:`acoustic`,rain_room:`ambient`,deep_brown:`ambient`,ember_cabin:`ambient`},Ae={dub_coast:`Deep dub · 122 BPM`,velvet_house:`Rhodes house · 120 BPM`,micro_pulse:`Microhouse · 124 BPM`,warm_synth:`Analog pad · 70 BPM`,kinetic_flow:`Electronica · 112 BPM`,orbital_glass:`Glass & synth · 68 BPM`,midnight_study:`Felt Rhodes · 80 BPM`,tape_loft:`Lo-fi keys · 76 BPM`,kyoto_felt:`Felt piano · 72 BPM`,ignition_pulse:`Marimba · 80 BPM`,cedar_guitar:`Acoustic guitar · 78 BPM`,calm_horizon:`Bowed cello`,rain_room:`Window rain`,deep_brown:`Velvet noise`,ember_cabin:`Hearth fire`},k={deep_focus:`15.5 Hz`,study:`11.2 Hz`,creative:`8.6 Hz`,wind_down:`6.2 Hz`},A={off:0,weak:35,medium:65,strong:100},j=new we,M=null,N=`all`,P=!1,F=!1,I=``,L=[!1,!1,!1],R=null,z=!1,B=!1,je=``,Me=``,V=0,H=``,Ne=``,Pe=``,Fe=``,Ie=``,U=document.getElementById(`deck-root`),W=document.getElementById(`drawer-root`),Le=document.getElementById(`modal-root`),Re=document.getElementById(`toast-root`),ze=document.getElementById(`break-root`),Be=document.getElementById(`status-led`),Ve=document.getElementById(`mix-active-dot`),He=document.getElementById(`parking-count`),G=document.getElementById(`ambient-bg`);function K(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function q(e){let t=Math.max(0,Math.floor(e)),n=Math.floor(t/3600),r=Math.floor(t%3600/60),i=t%60;return n>0?`${n}:${String(r).padStart(2,`0`)}:${String(i).padStart(2,`0`)}`:`${String(r).padStart(2,`0`)}:${String(i).padStart(2,`0`)}`}function J(e){if(e<60)return`${e}m`;let t=Math.floor(e/60),n=e%60;return n===0?`${t}h`:`${t}h ${n}m`}function Ue(e){let t=Math.max(0,Math.round(e));return t%60==0?J(Math.round(t/60)):q(t)}function Y(e){let t=e.trim().toLowerCase();if(!t||t===`0`||t===`0:00`||t===`00:00`||t===`flow`||t===`off`||t===`none`||t===`inf`||t===`∞`)return{kind:`flow`};if(/^\d{1,3}:\d{1,2}(:\d{1,2})?$/.test(t)){let e=t.split(`:`).map(e=>Number(e));if(e.some(e=>!Number.isFinite(e)))return null;let n=e.length===3?e[0]*3600+e[1]*60+e[2]:e[0]*60+e[1];return n<=0?{kind:`flow`}:{kind:`seconds`,seconds:n}}if(/[hms]/.test(t)){let e=/(\d+(?:\.\d+)?)\s*([hms])/g,n=0,r=!1,i=t;for(let a of t.matchAll(e)){r=!0;let e=Number(a[1]),t=a[2];if(!Number.isFinite(e))return null;n+=t===`h`?e*3600:t===`m`?e*60:e,i=i.replace(a[0],``)}return r&&i.replace(/[\s,]+/g,``)===``?n<=0?{kind:`flow`}:{kind:`seconds`,seconds:Math.round(n)}:null}if(/^\d+(?:\.\d+)?$/.test(t)){let e=Number(t);return Number.isFinite(e)?e<=0?{kind:`flow`}:{kind:`seconds`,seconds:Math.round(e*60)}:null}return null}function We(e,t,n,r){let i=Y(e),a=i&&i.kind===`seconds`?i.seconds:n,o=Math.max(r?0:60,Math.min(43200,a+t));return o===0?`00:00`:q(o)}function X(e,t){return e.catalog.find(e=>e.id===t)?.name??t}function Ge(e){let t=X(e,e.worldId).toUpperCase();if(e.loadingWorldId)return`LOADING · ${X(e,e.loadingWorldId).toUpperCase()} · ${e.loadingPct}%`;if(e.stage===`ready`){let n=k[e.prefs.mental_goal];return`STANDBY · ${t} · ${e.prefs.focus_intensity===`off`?`STEADY`:`${n} ${e.prefs.mental_goal===`deep_focus`?`BETA`:e.prefs.mental_goal===`study`?`ALPHA`:e.prefs.mental_goal===`creative`?`ALPHA-THETA`:`THETA`}`}`}if(e.paused)return`PAUSED · ${t}`;if(e.earRestActive)return`EAR REST · ${q(e.earRestRemainingSeconds)} LEFT`;if(e.blindedArm?.blinded&&!e.tuningOverridden)return`A/B CALIBRATION · ${t}`;let n=e.telemetry;if(n.onRampActive&&n.targetHz>0)return`RAMPING ${n.currentHz.toFixed(1)} → ${n.targetHz.toFixed(1)} HZ · ${q(n.onRampRemainingSecs)}`;if(n.currentHz>.2){let e=n.currentHz>=13?`BETA`:n.currentHz>=9.5?`ALPHA`:n.currentHz>=7.5?`ALPHA-THETA`:`THETA`;return`${n.currentHz.toFixed(1)} HZ ${e} · ${t}`}return`STEADY BED · ${t}`}function Ke(e){let t=e.insights.proof;if(e.prefs.personal_tuning)return e.blindedArm?.blinded&&!e.tuningOverridden?`AUTO · LEARNING ${t.scored_blocks}/${t.abba_target}`:t.scored_blocks<t.abba_target?`AUTO · ${t.scored_blocks}/${t.abba_target} BLOCKS`:t.best_arm_label?`AUTO · ${t.best_arm_label.toUpperCase()}`:`AUTO · ACTIVE`;let n=A[e.prefs.focus_intensity];if(n===0)return`0% · OFF`;let r=e.telemetry;if(e.stage===`work`&&!e.paused){if(r.onRampActive&&r.targetHz>0)return`${n}% · ${r.currentHz.toFixed(1)} → ${r.targetHz.toFixed(1)} HZ`;if(r.currentHz>.2)return`${n}% · ${r.currentHz.toFixed(1)} HZ`}return`${n}% · ${k[e.prefs.mental_goal].toUpperCase()}`}function qe(e){return e.prefs.personal_tuning?58:A[e.prefs.focus_intensity]}function Z(e){return e.stage===`work`?e.remainingSeconds===null?e.elapsedSeconds:e.remainingSeconds:e.prefs.mode===`classic`&&e.plannedSeconds!==null?e.plannedSeconds:0}function Je(e){let t=e.catalog.filter(e=>e.category!==`break`),n=e.prefs.mode===`classic`?e.plannedSeconds:null,r=n===null||n===1500||n===2700||n===3600,i=e.stage===`work`&&!e.paused,a=e.loadingWorldId!==null,o=e.calendar,s=o.suggested_fit_minutes,c=i?`<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="3.5" height="12" rx="0.5"/><rect x="10.5" y="3" width="3.5" height="12" rx="0.5"/></svg>`:`<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M5 3.2v11.6L14.6 9 5 3.2z"/></svg>`;return`
    <section class="deck" aria-label="Focus audio player">
      <div class="deck-head">
        <div class="readout">
          <div class="clock-slot">
            ${z?`<input
                    type="text"
                    class="clock clock-input num"
                    id="deck-clock-input"
                    value="${K(je)}"
                    placeholder="25:00"
                    maxlength="12"
                    autocomplete="off"
                    spellcheck="false"
                    aria-label="Edit session timer (e.g. 35, 12:30, 1h30m, or flow)"
                  />`:`<button
                    type="button"
                    class="clock clock-btn num"
                    id="deck-clock"
                    title="Click to edit timer"
                    aria-label="Session timer ${q(Z(e))} — click to edit"
                  ><span id="deck-clock-text">${q(Z(e))}</span><span class="clock-edit-cue" aria-hidden="true">edit</span></button>`}
          </div>
          <div class="telemetry-line" id="deck-telemetry">${K(z?`ENTER TO SET · ↑↓ ±1M · E.G. 35, 12:30, 1H30M, FLOW`:Ge(e))}</div>
        </div>

        <div class="transport">
          ${e.stage===`work`?`<div class="transport-aux">
                  <button type="button" class="text-action" id="deck-break-btn">Break</button>
                  <button type="button" class="text-action" id="deck-ear-btn" ${e.earRestActive?`disabled`:``}>${e.earRestActive?`Resting`:`Rest ears`}</button>
                  <button type="button" class="text-action is-danger" id="deck-stop-btn">Stop</button>
                </div>`:``}
          <button
            type="button"
            class="play-disc"
            id="deck-play-btn"
            aria-label="${i?`Pause focus audio`:`Play focus audio`}"
            title="${i?`Pause (Space)`:`Start focus audio`}"
            ${a?`disabled`:``}
          >
            ${c}
          </button>
        </div>
      </div>

      <div class="meta-strip">
        <input
          type="text"
          class="ghost-input"
          id="deck-intention"
          placeholder="Working on..."
          value="${K(I)}"
          maxlength="120"
          aria-label="Current focus intention"
        />

        <div class="duration-tabs" role="group" aria-label="Session length">
          <button type="button" class="dur-tab" data-dur="flow" aria-pressed="${n===null}">Flow</button>
          <button type="button" class="dur-tab num" data-dur="25" aria-pressed="${n===1500}">25m</button>
          <button type="button" class="dur-tab num" data-dur="45" aria-pressed="${n===2700}">45m</button>
          <button type="button" class="dur-tab num" data-dur="60" aria-pressed="${n===3600}">60m</button>
          ${!r&&n!==null?`<button type="button" class="dur-tab num" id="dur-custom-btn" aria-pressed="true" title="Click to edit custom duration">${K(Ue(n))}</button>`:``}
        </div>
      </div>

      ${e.showAutoLearnBanner?`<div class="autolearn-banner" role="region" aria-label="Auto-Learn suggestion">
              <div class="autolearn-banner-text">
                <span class="autolearn-dot" aria-hidden="true"></span>
                <span>Want Sonoscape to learn your focus? Enable Auto-Learn to adapt oscillations automatically.</span>
              </div>
              <div class="autolearn-banner-actions">
                <button type="button" class="flat-btn is-solid is-compact" id="banner-auto-on">Enable Auto-Learn</button>
                <button type="button" class="text-action" id="banner-auto-dismiss">Later</button>
              </div>
            </div>`:``}

      ${o.enabled&&(o.in_event_now||o.next_event)?`<div class="context-line">
              <span>${o.in_event_now?`Now: ${K(o.in_event_now)}`:`Next: ${K(o.next_event.summary)} at ${K(o.next_event.start_label)} (${o.next_event.minutes_until}m)`}</span>
              ${s?`<button type="button" class="text-action" id="fit-cal-btn">Fit ${s}m</button>`:``}
            </div>`:e.resumeNote&&e.stage===`ready`?`<div class="context-line">
                <span>Next step: ${K(e.resumeNote)}</span>
                <div style="display:flex;gap:10px">
                  <button type="button" class="text-action" id="use-resume-btn">Use</button>
                  <button type="button" class="text-action" id="clear-resume-btn">Clear</button>
                </div>
              </div>`:``}

      <div class="filter-strip" role="tablist" aria-label="Soundscape category">
        ${Oe.map(e=>{let n=e.id===`all`?t.length:t.filter(t=>(t.category===`house`?`house`:ke[t.id]??`synth`)===e.id).length;return`<button type="button" class="filter-tab" role="tab" data-filter="${e.id}" aria-selected="${N===e.id}"><span>${e.label}</span><span class="filter-count num">${n}</span></button>`}).join(``)}
      </div>

      <div class="matrix" role="radiogroup" aria-label="Soundscapes">
        ${t.filter(e=>N===`all`||(e.category===`house`?`house`:ke[e.id]??`synth`)===N).map(t=>Ye(t,e)).join(``)}
      </div>

      <div class="console-strip">
        <div class="mode-tabs" role="group" aria-label="Focus mode">
          ${O.map(t=>`
              <button type="button" class="mode-tab" data-goal="${t.id}" aria-pressed="${e.prefs.mental_goal===t.id}">
                <strong>${t.label}</strong>
                <span>${k[t.id]}</span>
              </button>
            `).join(``)}
        </div>

        <div class="fader-group">
          <span class="fader-label">Vol</span>
          <input
            type="range"
            class="fader"
            id="deck-volume"
            min="0"
            max="1"
            step="0.01"
            value="${e.prefs.volume}"
            style="--p:${Math.round(e.prefs.volume*100)}%"
            aria-label="Master volume"
          />
          <span class="fader-val num" id="deck-vol-val">${Math.round(e.prefs.volume*100)}%</span>
        </div>
      </div>

      <div class="osc-strip" aria-label="Focus oscillations">
        <div class="osc-meta">
          <span class="fader-label">Oscillations</span>
          <span class="osc-bar" aria-hidden="true"><i id="deck-osc-fill" class="${e.prefs.personal_tuning?`is-auto`:``}" style="width:${qe(e)}%"></i></span>
          <span class="osc-readout num" id="deck-osc-val">${K(Ke(e))}</span>
        </div>

        <div class="osc-controls">
          <div class="osc-levels ${e.prefs.personal_tuning?`is-auto-managed`:``}" role="group" aria-label="Oscillation amount">
            ${Te.map(t=>`<button type="button" class="osc-lvl" data-deck-pulse="${t.id}" aria-pressed="${!e.prefs.personal_tuning&&e.prefs.focus_intensity===t.id}" title="${e.prefs.personal_tuning?`Switch to manual ${t.label} (${A[t.id]}%)`:`${t.label} (${A[t.id]}%)`}">${t.label}</button>`).join(``)}
          </div>
          <button
            type="button"
            class="osc-auto-btn ${e.prefs.personal_tuning?`is-on`:``}"
            id="deck-auto-btn"
            aria-pressed="${e.prefs.personal_tuning}"
            title="${e.prefs.personal_tuning?`Undo auto-learn and pick oscillation amount manually`:`Auto-learn your best focus oscillation depth`}"
          >${e.prefs.personal_tuning?`Auto · Undo`:`Auto-Learn`}</button>
        </div>
      </div>

      ${e.prefs.preflight_check&&e.stage===`ready`?`<div class="preflight-inline">
              <span class="sec-label">Pre-flight</span>
              <label><input type="checkbox" data-pf="0" ${L[0]?`checked`:``} /> Phone away</label>
              <label><input type="checkbox" data-pf="1" ${L[1]?`checked`:``} /> Muted</label>
              <label><input type="checkbox" data-pf="2" ${L[2]?`checked`:``} /> Water</label>
            </div>`:``}
    </section>
  `}function Ye(e,t){let n=t.worldId===e.id,r=n&&t.stage===`work`&&!t.paused,i=t.loadingWorldId===e.id,a=Ae[e.id]??(e.bpm>0?`${Math.round(e.bpm)} BPM`:`Ambient`);return`
    <button
      type="button"
      class="world-cell ${n?`is-selected`:``} ${r?`is-playing`:``}"
      data-world="${K(e.id)}"
      role="radio"
      aria-checked="${n}"
    >
      <div class="cell-top">
        <span class="cell-name">${K(e.name)}</span>
        <span class="cell-ind">
          ${i?`<span class="cell-pct num" data-cell-pct="${K(e.id)}">${t.loadingPct}%</span>`:r?`<span class="eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>`:n?`<span class="cell-dot" aria-hidden="true"></span>`:``}
        </span>
      </div>
      <div class="cell-foot">
        <span class="cell-sub">${K(a)}</span>
        ${e.category===`house`?`<span class="cell-tag">HOUSE</span>`:``}
      </div>
    </button>
  `}function Xe(e){let t=e.prefs,n=!(!e.blindedArm?.blinded||e.tuningOverridden),r=Math.min(100,Math.round(e.earLoadMinutes/50*100));return`
    <div>
      <div class="sec-head">
        <span class="sec-label">Neural Pulse</span>
        <span class="subtle mono" style="font-size:10.5px">${K((O.find(e=>e.id===t.mental_goal)??O[0]).band)}</span>
      </div>
      ${t.personal_tuning?`<div class="srow" style="padding-top:0">
              <div class="srow-text">
                <strong>${n?`Auto-Learn calibrating`:`Auto-Learn active`}</strong>
                <span>${n?`Oscillation depth hidden during this block to measure objective focus lift.`:`Sonoscape adapts focus oscillations automatically across sessions.`}</span>
              </div>
              <button type="button" class="flat-btn" id="override-ab-btn">Undo Auto</button>
            </div>`:`<div class="hseg">
              ${Te.map(e=>`<button type="button" data-pulse="${e.id}" aria-pressed="${t.focus_intensity===e.id}">${e.label}</button>`).join(``)}
            </div>`}
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">ISO Warm-Up Ramp</span>
        <span class="subtle" style="font-size:11.5px">Alpha → target band</span>
      </div>
      <div class="hseg">
        ${Ee.map(e=>`<button type="button" data-warmup="${e}" aria-pressed="${t.on_ramp_minutes===e}">${e===0?`Instant`:`${e}m`}</button>`).join(``)}
      </div>
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">Background Layer</span>
        <span class="subtle num" id="mix-underlay-val" style="font-size:11.5px">${t.underlay_style===`off`?`Off`:`${Math.round(t.underlay_level*100)}%`}</span>
      </div>
      <div class="hseg">
        ${De.map(e=>`<button type="button" data-underlay="${e.id}" aria-pressed="${t.underlay_style===e.id}">${e.label}</button>`).join(``)}
      </div>
      ${t.underlay_style===`off`?``:`<input type="range" class="fader" id="mix-underlay-lvl" min="0.05" max="0.85" step="0.02" value="${t.underlay_level}" style="--p:${Math.round((t.underlay_level-.05)/.8*100)}%;margin-top:10px" aria-label="Background layer level" />`}
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">Tone Balance</span>
        <span class="subtle" id="mix-tone-val" style="font-size:11.5px">${t.tone_warmth<-.15?`Warm`:t.tone_warmth>.15?`Crisp`:`Neutral`}</span>
      </div>
      <input type="range" class="fader is-centered" id="mix-tone" min="-1" max="1" step="0.05" value="${t.tone_warmth}" aria-label="Tone balance" />
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3)">
        <span>Warm</span><span>Neutral</span><span>Crisp</span>
      </div>
    </div>

    ${n?``:`<div class="srow" style="border-top:1px solid var(--rule);padding-top:14px">
            <div class="srow-text">
              <strong>Chatter Shield</strong>
              <span>Soft 500–2500 Hz speech masking for cafes or offices</span>
            </div>
            <label class="toggle">
              <input type="checkbox" id="mix-shield" ${t.speech_shield?`checked`:``} />
              <span></span>
            </label>
          </div>`}

    ${e.stage===`work`?`<div>
            <div class="sec-head"><span class="sec-label">Live Steering</span></div>
            <div class="chip-grid">
              <button type="button" class="flat-btn" data-fb="in_the_zone">In flow</button>
              <button type="button" class="flat-btn" data-fb="drifting">Drifting</button>
              <button type="button" class="flat-btn" data-fb="tired">Tired</button>
              <button type="button" class="flat-btn" data-fb="too_much">Lighter</button>
              <button type="button" class="flat-btn" data-fb="too_little">Fuller</button>
            </div>
          </div>

          <div>
            <div class="sec-head">
              <span class="sec-label">Ear Load</span>
              <span class="subtle num" id="mix-ear-label" style="font-size:11.5px">${e.earLoadMinutes} / 50 min</span>
            </div>
            <div class="meter"><div id="mix-ear-bar" style="width:${r}%"></div></div>
          </div>`:``}
  `}function Ze(e){let{today:t,insights:n}=e,r=Math.max(30,...n.days.map(e=>e.focused_minutes)),i=n.proof,a=n.rhythm;return`
    <div class="stat-strip">
      <div class="stat-cell"><span class="stat-num num">${J(t.focusedMinutes)}</span><span class="stat-lbl">Today</span></div>
      <div class="stat-cell"><span class="stat-num num">${t.completedBlocks}</span><span class="stat-lbl">Blocks</span></div>
      <div class="stat-cell"><span class="stat-num num">${t.breaksTaken}</span><span class="stat-lbl">Breaks</span></div>
      <div class="stat-cell"><span class="stat-num num">${J(n.week_focused_minutes)}</span><span class="stat-lbl">7-day</span></div>
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">Last 7 Days</span>
        <span class="subtle num" style="font-size:11px">${n.week_sessions} blocks</span>
      </div>
      <div class="bars-7">
        ${n.days.map((e,t)=>{let n=e.focused_minutes>0?Math.max(6,Math.round(e.focused_minutes/r*100)):0;return`
              <div class="bar-col ${t===6?`is-today`:``}">
                <span class="bar-v num">${e.focused_minutes>0?`${e.focused_minutes}`:``}</span>
                <div class="bar-track"><div class="bar-fill" style="height:${n}%"></div></div>
                <span class="bar-d">${K(e.label.slice(0,3))}</span>
              </div>
            `}).join(``)}
      </div>
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">Personal Tuning</span>
        <span class="subtle num" style="font-size:11px">${i.scored_blocks}/${i.lock_target} blocks</span>
      </div>
      <p class="muted" style="font-size:12.5px;line-height:1.5">${K(i.verdict)}</p>
      <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">
        <span class="subtle" style="font-size:11.5px">${a.peak_period?`Peak: ${a.peak_period}`:`Mapping peak hours`}</span>
        <button type="button" class="text-action" id="reset-learner-btn">Reset</button>
      </div>
    </div>

    ${t.todaySessions.length>0?`<div>
            <div class="sec-head"><span class="sec-label">Today's Sessions</span></div>
            ${t.todaySessions.slice(0,10).map(t=>{let n=new Date(t.started_at).toLocaleTimeString([],{hour:`numeric`,minute:`2-digit`});return`
                  <div class="mini-list-row">
                    <div>
                      <strong>${K(t.intention||X(e,t.world))}</strong>
                      <div class="subtle" style="font-size:11.5px">${n} · ${K(X(e,t.world))}${t.rating?` · ${t.rating}`:``}</div>
                    </div>
                    <span class="num">${J(Math.max(1,Math.round(t.focused_seconds/60)))}</span>
                  </div>
                `}).join(``)}
          </div>`:``}

    <div style="border-top:1px solid var(--rule);padding-top:14px;display:grid;gap:10px">
      <span class="sec-label">Export Local Data</span>
      <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-2);cursor:pointer">
        <input type="checkbox" id="exp-int-cb" ${F?`checked`:``} />
        <span>Include intention text in JSON</span>
      </label>
      <div style="display:flex;gap:8px">
        <button type="button" class="flat-btn" id="exp-json-btn">Export JSON</button>
        <button type="button" class="flat-btn" id="exp-csv-btn">Export CSV</button>
      </div>
    </div>
  `}function Qe(e){return`
    <form id="parking-form" style="display:flex;gap:8px">
      <input type="text" class="flat-input" id="parking-input" placeholder="Park a stray thought (Enter)..." maxlength="160" autofocus />
      <button type="submit" class="flat-btn is-solid">Add</button>
    </form>

    <div>
      ${e.parking.length===0?`<p class="muted" style="font-size:12.5px">Press <span class="mono">J</span> anytime while focusing to drop distractions here and keep working.</p>`:e.parking.map(e=>`
                  <div class="mini-list-row">
                    <label style="display:flex;align-items:center;gap:9px;flex:1;min-width:0;cursor:pointer;${e.done?`text-decoration:line-through;opacity:0.5`:``}">
                      <input type="checkbox" data-toggle-park="${e.id}" ${e.done?`checked`:``} />
                      <span style="overflow:hidden;text-overflow:ellipsis">${K(e.text)}</span>
                    </label>
                    <button type="button" class="text-action" data-del-park="${e.id}" aria-label="Delete">×</button>
                  </div>
                `).join(``)}
    </div>
  `}function $e(e){let t=e.prefs,n=e.calendar,r=t.asrs_answers??[-1,-1,-1,-1,-1,-1];return`
    <div>
      <div class="sec-head"><span class="sec-label">Session &amp; Recovery</span></div>
      <div class="srow">
        <div class="srow-text"><strong>50-minute ear rests</strong><span>Suggest a 3-minute breather without stopping the clock</span></div>
        <label class="toggle"><input type="checkbox" data-pbool="ear_rests" ${t.ear_rests?`checked`:``} /><span></span></label>
      </div>
      <div class="srow">
        <div class="srow-text"><strong>Silent breaks</strong><span>Silence audio during breaks instead of meadow ambience</span></div>
        <label class="toggle"><input type="checkbox" data-pbool="silent_breaks" ${t.silent_breaks?`checked`:``} /><span></span></label>
      </div>
      <div class="srow">
        <div class="srow-text"><strong>Start chime</strong><span>Soft acoustic cue when beginning a block</span></div>
        <label class="toggle"><input type="checkbox" data-pbool="start_ritual" ${t.start_ritual?`checked`:``} /><span></span></label>
      </div>
      <div class="srow">
        <div class="srow-text"><strong>Circadian evening warmth</strong><span>Soften treble and beta pulse after ${t.evening_start_hour}:00</span></div>
        <label class="toggle"><input type="checkbox" data-pbool="circadian_evening" ${t.circadian_evening?`checked`:``} /><span></span></label>
      </div>
      <div class="srow">
        <div class="srow-text"><strong>Pre-flight strip</strong><span>Show 3 quick readiness checks before starting</span></div>
        <label class="toggle"><input type="checkbox" data-pbool="preflight_check" ${t.preflight_check?`checked`:``} /><span></span></label>
      </div>
    </div>

    <div>
      <div class="sec-head"><span class="sec-label">Personal A/B Calibration</span></div>
      <div class="srow">
        <div class="srow-text"><strong>Blinded pulse testing</strong><span>Randomly hides pulse on/off over 10 blocks to prove what works for you</span></div>
        <label class="toggle"><input type="checkbox" data-pbool="personal_tuning" ${t.personal_tuning?`checked`:``} /><span></span></label>
      </div>
      <details class="flat-details" id="asrs-details" ${P?`open`:``}>
        <summary>
          <span>WHO ASRS-6 focus profile</span>
          <span class="subtle" style="font-size:11.5px">${t.asrs_answers?`Saved`:`Optional`}</span>
        </summary>
        <div style="display:grid;gap:12px;padding-top:12px">
          ${ee.map((e,t)=>`
              <div style="display:grid;gap:6px">
                <span style="font-size:12px;color:var(--ink-2)">${t+1}. ${K(e)}</span>
                <div class="hseg">
                  ${te.map((e,n)=>`<button type="button" style="font-size:10.5px;padding:0 3px" data-asrs-q="${t}" data-asrs-v="${n}" aria-pressed="${r[t]===n}">${e.split(` `)[0]}</button>`).join(``)}
                </div>
              </div>
            `).join(``)}
          <div style="display:flex;justify-content:flex-end;gap:8px">
            ${t.asrs_answers?`<button type="button" class="text-action" id="clear-asrs-btn">Clear</button>`:``}
            <button type="button" class="flat-btn is-solid" id="save-asrs-btn">Save</button>
          </div>
        </div>
      </details>
    </div>

    <div>
      <div class="sec-head"><span class="sec-label">Offline Calendar (.ics)</span></div>
      <div class="srow" style="padding-top:0">
        <div class="srow-text">
          <strong>${n.enabled?K(n.source_name||`calendar.ics`):`No calendar loaded`}</strong>
          <span>${n.enabled?`${n.today_events.length} events today · parsed locally`:`Fit blocks before meetings without cloud access`}</span>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <label class="flat-btn" style="cursor:pointer">
            <span>${n.enabled?`Replace`:`Import`}</span>
            <input type="file" id="ics-input" accept=".ics,text/calendar" hidden />
          </label>
          ${n.enabled?`<button type="button" class="text-action" id="clear-ics-btn">Clear</button>`:``}
        </div>
      </div>
    </div>

    <div>
      <div class="sec-head"><span class="sec-label">Interface</span></div>
      <div class="srow" style="padding-top:0">
        <div class="srow-text"><strong>Theme</strong></div>
        <div class="hseg" style="width:186px">
          <button type="button" data-theme-set="system" aria-pressed="${t.theme===`system`}">Auto</button>
          <button type="button" data-theme-set="light" aria-pressed="${t.theme===`light`}">Light</button>
          <button type="button" data-theme-set="dark" aria-pressed="${t.theme===`dark`}">Dark</button>
        </div>
      </div>
      <div class="srow">
        <div class="srow-text"><strong>Break notifications</strong><span>Silent browser alert when a break begins or finishes</span></div>
        <button type="button" class="flat-btn" id="notif-btn">${t.notifications_enabled?`On`:`Enable`}</button>
      </div>
    </div>

    <div>
      <div class="sec-head"><span class="sec-label">Shortcuts</span></div>
      <div class="mini-list-row"><span>Play / Pause</span><span class="mono subtle">Space</span></div>
      <div class="mini-list-row"><span>Parking Lot</span><span class="mono subtle">J</span></div>
      <div class="mini-list-row"><span>Mix Drawer</span><span class="mono subtle">M</span></div>
      <div class="mini-list-row"><span>3-min Ear Rest</span><span class="mono subtle">R</span></div>
      <div class="mini-list-row"><span>Skip Break</span><span class="mono subtle">S</span></div>
    </div>
  `}function et(e){if(!M)return``;let t={mix:`Acoustic Mix`,today:`Today & Rhythm`,parking:`Parking Lot`,settings:`Settings`},n=M===`mix`?Xe(e):M===`today`?Ze(e):M===`parking`?Qe(e):$e(e);return`
    <div class="sheet-backdrop" id="sheet-backdrop">
      <aside class="sheet" role="dialog" aria-modal="true" aria-label="${t[M]}">
        <header class="sheet-head">
          <span class="sheet-title">${t[M]}</span>
          <button type="button" class="text-action mono" id="close-sheet-btn">ESC</button>
        </header>
        <div class="sheet-body">${n}</div>
      </aside>
    </div>
  `}function tt(e){let t=e.pendingCheckin;return t?`
    <div class="modal-wrap">
      <div class="modal-box" role="dialog" aria-modal="true" aria-label="Block check-in">
        <div class="sec-head" style="margin:0">
          <span class="sec-label">Block Complete · ${t.focused_minutes}m</span>
          <button type="button" class="text-action" id="skip-checkin-btn">Skip</button>
        </div>
        <strong style="font-size:15px;font-weight:550">How did that block feel?</strong>
        <input
          type="text"
          class="flat-input"
          id="checkin-next"
          placeholder="Optional: next step to pick up with..."
          value="${K(t.existing_next_step)}"
          maxlength="120"
        />
        <div class="hseg">
          <button type="button" data-rate="scattered">Scattered</button>
          <button type="button" data-rate="progress">Steady</button>
          <button type="button" data-rate="done">Locked in</button>
        </div>
      </div>
    </div>
  `:``}function nt(e){if(e.stage!==`break`)return``;let t=e.breakPhase,n=t===`release`?`Inhale 4 seconds, exhale 6 seconds.`:t===`deep_rest`?`Eyes off the screen. Let your mind wander.`:e.resumeNote?`Returning soon. Next: ${e.resumeNote}`:`Returning gently in a moment.`;return`
    <div class="break-screen" role="dialog" aria-modal="true" aria-label="Recovery break">
      <div class="break-ambient" aria-hidden="true">
        <span class="ambient-orb orb-a"></span>
        <span class="ambient-orb orb-b"></span>
        <span class="ambient-orb orb-c"></span>
      </div>
      <div class="break-inner">
        <div class="break-steps">
          <span class="${t===`release`?`is-on`:``}">1 Release</span>
          <span class="${t===`deep_rest`?`is-on`:``}">2 Deep Rest</span>
          <span class="${t===`reentry`?`is-on`:``}">3 Re-Entry</span>
        </div>

        <div class="breath-dial">
          <div class="breath-ring ${t===`release`?``:`is-calm`}"></div>
          ${B?`<input
                  type="text"
                  class="break-time break-clock-input num"
                  id="break-clock-input"
                  value="${K(Me)}"
                  maxlength="8"
                  autocomplete="off"
                  spellcheck="false"
                  aria-label="Edit break timer"
                />`:`<button
                  type="button"
                  class="break-time break-clock-btn num"
                  id="break-clock"
                  title="Click to edit break time"
                  aria-label="Break timer ${q(e.breakRemainingSeconds)} — click to edit"
                ><span id="break-clock-text">${q(e.breakRemainingSeconds)}</span></button>`}
        </div>

        <p style="font-size:14.5px;color:rgba(238,237,232,0.78)">${K(B?`Enter minutes or MM:SS — press Enter to update.`:n)}</p>

        <div class="break-actions">
          <button type="button" class="flat-btn" id="brk-ext">+5m</button>
          <button type="button" class="flat-btn" id="brk-pause">${e.paused?`Resume`:`Pause`}</button>
          <button type="button" class="text-action" style="color:rgba(238,237,232,0.68)" id="brk-skip">Skip (S)</button>
        </div>
      </div>
    </div>
  `}function rt(e){let t=[];if(e.errorMessage&&t.push(`<div class="toast-item is-error" role="alert"><strong>Audio error</strong><span class="muted">${K(e.errorMessage)}</span></div>`),e.meetingNudge){let n=e.meetingNudge;t.push(`
      <div class="toast-item">
        <strong>${K(n.summary)} in ${n.minutes_until}m</strong>
        <div style="display:flex;gap:8px">
          <button type="button" class="flat-btn is-solid" id="t-meet-end">Wrap up</button>
          <button type="button" class="text-action" id="t-meet-dis">Dismiss</button>
        </div>
      </div>
    `)}if(e.breakOffer){let n=e.breakOffer;t.push(`
      <div class="toast-item">
        <strong>${K(n.headline)}</strong>
        <span class="muted">${K(n.detail)}</span>
        <div style="display:flex;gap:8px">
          <button type="button" class="flat-btn is-solid" id="t-brk-go">${n.break_minutes}m break</button>
          ${n.can_rest_audio?`<button type="button" class="flat-btn" id="t-brk-ear">3m ear rest</button>`:``}
          <button type="button" class="text-action" id="t-brk-dis">Later</button>
        </div>
      </div>
    `)}return e.statusMessage&&t.push(`<div class="toast-item"><span>${K(e.statusMessage)}</span></div>`),t.join(``)}function it(e){let t=e.stage===`break`||e.earRestActive?`rest`:e.stage===`work`?e.paused?`paused`:`live`:`idle`;Be.dataset.state=t;let n=e.stage===`break`?`break_air`:e.worldId||`warm_synth`;document.documentElement.dataset.world!==n&&(document.documentElement.dataset.world=n),G.dataset.world=n,G.dataset.goal=e.prefs.mental_goal,G.dataset.state=t;let r=t===`live`?Math.min(1,e.telemetry.rms*7.5):0;V=V*.72+r*.28,G.style.setProperty(`--audio-energy`,V.toFixed(3)),Ve.hidden=!(e.prefs.speech_shield||e.prefs.underlay_style!==`off`);let i=e.parking.filter(e=>!e.done).length;if(He.hidden=i===0,He.textContent=String(i),document.querySelectorAll(`[data-drawer]`).forEach(e=>{e.setAttribute(`aria-expanded`,String(e.dataset.drawer===M))}),!z){let t=document.getElementById(`deck-clock-text`);t&&(t.textContent=q(Z(e)));let n=document.getElementById(`deck-telemetry`);n&&(n.textContent=Ge(e))}if(e.loadingWorldId){let t=document.querySelector(`[data-cell-pct="${e.loadingWorldId}"]`);t&&(t.textContent=`${e.loadingPct}%`)}if(!B){let t=document.getElementById(`break-clock-text`);t&&e.stage===`break`&&(t.textContent=q(e.breakRemainingSeconds))}let a=document.getElementById(`deck-osc-val`);a&&(a.textContent=Ke(e));let o=document.getElementById(`deck-osc-fill`);o&&(o.style.width=`${qe(e)}%`,o.classList.toggle(`is-auto`,e.prefs.personal_tuning));let s=document.getElementById(`mix-ear-label`);s&&(s.textContent=`${e.earLoadMinutes} / 50 min`);let c=document.getElementById(`mix-ear-bar`);c&&(c.style.width=`${Math.min(100,Math.round(e.earLoadMinutes/50*100))}%`)}function Q(e){e.stage!==`break`&&B&&(B=!1),it(e);let t=JSON.stringify([e.stage,e.paused,e.worldId,e.plannedSeconds,z,N,e.earRestActive,e.loadingWorldId,e.prefs.mode,e.prefs.mental_goal,e.prefs.focus_intensity,e.prefs.personal_tuning,e.showAutoLearnBanner,e.insights.proof.scored_blocks,!!e.blindedArm?.blinded,e.prefs.preflight_check,e.resumeNote,e.catalog.length,e.calendar.next_event?.id??null,e.calendar.suggested_fit_minutes]);t!==H&&(H=t,U.innerHTML=Je(e),dt(e));let n=JSON.stringify([M,e.stage,e.prefs,e.tuningOverridden,!!e.blindedArm?.blinded,e.parking,e.today.todaySessions.length,e.insights.proof.scored_blocks,e.calendar.source_name,P,F]);n!==Ne&&(Ne=n,W.innerHTML=et(e),ft(e));let r=String(e.pendingCheckin?.epoch??`none`);r!==Pe&&(Pe=r,Le.innerHTML=tt(e),pt());let i=`${e.stage}:${e.breakPhase}:${e.paused}:${e.resumeNote}:${B}`;i!==Fe&&(Fe=i,ze.innerHTML=nt(e),mt());let a=JSON.stringify([e.errorMessage,e.meetingNudge?.id,e.breakOffer?.id,e.statusMessage]);a!==Ie&&(Ie=a,Re.innerHTML=rt(e),ht())}function at(){let e=j.snapshot(),t=Z(e);je=t>0?q(t):`25:00`,z=!0,Q(e);let n=document.getElementById(`deck-clock-input`);n&&(n.focus(),n.select())}function ot(e){z=!1;let t=Y(e);t&&(t.kind===`flow`?j.setCustomDurationSeconds(null):j.setCustomDurationSeconds(t.seconds)),Q(j.snapshot())}function st(){z&&(z=!1,Q(j.snapshot()))}function ct(){let e=j.snapshot();if(e.stage!==`break`)return;Me=q(e.breakRemainingSeconds),B=!0,Q(e);let t=document.getElementById(`break-clock-input`);t&&(t.focus(),t.select())}function lt(e){B=!1;let t=Y(e);t&&t.kind===`seconds`&&j.setBreakRemainingSeconds(t.seconds),Q(j.snapshot())}function ut(){B&&(B=!1,Q(j.snapshot()))}function dt(e){document.getElementById(`deck-clock`)?.addEventListener(`click`,()=>at()),document.getElementById(`dur-custom-btn`)?.addEventListener(`click`,()=>at());let t=document.getElementById(`deck-clock-input`);if(t){let n=!1;t.addEventListener(`keydown`,r=>{if(r.key===`Enter`)r.preventDefault(),n=!0,ot(t.value);else if(r.key===`Escape`)r.preventDefault(),r.stopPropagation(),n=!0,st();else if(r.key===`ArrowUp`||r.key===`ArrowDown`){r.preventDefault();let n=(r.shiftKey?5:1)*60*(r.key===`ArrowUp`?1:-1);t.value=We(t.value,n,Z(e)||1500,!0),t.select()}}),t.addEventListener(`blur`,()=>{!n&&z&&(n=!0,ot(t.value))})}document.getElementById(`deck-play-btn`)?.addEventListener(`click`,()=>{e.stage===`ready`?j.startSession({worldId:e.worldId,seconds:e.prefs.mode===`classic`?e.plannedSeconds:null,intention:I}):j.togglePause()}),document.getElementById(`deck-break-btn`)?.addEventListener(`click`,()=>j.takeBreakNow()),document.getElementById(`deck-ear-btn`)?.addEventListener(`click`,()=>j.startEarRest()),document.getElementById(`deck-stop-btn`)?.addEventListener(`click`,()=>j.endSessionNow());let n=document.getElementById(`deck-intention`);n?.addEventListener(`input`,()=>{I=n.value,j.setDraftInputs(I,``)}),U.querySelectorAll(`[data-dur]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.dur;j.setDurationPreset(t===`flow`?null:Number(t))})}),document.getElementById(`fit-cal-btn`)?.addEventListener(`click`,()=>{let t=e.calendar.suggested_fit_minutes;t&&j.setDurationPreset(t)}),document.getElementById(`use-resume-btn`)?.addEventListener(`click`,()=>{I=e.resumeNote,j.setDraftInputs(I,``),H=``,Q(j.snapshot())}),document.getElementById(`clear-resume-btn`)?.addEventListener(`click`,()=>j.clearResumeNote()),U.querySelectorAll(`[data-filter]`).forEach(e=>{e.addEventListener(`click`,()=>{N=e.dataset.filter||`all`,Q(j.snapshot())})}),U.querySelectorAll(`[data-world]`).forEach(e=>{e.addEventListener(`click`,()=>{j.playOrSwitchWorld(e.dataset.world)})}),U.querySelectorAll(`[data-goal]`).forEach(e=>{e.addEventListener(`click`,()=>j.updatePreferences({mental_goal:e.dataset.goal}))}),document.getElementById(`banner-auto-on`)?.addEventListener(`click`,()=>j.setAutoLearn(!0)),document.getElementById(`banner-auto-dismiss`)?.addEventListener(`click`,()=>j.dismissAutoLearnBanner()),U.querySelectorAll(`[data-deck-pulse]`).forEach(e=>{e.addEventListener(`click`,()=>j.selectManualOscillation(e.dataset.deckPulse))}),document.getElementById(`deck-auto-btn`)?.addEventListener(`click`,()=>{j.setAutoLearn(!j.snapshot().prefs.personal_tuning)});let r=document.getElementById(`deck-volume`);r?.addEventListener(`input`,()=>{let e=Number(r.value);r.style.setProperty(`--p`,`${Math.round(e*100)}%`);let t=document.getElementById(`deck-vol-val`);t&&(t.textContent=`${Math.round(e*100)}%`),j.audio.setVolume(e)}),r?.addEventListener(`change`,()=>j.updatePreferences({volume:Number(r.value)})),U.querySelectorAll(`[data-pf]`).forEach(e=>{e.addEventListener(`change`,()=>{L[Number(e.dataset.pf)]=e.checked})})}function ft(e){document.getElementById(`close-sheet-btn`)?.addEventListener(`click`,()=>$(null)),document.getElementById(`sheet-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&$(null)}),document.getElementById(`override-ab-btn`)?.addEventListener(`click`,()=>j.overridePersonalTuning()),W.querySelectorAll(`[data-pulse]`).forEach(e=>e.addEventListener(`click`,()=>j.selectManualOscillation(e.dataset.pulse))),W.querySelectorAll(`[data-warmup]`).forEach(e=>e.addEventListener(`click`,()=>j.updatePreferences({on_ramp_minutes:Number(e.dataset.warmup)}))),W.querySelectorAll(`[data-underlay]`).forEach(e=>e.addEventListener(`click`,()=>j.updatePreferences({underlay_style:e.dataset.underlay})));let t=document.getElementById(`mix-underlay-lvl`);t?.addEventListener(`input`,()=>{let n=Number(t.value);t.style.setProperty(`--p`,`${Math.round((n-.05)/.8*100)}%`);let r=document.getElementById(`mix-underlay-val`);r&&(r.textContent=`${Math.round(n*100)}%`),j.audio.setUnderlay(e.prefs.underlay_style,n)}),t?.addEventListener(`change`,()=>j.updatePreferences({underlay_level:Number(t.value)}));let n=document.getElementById(`mix-tone`);n?.addEventListener(`input`,()=>{let e=Number(n.value),t=document.getElementById(`mix-tone-val`);t&&(t.textContent=e<-.15?`Warm`:e>.15?`Crisp`:`Neutral`),j.audio.setToneTilt(e)}),n?.addEventListener(`change`,()=>j.updatePreferences({tone_warmth:Number(n.value)}));let r=document.getElementById(`mix-shield`);r?.addEventListener(`change`,()=>j.updatePreferences({speech_shield:r.checked})),W.querySelectorAll(`[data-fb]`).forEach(e=>e.addEventListener(`click`,()=>j.reportFeedback(e.dataset.fb))),document.getElementById(`reset-learner-btn`)?.addEventListener(`click`,()=>j.resetLearner());let i=document.getElementById(`exp-int-cb`);i?.addEventListener(`change`,()=>{F=i.checked}),document.getElementById(`exp-json-btn`)?.addEventListener(`click`,()=>j.store.downloadJsonExport(F,j.snapshot().catalog)),document.getElementById(`exp-csv-btn`)?.addEventListener(`click`,()=>j.store.downloadSessionsCsv()),document.getElementById(`parking-form`)?.addEventListener(`submit`,e=>{e.preventDefault();let t=document.getElementById(`parking-input`);t?.value.trim()&&(j.addParkingItem(t.value),t.value=``)}),W.querySelectorAll(`[data-toggle-park]`).forEach(e=>e.addEventListener(`change`,()=>j.toggleParkingItem(Number(e.dataset.togglePark)))),W.querySelectorAll(`[data-del-park]`).forEach(e=>e.addEventListener(`click`,()=>j.deleteParkingItem(Number(e.dataset.delPark)))),W.querySelectorAll(`[data-pbool]`).forEach(e=>e.addEventListener(`change`,()=>{e.dataset.pbool===`personal_tuning`?j.setAutoLearn(e.checked):j.updatePreferences({[e.dataset.pbool]:e.checked})}));let a=document.getElementById(`asrs-details`);a?.addEventListener(`toggle`,()=>{P=a.open}),W.querySelectorAll(`[data-asrs-q]`).forEach(t=>t.addEventListener(`click`,()=>{let n=Number(t.dataset.asrsQ),r=Number(t.dataset.asrsV);R||=e.prefs.asrs_answers?[...e.prefs.asrs_answers]:[0,0,0,0,0,0],R[n]=r,W.querySelectorAll(`[data-asrs-q="${n}"]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(Number(e.dataset.asrsV)===r))})})),document.getElementById(`save-asrs-btn`)?.addEventListener(`click`,()=>{j.saveAsrsAnswers(R??e.prefs.asrs_answers??[0,0,0,0,0,0]),R=null}),document.getElementById(`clear-asrs-btn`)?.addEventListener(`click`,()=>{R=null,j.saveAsrsAnswers(null)});let o=document.getElementById(`ics-input`);o?.addEventListener(`change`,async()=>{let e=o.files?.[0];e&&j.importIcsFile(await e.text(),e.name)}),document.getElementById(`clear-ics-btn`)?.addEventListener(`click`,()=>j.clearCalendar()),W.querySelectorAll(`[data-theme-set]`).forEach(e=>e.addEventListener(`click`,()=>j.updatePreferences({theme:e.dataset.themeSet}))),document.getElementById(`notif-btn`)?.addEventListener(`click`,()=>void j.requestNotifications())}function pt(){let e=document.getElementById(`checkin-next`);Le.querySelectorAll(`[data-rate]`).forEach(t=>t.addEventListener(`click`,()=>j.submitCheckin(t.dataset.rate,e?.value??``))),document.getElementById(`skip-checkin-btn`)?.addEventListener(`click`,()=>j.submitCheckin(null,e?.value??``))}function mt(){document.getElementById(`break-clock`)?.addEventListener(`click`,()=>ct());let e=document.getElementById(`break-clock-input`);if(e){let t=!1;e.addEventListener(`keydown`,n=>{if(n.key===`Enter`)n.preventDefault(),t=!0,lt(e.value);else if(n.key===`Escape`)n.preventDefault(),n.stopPropagation(),t=!0,ut();else if(n.key===`ArrowUp`||n.key===`ArrowDown`){n.preventDefault();let t=(n.shiftKey?5:1)*60*(n.key===`ArrowUp`?1:-1);e.value=We(e.value,t,j.snapshot().breakRemainingSeconds||300,!1),e.select()}}),e.addEventListener(`blur`,()=>{!t&&B&&(t=!0,lt(e.value))})}document.getElementById(`brk-ext`)?.addEventListener(`click`,()=>j.extendBreak(5)),document.getElementById(`brk-pause`)?.addEventListener(`click`,()=>j.togglePause()),document.getElementById(`brk-skip`)?.addEventListener(`click`,()=>j.skipBreak())}function ht(){document.getElementById(`t-brk-go`)?.addEventListener(`click`,()=>j.takeBreakNow()),document.getElementById(`t-brk-ear`)?.addEventListener(`click`,()=>j.startEarRest()),document.getElementById(`t-brk-dis`)?.addEventListener(`click`,()=>j.dismissBreakOffer()),document.getElementById(`t-meet-end`)?.addEventListener(`click`,()=>{j.dismissMeetingNudge(),j.endSessionNow()}),document.getElementById(`t-meet-dis`)?.addEventListener(`click`,()=>j.dismissMeetingNudge())}function $(e){M=M===e?null:e,Q(j.snapshot()),M===`parking`&&setTimeout(()=>document.getElementById(`parking-input`)?.focus(),20)}document.querySelectorAll(`[data-drawer]`).forEach(e=>{e.addEventListener(`click`,()=>$(e.dataset.drawer))}),document.getElementById(`theme-btn`)?.addEventListener(`click`,()=>{let e=j.snapshot().prefs.theme,t=e===`dark`||e===`system`&&window.matchMedia(`(prefers-color-scheme: dark)`).matches;j.updatePreferences({theme:t?`light`:`dark`})}),document.addEventListener(`keydown`,e=>{let t=e.target?.tagName,n=t===`INPUT`||t===`TEXTAREA`;if(e.key===`Escape`){if(z){st();return}if(B){ut();return}if(M){$(null);return}if(j.snapshot().pendingCheckin){j.submitCheckin(null,``);return}return}if(n||e.metaKey||e.ctrlKey||e.altKey)return;let r=j.snapshot(),i=e.key.toLowerCase();e.code===`Space`?(e.preventDefault(),r.stage===`ready`?j.startSession({worldId:r.worldId,seconds:r.prefs.mode===`classic`?r.plannedSeconds:null,intention:I}):j.togglePause()):i===`j`?(e.preventDefault(),$(`parking`)):i===`m`?(e.preventDefault(),$(`mix`)):i===`r`&&r.stage===`work`&&!r.earRestActive?(e.preventDefault(),j.startEarRest()):i===`s`&&r.stage===`break`&&(e.preventDefault(),j.skipBreak())}),j.subscribe(Q),j.init();