(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=48e3,t={deep_focus:0,study:1,creative:2,wind_down:3},n={off:0,weak:1,medium:2,strong:3},r={off:0,rain:1,brown:2,vinyl:3},i={build:0,slow:1,deliberate_pulse:2,deliberate_calm:3,hold:4,thin:5};function a(e){return new URL(e,document.baseURI).toString()}function o(){let e=new Uint32Array(2);return crypto.getRandomValues(e),[e[0]||1,e[1]||1343292874]}function s(e,t,n){let r=!!(e&1),i=e>>>1&7,a=e>>>8&65535,o=e>>>24&255|(t&255)<<8,s=t>>>8&65535,c=i===1?`release`:i===2?`deep_rest`:i===3?`reentry`:null;return{onRampActive:r,onRampRemainingSecs:a,currentHz:o/10,targetHz:s/10,breakPhase:c,rms:n}}async function c(t,n){let r=await t.decodeAudioData(n.slice(0));if(r.sampleRate===e){let e=new Float32Array(r.getChannelData(0));return[e,r.numberOfChannels>1?new Float32Array(r.getChannelData(1)):new Float32Array(e)]}let i=Math.max(1,Math.round(r.length*e/r.sampleRate)),a=new OfflineAudioContext(2,i,e),o=a.createBufferSource();o.buffer=r,o.connect(a.destination),o.start(0);let s=await a.startRendering();return[new Float32Array(s.getChannelData(0)),new Float32Array(s.getChannelData(1))]}var l=class{ctx=null;node=null;initPromise=null;wasmBytesCache=null;loadedWorlds=new Set;loadingWorlds=new Map;manifestCache=new Map;engineInitialized=!1;activeWorkKey=null;reqCounter=1;pending=new Map;telemetryListener=null;loadProgressListener=null;wakeLock=null;onTelemetry(e){this.telemetryListener=e}onLoadProgress(e){this.loadProgressListener=e}async fetchCatalog(){let e=await fetch(a(`worlds/catalog.json`));if(!e.ok)throw Error(`Failed to load soundscape catalog (${e.status})`);return await e.json()}sendRequest(e,t=[]){if(!this.node)return Promise.reject(Error(`AudioWorklet not ready`));let n=this.reqCounter++;return new Promise((r,i)=>{this.pending.set(n,{resolve:e=>r(e),reject:i}),this.node.port.postMessage({...e,reqId:n},t)})}post(e){this.node?.port.postMessage(e)}async ensureContext(){if(this.initPromise)await this.initPromise,this.ctx?.state===`suspended`&&await this.ctx.resume();else{this.initPromise=(async()=>{let t=new(window.AudioContext||window.webkitAudioContext)({sampleRate:e,latencyHint:`playback`});if(this.ctx=t,!this.wasmBytesCache){let e=await fetch(a(`sonoscape_engine.wasm`));if(!e.ok)throw Error(`Failed to fetch WASM audio engine (${e.status})`);this.wasmBytesCache=await e.arrayBuffer()}await t.audioWorklet.addModule(a(`sonoscape-worklet.js`));let n=new AudioWorkletNode(t,`sonoscape-engine`,{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});n.connect(t.destination),n.port.onmessage=e=>{let t=e.data;if(t){if(t.type===`telemetry`)this.telemetryListener?.(s(t.lo,t.hi,t.rms));else if(t.reqId!==void 0){let e=this.pending.get(t.reqId);e&&(this.pending.delete(t.reqId),t.type===`error`?e.reject(Error(String(t.error||`WASM error`))):e.resolve(t))}}},this.node=n;let r=this.wasmBytesCache.slice(0);await this.sendRequest({type:`init_wasm`,wasmBytes:r},[r]),t.state===`suspended`&&await t.resume()})();try{await this.initPromise}catch(e){throw this.initPromise=null,e}}}async ensureWorldLoaded(e){if(await this.ensureContext(),this.loadedWorlds.has(e))return;let t=this.loadingWorlds.get(e);if(t){await t;return}let n=(async()=>{this.loadProgressListener?.(e,5);let t=this.manifestCache.get(e);if(!t){let n=await fetch(a(`worlds/${e}/world.json`));if(!n.ok)throw Error(`Failed to fetch world manifest for ${e}`);t=await n.json(),this.manifestCache.set(e,t)}let n=[];t.stems.forEach((e,t)=>{e.procedural||(e.url&&n.push({stemIndex:t,variantIndex:0,url:e.url}),(e.variants??[]).forEach((e,r)=>{n.push({stemIndex:t,variantIndex:r+1,url:e})}))});let r=0,i=Math.max(1,n.length),o=[],s=[];await Promise.all(n.map(async t=>{let n=await fetch(a(t.url));if(!n.ok)throw Error(`Failed to fetch stem ${t.url} (${n.status})`);let l=await n.arrayBuffer(),[u,d]=await c(this.ctx,l);o.push({stemIndex:t.stemIndex,variantIndex:t.variantIndex,left:u,right:d}),s.push(u.buffer,d.buffer),r+=1,this.loadProgressListener?.(e,Math.round(10+r/i*85))}));let l=new TextEncoder().encode(JSON.stringify(t));s.push(l.buffer),await this.sendRequest({type:`load_world`,worldKey:e,metaBytes:l,stems:o},s),this.loadedWorlds.add(e),this.loadProgressListener?.(null,100)})();this.loadingWorlds.set(e,n);try{await n}finally{this.loadingWorlds.delete(e),this.loadProgressListener?.(null,100)}}async prepareWorld(e){await Promise.all([this.ensureWorldLoaded(e),this.ensureWorldLoaded(`break_air`)]);let[t,n]=o();this.engineInitialized?this.activeWorkKey!==e&&(await this.sendRequest({type:`swap_work`,workKey:e,seedLo:t,seedHi:n}),this.activeWorkKey=e):(await this.sendRequest({type:`init_engine`,workKey:e,breakKey:`break_air`,seedLo:t,seedHi:n}),this.engineInitialized=!0,this.activeWorkKey=e)}async swapWork(e){if(await this.ensureWorldLoaded(e),!this.engineInitialized){await this.prepareWorld(e);return}let[t,n]=o();await this.sendRequest({type:`swap_work`,workKey:e,seedLo:t,seedHi:n}),this.activeWorkKey=e}startWork(e){this.post({type:`start_work`,lengthSeconds:e}),this.requestWakeLock()}startAdaptiveWork(){this.post({type:`start_adaptive_work`}),this.requestWakeLock()}startBreak(e,t,n){this.post({type:`start_break`,adaptive:e,silent:t,durationSeconds:n})}stop(){this.post({type:`stop`}),this.releaseWakeLock()}setTransport(e){let t=e===`paused`?1:e===`idle`?2:e===`yielded`?3:0;this.post({type:`set_transport`,code:t}),e===`running`?this.requestWakeLock():this.releaseWakeLock()}setVolume(e){this.post({type:`set_volume`,volume:Math.max(0,Math.min(1,e))})}setMentalGoal(e){this.post({type:`set_mental_goal`,code:t[e]})}setFocusIntensity(e){this.post({type:`set_focus_intensity`,code:n[e]})}setOnRampMinutes(e){this.post({type:`set_on_ramp_minutes`,minutes:Math.max(0,Math.min(15,Math.round(e)))})}setToneTilt(e){this.post({type:`set_tone_tilt`,tilt:Math.max(-1,Math.min(1,e))})}setUnderlay(e,t){this.post({type:`set_underlay`,styleCode:r[e],level:Math.max(0,Math.min(1,t))})}setSpeechShield(e){this.post({type:`set_speech_shield`,level:Math.max(0,Math.min(1,e))})}setCircadianEvening(e){this.post({type:`set_circadian_evening`,factor:Math.max(0,Math.min(1,e))})}setFocusAnchor(e){this.post({type:`set_focus_anchor`,enabled:e})}setAnchorDistracted(e){this.post({type:`set_anchor_distracted`,distracted:e})}setFlowProtection(e){this.post({type:`set_flow_protection`,enabled:e})}setPulseHzOverride(e){this.post({type:`set_pulse_hz_override`,hz:e??0})}triggerStartRitual(e){this.post({type:`trigger_start_ritual`,withExhale:e})}cueReturn(){this.post({type:`cue_return`})}startEarRest(e){let t=e===null?-1:+!!e;this.post({type:`start_ear_rest`,bedMode:t})}setAdaptiveSound(e,t,n,r=0){this.post({type:`set_adaptive_sound`,energy:e,extraStems:t,changeCode:i[n],levelDb:r})}triggerMrt(e,t=180){let n=e===`pivot`?1:e===`pulse_boost`?2:3;this.post({type:`trigger_mrt`,kind:n,seconds:t})}sampleRate(){return this.ctx?.sampleRate??e}async requestWakeLock(){if(`wakeLock`in navigator&&!this.wakeLock)try{this.wakeLock=await navigator.wakeLock.request(`screen`),this.wakeLock.addEventListener(`release`,()=>{this.wakeLock=null})}catch{}}async releaseWakeLock(){if(this.wakeLock){try{await this.wakeLock.release()}catch{}this.wakeLock=null}}},u={SU:0,MO:1,TU:2,WE:3,TH:4,FR:5,SA:6};function d(e){let t=e.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`),n=[];for(let e of t)(e.startsWith(` `)||e.startsWith(`	`))&&n.length>0?n[n.length-1]+=e.slice(1):n.push(e);return n}function f(e){return e.replace(/\\n/gi,` `).replace(/\\,/g,`,`).replace(/\\;/g,`;`).replace(/\\\\/g,`\\`).trim()}function p(e){let t=e.trim(),n=/^(\d{4})(\d{2})(\d{2})$/.exec(t);if(n){let[,e,t,r]=n;return{ms:new Date(Number(e),Number(t)-1,Number(r),0,0,0,0).getTime(),allDay:!0}}let r=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(t);if(!r)return null;let[,i,a,o,s,c,l,u]=r;return{ms:u===`Z`?Date.UTC(Number(i),Number(a)-1,Number(o),Number(s),Number(c),Number(l)):new Date(Number(i),Number(a)-1,Number(o),Number(s),Number(c),Number(l)).getTime(),allDay:!1}}function m(e){let t=/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(e.trim());if(!t)return 18e5;let n=Number(t[1]||0),r=Number(t[2]||0),i=Number(t[3]||0),a=Number(t[4]||0),o=Number(t[5]||0);return(((n*7+r)*24+i)*60+a)*6e4+o*1e3}function h(e){let t=d(e),n=[],r=!1,i=``,a=`Calendar event`,o=null,s=null,c=null,l=!1,u=!1,h,g=new Set;for(let e of t){if(e===`BEGIN:VEVENT`){r=!0,i=``,a=`Calendar event`,o=null,s=null,c=null,l=!1,u=!1,h=void 0,g=new Set;continue}if(e===`END:VEVENT`){if(r&&o&&!l&&!u){let e=s?s.ms:o.ms+(c??(o.allDay?864e5:18e5));e>o.ms&&n.push({uid:i||`${o.ms}-${a}`,summary:a,startMs:o.ms,endMs:e,allDay:o.allDay,cancelled:l,transparent:u,rrule:h,exdates:g})}r=!1;continue}if(!r)continue;let t=e.indexOf(`:`);if(t<0)continue;let d=e.slice(0,t),_=e.slice(t+1),v=d.split(`;`)[0].toUpperCase();if(v===`UID`)i=_.trim();else if(v===`SUMMARY`)a=f(_)||`Calendar event`;else if(v===`DTSTART`)o=p(_);else if(v===`DTEND`)s=p(_);else if(v===`DURATION`)c=m(_);else if(v===`STATUS`&&_.trim().toUpperCase()===`CANCELLED`)l=!0;else if(v===`TRANSP`&&_.trim().toUpperCase()===`TRANSPARENT`)u=!0;else if(v===`RRULE`)h=_.trim();else if(v===`EXDATE`)for(let e of _.split(`,`)){let t=p(e);t&&g.add(t.ms)}}return n}function g(e,t,n){if(e.allDay)return[];let r=e.endMs-e.startMs,i=t.getTime(),a=n.getTime();if(!e.rrule)return e.endMs>i&&e.startMs<a?[{startMs:e.startMs,endMs:e.endMs}]:[];let o=new Map;for(let t of e.rrule.split(`;`)){let[e,n]=t.split(`=`);e&&n&&o.set(e.toUpperCase(),n.toUpperCase())}let s=o.get(`FREQ`),c=Math.max(1,Number(o.get(`INTERVAL`)||`1`)),l=o.get(`UNTIL`),d=l?p(l)?.ms??1/0:1/0,f=o.has(`COUNT`)?Number(o.get(`COUNT`)):1/0;if(e.startMs>a||d<i)return[];let m=new Date(e.startMs),h=new Date(t.getFullYear(),t.getMonth(),t.getDate(),m.getHours(),m.getMinutes(),m.getSeconds()).getTime();if(h<e.startMs||h>d||e.exdates.has(h))return[];let g=Math.round((t.getTime()-new Date(m.getFullYear(),m.getMonth(),m.getDate()).getTime())/864e5);if(g<0)return[];let _=!1,v=0;if(s===`DAILY`)_=g%c===0,v=Math.floor(g/c)+1;else if(s===`WEEKLY`){let e=o.get(`BYDAY`),n=e?e.split(`,`).map(e=>u[e.slice(-2)]).filter(e=>e!==void 0):[m.getDay()],r=Math.floor(g/7);_=r%c===0&&n.includes(t.getDay()),v=r*Math.max(1,n.length)+1}else if(s===`MONTHLY`){let e=(t.getFullYear()-m.getFullYear())*12+(t.getMonth()-m.getMonth());_=e>=0&&e%c===0&&t.getDate()===m.getDate(),v=Math.floor(e/c)+1}return!_||v>f?[]:[{startMs:h,endMs:h+r}]}function _(e){return new Date(e).toLocaleTimeString([],{hour:`numeric`,minute:`2-digit`})}function v(e,t,n=Date.now()){if(!e||!e.trim())return{enabled:!1,source_name:null,next_event:null,in_event_now:null,suggested_fit_minutes:null,today_events:[],open_windows:[]};let r=new Date(n),i=new Date(r.getFullYear(),r.getMonth(),r.getDate(),0,0,0,0),a=new Date(r.getFullYear(),r.getMonth(),r.getDate(),23,59,59,999),o=h(e),s=[];for(let e of o)for(let t of g(e,i,a))s.push({id:`${e.uid}-${t.startMs}`,summary:e.summary,start_label:_(t.startMs),end_label:_(t.endMs),minutes_until:Math.max(0,Math.round((t.startMs-n)/6e4)),duration_minutes:Math.max(1,Math.round((t.endMs-t.startMs)/6e4)),start_epoch:t.startMs,end_epoch:t.endMs});s.sort((e,t)=>e.start_epoch-t.start_epoch);let c=s.find(e=>e.start_epoch<=n&&e.end_epoch>n)??null,l=s.find(e=>e.start_epoch>n)??null,u=null;if(!c&&l){let e=Math.floor((l.start_epoch-n)/6e4)-8;e>=15&&(u=Math.min(90,Math.floor(e/5)*5))}let d=[],f=Math.max(n,i.getTime()),p=new Date(r.getFullYear(),r.getMonth(),r.getDate(),20,0,0,0).getTime();for(let e of s)if(!(e.end_epoch<=f)){if(e.start_epoch>f){let t=Math.floor((e.start_epoch-f)/6e4);t>=25&&d.push({label:`${_(f)} – ${_(e.start_epoch)}`,minutes:t})}f=Math.max(f,e.end_epoch)}if(p>f){let e=Math.floor((p-f)/6e4);e>=25&&d.push({label:`${_(f)} – ${_(p)}`,minutes:e})}return{enabled:!0,source_name:t||`calendar.ics`,next_event:l,in_event_now:c?.summary??null,suggested_fit_minutes:u,today_events:s,open_windows:d.slice(0,4)}}var y=[{id:0,pulse:`off`,pink_shield:!1,label:`No pulse`,intensity:`off`,hz_override:null},{id:1,pulse:`off`,pink_shield:!0,label:`No pulse + chatter shield`,intensity:`off`,hz_override:null},{id:2,pulse:`light_alpha_10`,pink_shield:!1,label:`Light pulse (10.5 Hz)`,intensity:`weak`,hz_override:10.5},{id:3,pulse:`light_alpha_10`,pink_shield:!0,label:`Light pulse + chatter shield`,intensity:`weak`,hz_override:10.5},{id:4,pulse:`medium_beta_15`,pink_shield:!1,label:`Medium pulse (15.5 Hz)`,intensity:`medium`,hz_override:15.5},{id:5,pulse:`medium_beta_15`,pink_shield:!0,label:`Medium pulse + chatter shield`,intensity:`medium`,hz_override:15.5}],ee=[`How often do you have trouble wrapping up the final details of a project once the challenging parts are done?`,`How often do you have difficulty getting things in order when a task requires organization?`,`How often do you have problems remembering appointments or obligations?`,`When you have a task that requires a lot of thought, how often do you avoid or delay getting started?`,`How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?`,`How often do you feel overly active and compelled to do things, like you were driven by a motor?`],te=[`Never`,`Rarely`,`Sometimes`,`Often`,`Very often`],ne=[2,2,2,3,3,3];function re(e){if(!e||e.length!==6)return null;let t=0;for(let n=0;n<6;n++)(e[n]??0)>=ne[n]&&(t+=1);return t>=4}function ie(e){return y.map(t=>{let n=2,r=2;return e===!0&&t.pulse===`medium_beta_15`?(n=2.6,r=1.6):e===!1&&t.pulse===`light_alpha_10`&&(n=2.3,r=1.8),{prior_alpha:n,prior_beta:r,obs_alpha:0,obs_beta:0,pulls:0,score_sum:0,score_sq_sum:0,too_much_count:0}})}function ae(){let e=[];for(let t=0;t<5;t++){let t=Math.random()<.5;e.push(t,!t)}return e}function oe(e=null){let t=re(e);return{phase:`calibrate_abba`,scored_blocks:0,abba_order:ae(),abba_index:0,arms:ie(t),best_arm_id:null,recent_scores:[],baseline_mean:null,baseline_sd:null,asrs_high_prior:t}}function se(e,t){let n=re(t),r=e.arms.map((e,t)=>{let r=ie(n)[t];return{...e,prior_alpha:r.prior_alpha,prior_beta:r.prior_beta}});return{...e,asrs_high_prior:n,arms:r}}function ce(e){switch(e){case`calibrate_abba`:return`Calibrating (Pulse on vs. off)`;case`calibrate_bandit`:return`Fine-tuning your mix`;case`consolidate`:return`Locked in for habit building`;case`retune`:return`Re-tuning after a dip`}}function b(e){return y[e]??y[0]}function le(e){let t=Math.max(.5,e.prior_alpha+e.obs_alpha);return t/(t+Math.max(.5,e.prior_beta+e.obs_beta))}function x(e){if(e<1)return x(e+1)*Math.max(1e-9,Math.random())**(1/e);let t=e-1/3,n=1/Math.sqrt(9*t);for(let e=0;e<64;e++){let e=0,r=0;do{let t=Math.max(1e-9,Math.random()),i=Math.random();e=Math.sqrt(-2*Math.log(t))*Math.cos(2*Math.PI*i),r=1+n*e}while(r<=0);r=r*r*r;let i=Math.random();if(i<1-.0331*e*e*e*e||Math.log(Math.max(1e-9,i))<.5*e*e+t*(1-r+Math.log(r)))return t*r}return t}function ue(e,t){let n=x(Math.max(.5,e)),r=x(Math.max(.5,t));return n/Math.max(1e-9,n+r)}function S(e){let t=4,n=-1;return e.forEach((e,r)=>{let i=le(e);i>n&&(n=i,t=r)}),t}function de(e,t){if(e.phase===`calibrate_abba`)return{arm:b(e.abba_order[e.abba_index%e.abba_order.length]??!0?t?5:4:+!!t),blinded:!0,exploratory:!0,phase:e.phase};if(e.phase===`consolidate`){let t=e.best_arm_id??S(e.arms);if(!(Math.random()<.05))return{arm:b(t),blinded:!1,exploratory:!1,phase:e.phase}}let n=0,r=-1;return e.arms.forEach((e,t)=>{let i=ue(Math.max(.5,e.prior_alpha+e.obs_alpha),Math.max(.5,e.prior_beta+e.obs_beta));i>r&&(r=i,n=t)}),{arm:b(n),blinded:e.phase!==`consolidate`,exploratory:!0,phase:e.phase}}function fe(e){if(e.too_much||e.early_stop)return 0;let t=e.rating===`done`?1:e.rating===`progress`?.5:e.rating===`scattered`?0:e.completed?.6:.3,n=Math.max(0,Math.min(1,e.work_ratio)),r=Math.exp(-Math.max(0,e.diverting_switches_per_min)/1.5);return Math.max(0,Math.min(1,.5*t+.3*n+.2*r))}function pe(e,t,n){let r=fe(n),i=e.arms.map(e=>({...e})),a=i[t];a&&(a.pulls+=1,a.obs_alpha+=r,a.obs_beta+=1-r,a.score_sum+=r,a.score_sq_sum+=r*r,n.too_much&&(a.too_much_count+=1));let o=e.scored_blocks+1,s=e.phase===`calibrate_abba`?e.abba_index+1:e.abba_index,c=[...e.recent_scores,r].slice(-12),l=e.phase,u=e.best_arm_id,d=e.baseline_mean,f=e.baseline_sd;if(l===`calibrate_abba`&&o>=10&&(l=`calibrate_bandit`),(l===`calibrate_bandit`||l===`retune`)&&o>=12){u=S(i),l=`consolidate`;let e=c.reduce((e,t)=>e+t,0)/Math.max(1,c.length),t=c.reduce((t,n)=>t+(n-e)*(n-e),0)/Math.max(1,c.length);d=e,f=Math.max(.12,Math.sqrt(t))}else if(l===`consolidate`&&c.length>=6&&d!==null&&f!==null){let e=c.slice(-6);e.reduce((e,t)=>e+t,0)/e.length<d-f&&(l=`retune`)}return{score:r,state:{...e,phase:l,scored_blocks:o,abba_index:s,arms:i,best_arm_id:u??S(i),recent_scores:c,baseline_mean:d,baseline_sd:f}}}function me(e){let t=0,n=0,r=0,i=0,a=0,o=0;e.arms.forEach((e,s)=>{b(s).pulse===`off`?(i+=e.pulls,a+=e.score_sum,o+=e.score_sq_sum):(t+=e.pulls,n+=e.score_sum,r+=e.score_sq_sum)});let s=t>0?n/t:null,c=i>0?a/i:null,l=null,u=null;if(s!==null&&c!==null&&t>=2&&i>=2){l=Math.round((s-c)*100);let e=Math.max(.01,r/t-s*s),n=Math.max(.01,o/i-c*c),a=Math.sqrt(e/t+n/i);u=Math.round(1.96*a*100)}let d=e.scored_blocks>0?e.best_arm_id??S(e.arms):null,f=d===null?null:b(d).label,p;return p=e.scored_blocks<4?`Rate ${10-e.scored_blocks} more blocks so Sonoscape can prove whether rhythmic pulse helps your focus.`:e.scored_blocks<10?`Blinded A/B running (${e.scored_blocks}/10 blocks). Keep rating honestly after each block.`:l!==null&&u!==null?l-u>2?`Pulse boosts your focus blocks by +${l}% (±${u}%). Best mix: ${f}.`:l+u<-2?`You focus better without pulse (${l}% ±${u}%). Sonoscape prefers calm unmodulated beds for you.`:`Pulse and steady beds score within ${Math.abs(l)}% (±${u}%). Locking your highest-scoring mix: ${f}.`:`Best-scoring mix so far: ${f??`Medium pulse (15.5 Hz)`}.`,{phase:e.phase,phase_label:ce(e.phase),scored_blocks:e.scored_blocks,abba_target:10,lock_target:12,pulse_on_blocks:t,pulse_off_blocks:i,pulse_on_mean:s,pulse_off_mean:c,pulse_delta_pct:l,pulse_ci_half_pct:u,best_arm_id:d,best_arm_label:f,verdict:p,asrs_high_prior:e.asrs_high_prior}}function he(e){let t=[{label:`Morning`,minH:5,maxH:11,sum:0,count:0},{label:`Midday`,minH:11,maxH:14,sum:0,count:0},{label:`Afternoon`,minH:14,maxH:18,sum:0,count:0},{label:`Evening`,minH:18,maxH:24,sum:0,count:0}],n=e.filter(e=>e.focused_seconds>=300);for(let e of n){let n=e.score??(e.completed?.72:.45),r=t.find(t=>e.hour>=t.minH&&e.hour<t.maxH)??t[3];r.sum+=n,r.count+=1}let r=t.map(e=>({label:e.label,blocks:e.count,avg_score_pct:e.count>0?Math.round(e.sum/e.count*100):0})),i=r.filter(e=>e.blocks>=2).sort((e,t)=>t.avg_score_pct-e.avg_score_pct)[0]?.label??null,a=n.filter(e=>e.completed).map(e=>Math.round(e.focused_seconds/60));a.sort((e,t)=>e-t);let o=a.length>=4?a[Math.floor(a.length*.65)]:null,s=o?Math.max(25,Math.min(60,Math.round(o/5)*5)):null,c=new Date().getHours(),l=t.find(e=>c>=e.minH&&c<e.maxH)??t[3],u=n.length<4?`Complete 4+ blocks to map your peak focus hours and natural break rhythm.`:i===l.label?`${l.label} is your strongest focus window — great time for hard analytical work.`:i?`Your peak window is ${i}. In the ${l.label.toLowerCase()}, shorter blocks keep momentum high.`:`Building your daily focus curve from completed blocks.`;return{total_blocks:n.length,peak_period:i,fatigue_knee_minutes:o,recommended_minutes:s,current_period_note:u,periods:r}}var C={prefs:`sonoscape.v1.prefs`,sessions:`sonoscape.v1.sessions`,breaks:`sonoscape.v1.breaks`,parking:`sonoscape.v1.parking`,learner:`sonoscape.v1.learner`,resume:`sonoscape.v1.resume_note`,icsText:`sonoscape.v1.calendar_ics`,icsName:`sonoscape.v1.calendar_name`,earRests:`sonoscape.v1.ear_rests`,blocksSinceLong:`sonoscape.v1.blocks_since_long`},ge={mode:`adaptive`,ear_rests:!0,ear_rest_bed:null,silent_breaks:!1,focus_intensity:`medium`,mental_goal:`deep_focus`,on_ramp_minutes:3,circadian_evening:!0,evening_start_hour:21,personal_tuning:!0,start_ritual:!0,exhale_cue:!0,focus_anchor:!1,flow_protection:!0,preflight_check:!1,habit_cue:``,asrs_answers:null,volume:.72,last_world:`warm_synth`,underlay_style:`off`,underlay_level:.35,tone_warmth:0,speech_shield:!1,notifications_enabled:!1,theme:`system`};function w(e,t){try{let n=localStorage.getItem(e);return n?JSON.parse(n):t}catch{return t}}function T(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch{}}function E(e=new Date){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}var _e=class{loadPreferences(){let e=w(C.prefs,{});return{...ge,...e}}savePreferences(e){T(C.prefs,e)}loadSessions(){return w(C.sessions,[])}saveSessions(e){T(C.sessions,e.slice(-500))}loadBreaks(){return w(C.breaks,[])}saveBreaks(e){T(C.breaks,e.slice(-500))}loadEarRests(){return w(C.earRests,[])}recordEarRest(){let e=this.loadEarRests();e.push({date:E(),at:Date.now()}),T(C.earRests,e.slice(-300))}loadParking(){return w(C.parking,[])}saveParking(e){T(C.parking,e)}loadLearner(e){let t=w(C.learner,null);return t&&Array.isArray(t.arms)&&t.arms.length===6?t:oe(e)}saveLearner(e){T(C.learner,e)}loadResumeNote(){try{return localStorage.getItem(C.resume)||``}catch{return``}}saveResumeNote(e){try{let t=e.trim();t?localStorage.setItem(C.resume,t):localStorage.removeItem(C.resume)}catch{}}loadCalendar(){try{return{text:localStorage.getItem(C.icsText),name:localStorage.getItem(C.icsName)}}catch{return{text:null,name:null}}}saveCalendar(e,t){try{e&&e.trim()?(localStorage.setItem(C.icsText,e),localStorage.setItem(C.icsName,t||`calendar.ics`)):(localStorage.removeItem(C.icsText),localStorage.removeItem(C.icsName))}catch{}}loadBlocksSinceLong(){return w(C.blocksSinceLong,0)}saveBlocksSinceLong(e){T(C.blocksSinceLong,e)}buildTodayStats(e,t){let n=E(),r=e.filter(e=>e.date===n),i=t.filter(e=>e.date===n),a=r.reduce((e,t)=>e+t.focused_seconds,0);return{focusedMinutes:Math.round(a/60),completedBlocks:r.filter(e=>e.completed).length,breaksTaken:i.filter(e=>e.taken).length,breaksSkipped:i.filter(e=>e.skipped).length,todaySessions:[...r].reverse()}}buildInsights(e,t,n,r){let i=[],a=new Date;for(let e=6;e>=0;e--){let t=new Date(a.getFullYear(),a.getMonth(),a.getDate()-e);i.push({date:E(t),label:e===0?`Today`:t.toLocaleDateString([],{weekday:`short`})})}let o=new Set(i.map(e=>e.date)),s=i.map(({date:t,label:n})=>{let r=e.filter(e=>e.date===t);return{date:t,label:n,focused_minutes:Math.round(r.reduce((e,t)=>e+t.focused_seconds,0)/60),sessions_completed:r.filter(e=>e.completed).length}}),c=e.filter(e=>o.has(e.date)),l=t.filter(e=>o.has(e.date)),u=this.loadEarRests().filter(e=>o.has(e.date)).length,d=new Map,f=e=>r.find(t=>t.id===e)?.name??e;for(let e of c){let t=d.get(e.world)??{world:f(e.world),world_id:e.world,focused_minutes:0,flow_minutes:0,positive_reports:0};t.focused_minutes+=Math.round(e.focused_seconds/60),t.flow_minutes+=Math.round(e.flow_seconds/60),(e.rating===`done`||e.rating===`progress`)&&(t.positive_reports+=1),d.set(e.world,t)}let p=Array.from(d.values()).sort((e,t)=>t.focused_minutes-e.focused_minutes),m=he(e),h=me(n);return{days:s,week_focused_minutes:Math.round(c.reduce((e,t)=>e+t.focused_seconds,0)/60),week_sessions:c.filter(e=>e.completed).length,week_breaks_taken:l.filter(e=>e.taken).length,week_breaks_skipped:l.filter(e=>e.skipped).length,week_ear_rests:u,week_flow_minutes:Math.round(c.reduce((e,t)=>e+t.flow_seconds,0)/60),best_world:p[0]??null,worlds:p,peak_period:m.peak_period,proof:h,rhythm:m}}downloadJsonExport(e,t){let n=this.loadSessions(),r=this.loadBreaks(),i=this.loadPreferences(),a=this.loadLearner(i.asrs_answers),o=this.buildInsights(n,r,a,t),s={exported_at:new Date().toISOString(),app:`sonoscape-web`,version:`0.5.0`,summary:{week_focused_minutes:o.week_focused_minutes,week_sessions:o.week_sessions,week_breaks_taken:o.week_breaks_taken,week_breaks_skipped:o.week_breaks_skipped,week_ear_rests:o.week_ear_rests,focus_proof:o.proof,rhythm:o.rhythm},sessions:n.map(t=>({date:t.date,hour:t.hour,world:t.world,goal:t.goal,mode:t.mode,planned_minutes:t.planned_minutes,focused_seconds:t.focused_seconds,completed:t.completed,rating:t.rating,arm_id:t.arm_id,score:t.score,...e?{intention:t.intention}:{}})),breaks:r};ve(`focus-stats-${E()}.json`,JSON.stringify(s,null,2),`application/json`)}downloadSessionsCsv(){let e=this.loadSessions().map(e=>[e.date,e.hour,e.world,e.goal,e.mode,e.planned_minutes??``,e.focused_seconds,e.completed,e.rating??``,e.arm_id??``,e.score===null?``:e.score.toFixed(3)].join(`,`)).join(`
`);ve(`sonoscape-sessions-${E()}.csv`,`date,hour,world,goal,mode,planned_min,focused_sec,completed,rating,arm_id,score
`+e,`text/csv`)}};function ve(e,t,n){let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),1e3)}var ye={onRampActive:!1,onRampRemainingSecs:0,currentHz:0,targetHz:0,breakPhase:null,rms:0};function D(e){if(!e.circadian_evening)return 0;let t=new Date,n=t.getHours()+t.getMinutes()/60,r=e.evening_start_hour;return n>=r?Math.min(1,(n-r)/2):+(n<5)}var be=class{audio=new l;store=new _e;catalog=[];prefs;sessions;breaks;parking;learner;resumeNote;blocksSinceLong;calendarText=null;calendarName=null;calendar;stage=`ready`;paused=!1;worldId;intention=``;firstStep=``;firstStepDone=!1;plannedMinutes=45;activeSessionId=null;sessionStartMs=0;lastTickMs=0;focusedSecondsFloat=0;flowSecondsFloat=0;earLoadSecondsFloat=0;earRestActive=!1;earRestRemainingFloat=0;breakTotalSeconds=300;breakRemainingFloat=300;breakPhase=`release`;breakReturnCued=!1;isLongBreak=!1;activeBreakRecordId=null;activeArm=null;tuningOverridden=!1;tooMuchFlag=!1;tabSwitches=0;lastHiddenAt=0;offerCounter=1;checkinEpoch=1;lastBreakOfferAtSec=0;warnedMeetingIds=new Set;previewWorldId=null;previewTimer=null;loadingWorldId=null;loadingPct=0;telemetry={...ye};breakOffer=null;pendingCheckin=null;meetingNudge=null;statusMessage=null;statusTimer=null;errorMessage=null;listeners=new Set;tickInterval=null;calInterval=null;constructor(){this.prefs=this.store.loadPreferences(),this.sessions=this.store.loadSessions(),this.breaks=this.store.loadBreaks(),this.parking=this.store.loadParking(),this.learner=this.store.loadLearner(this.prefs.asrs_answers),this.resumeNote=this.store.loadResumeNote(),this.blocksSinceLong=this.store.loadBlocksSinceLong(),this.worldId=this.prefs.last_world||`warm_synth`;let e=this.store.loadCalendar();this.calendarText=e.text,this.calendarName=e.name,this.calendar=v(this.calendarText,this.calendarName),this.audio.onTelemetry(e=>{this.telemetry=e,this.emit()}),this.audio.onLoadProgress((e,t)=>{this.loadingWorldId=e,this.loadingPct=t,this.emit()}),document.addEventListener(`visibilitychange`,()=>{if(!(this.stage!==`work`||this.paused)){if(document.hidden)this.lastHiddenAt=Date.now(),this.prefs.focus_anchor&&this.audio.setAnchorDistracted(!0);else{this.prefs.focus_anchor&&this.audio.setAnchorDistracted(!1);let e=Date.now()-this.lastHiddenAt;this.lastHiddenAt>0&&e>1500&&e<2e4&&(this.tabSwitches+=1)}}})}async init(){try{this.catalog=await this.audio.fetchCatalog(),this.catalog.some(e=>e.id===this.worldId&&e.category!==`break`)||(this.worldId=this.catalog.find(e=>e.category===`focus`)?.id??`warm_synth`)}catch(e){this.errorMessage=e instanceof Error?e.message:`Could not load soundscape catalog.`}this.applyTheme(),this.startTimers(),this.emit()}subscribe(e){return this.listeners.add(e),e(this.snapshot()),()=>this.listeners.delete(e)}snapshot(){let e=Math.floor(this.focusedSecondsFloat),t=this.stage===`work`&&this.prefs.mode===`classic`&&this.plannedMinutes!==null?Math.max(0,this.plannedMinutes*60-e):null;return{catalog:this.catalog,prefs:this.prefs,stage:this.stage,paused:this.paused,worldId:this.worldId,intention:this.intention,firstStep:this.firstStep,firstStepDone:this.firstStepDone,plannedMinutes:this.plannedMinutes,elapsedSeconds:e,remainingSeconds:t,breakTotalSeconds:this.breakTotalSeconds,breakRemainingSeconds:Math.max(0,Math.ceil(this.breakRemainingFloat)),breakPhase:this.breakPhase,isLongBreak:this.isLongBreak,earLoadMinutes:Math.floor(this.earLoadSecondsFloat/60),earRestActive:this.earRestActive,earRestRemainingSeconds:Math.max(0,Math.ceil(this.earRestRemainingFloat)),telemetry:this.telemetry,previewWorldId:this.previewWorldId,loadingWorldId:this.loadingWorldId,loadingPct:this.loadingPct,blindedArm:this.activeArm,tuningOverridden:this.tuningOverridden,breakOffer:this.breakOffer,pendingCheckin:this.pendingCheckin,meetingNudge:this.meetingNudge,statusMessage:this.statusMessage,errorMessage:this.errorMessage,resumeNote:this.resumeNote,parking:this.parking,calendar:this.calendar,today:this.store.buildTodayStats(this.sessions,this.breaks),insights:this.store.buildInsights(this.sessions,this.breaks,this.learner,this.catalog)}}emit(){let e=this.snapshot();for(let t of this.listeners)t(e)}flashStatus(e,t=3600){this.statusMessage=e,this.statusTimer!==null&&window.clearTimeout(this.statusTimer),this.statusTimer=window.setTimeout(()=>{this.statusMessage=null,this.emit()},t),this.emit()}startTimers(){this.tickInterval===null&&(this.lastTickMs=performance.now(),this.tickInterval=window.setInterval(()=>this.onTick(),1e3),this.calInterval=window.setInterval(()=>{this.calendar=v(this.calendarText,this.calendarName),this.checkCalendarWrapUp(),this.stage===`work`&&this.audio.setCircadianEvening(D(this.prefs)),this.emit()},15e3))}onTick(){let e=performance.now(),t=Math.min(5,Math.max(0,(e-this.lastTickMs)/1e3));if(this.lastTickMs=e,this.stage===`work`&&!this.paused){if(this.focusedSecondsFloat+=t,this.earRestActive?(this.earRestRemainingFloat-=t,this.earRestRemainingFloat<=0&&(this.earRestActive=!1,this.earRestRemainingFloat=0,this.earLoadSecondsFloat=0,this.flashStatus(`Ear rest complete — returning gently to focus`))):this.earLoadSecondsFloat+=t,this.tabSwitches<=2&&(this.flowSecondsFloat+=t),this.prefs.mode===`classic`&&this.plannedMinutes!==null){if(this.focusedSecondsFloat>=this.plannedMinutes*60){this.finishWorkBlock(!0,!0);return}}else{let e=this.focusedSecondsFloat/60,t=this.focusedSecondsFloat-this.lastBreakOfferAtSec;e>=75&&t>=300&&!this.breakOffer?(this.lastBreakOfferAtSec=this.focusedSecondsFloat,this.breakOffer={id:this.offerCounter++,reason:`hard_cap`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`75 minutes deep — time to recharge`,detail:`A short break locks in memory consolidation and keeps the next block crisp.`}):this.prefs.ear_rests&&!this.earRestActive&&this.earLoadSecondsFloat>=3e3&&t>=600&&!this.breakOffer&&(this.lastBreakOfferAtSec=this.focusedSecondsFloat,this.breakOffer={id:this.offerCounter++,reason:`natural_boundary`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`50 minutes of listening — rest your ears?`,detail:`Take a 3-minute soft ear rest without stopping your timer, or step into a break.`})}this.emit()}else if(this.stage===`break`){if(!this.paused){this.breakRemainingFloat-=t;let e=1-Math.max(0,this.breakRemainingFloat)/Math.max(1,this.breakTotalSeconds),n=e<.2?`release`:e<.8?`deep_rest`:`reentry`;if(this.breakPhase=n,!this.breakReturnCued&&this.breakRemainingFloat<=20&&this.breakRemainingFloat>0&&(this.breakReturnCued=!0,this.audio.cueReturn()),this.breakRemainingFloat<=0){this.completeBreak(!1);return}}this.emit()}}checkCalendarWrapUp(){if(this.stage!==`work`||!this.calendar.next_event)return;let e=this.calendar.next_event;e.minutes_until<=5&&e.minutes_until>=1&&!this.warnedMeetingIds.has(e.id)&&(this.warnedMeetingIds.add(e.id),this.meetingNudge={id:e.id,summary:e.summary,minutes_until:e.minutes_until,start_label:e.start_label},this.notify(`Upcoming meeting`,`${e.summary} starts in ${e.minutes_until} min (${e.start_label}).`))}applyAudioParams(e){let t=this.prefs,n=e&&!this.tuningOverridden?e.arm.intensity:t.focus_intensity,r=e&&!this.tuningOverridden?e.arm.hz_override:null,i=e&&!this.tuningOverridden?e.arm.pink_shield:t.speech_shield;this.audio.setVolume(t.volume),this.audio.setMentalGoal(t.mental_goal),this.audio.setFocusIntensity(n),this.audio.setPulseHzOverride(r),this.audio.setOnRampMinutes(t.on_ramp_minutes),this.audio.setToneTilt(t.tone_warmth),this.audio.setUnderlay(t.underlay_style,t.underlay_level),this.audio.setSpeechShield(i?.55:0),this.audio.setCircadianEvening(D(t)),this.audio.setFocusAnchor(t.focus_anchor),this.audio.setAnchorDistracted(!1),this.audio.setFlowProtection(t.flow_protection)}async togglePreview(e){if(this.stage===`ready`){if(this.errorMessage=null,this.previewWorldId===e)this.stopPreview();else{this.stopPreview(!1),this.previewWorldId=e,this.emit();try{if(await this.audio.prepareWorld(e),this.previewWorldId!==e||this.stage!==`ready`)return;this.applyAudioParams(null),this.audio.setOnRampMinutes(0),this.audio.startAdaptiveWork(),this.audio.setTransport(`running`),this.previewTimer=window.setTimeout(()=>{this.previewWorldId===e&&this.stage===`ready`&&this.stopPreview()},14e3),this.emit()}catch(e){this.previewWorldId=null,this.errorMessage=e instanceof Error?e.message:`Preview failed to start.`,this.emit()}}}}stopPreview(e=!0){this.previewTimer!==null&&(window.clearTimeout(this.previewTimer),this.previewTimer=null),this.previewWorldId!==null&&(this.previewWorldId=null,this.stage===`ready`&&this.audio.stop(),e&&this.emit())}selectWorld(e){this.worldId=e,this.updatePreferences({last_world:e})}setPlannedMinutes(e){this.plannedMinutes=e,this.emit()}setDraftInputs(e,t){this.intention=e,this.firstStep=t}toggleFirstStepDone(){this.firstStepDone=!this.firstStepDone,this.emit()}async startSession(e){this.errorMessage=null,this.stopPreview(!1),e?.worldId&&(this.worldId=e.worldId,this.prefs={...this.prefs,last_world:e.worldId},this.store.savePreferences(this.prefs)),e?.minutes!==void 0&&(this.plannedMinutes=e.minutes),e?.intention!==void 0&&(this.intention=e.intention.trim()),e?.firstStep!==void 0&&(this.firstStep=e.firstStep.trim()),this.firstStepDone=!1,this.breakOffer=null,this.pendingCheckin=null,this.meetingNudge=null,this.tooMuchFlag=!1,this.tabSwitches=0,this.lastHiddenAt=0,this.earRestActive=!1,this.earRestRemainingFloat=0,this.focusedSecondsFloat=0,this.flowSecondsFloat=0,this.lastBreakOfferAtSec=0,this.tuningOverridden=!1;try{await this.audio.prepareWorld(this.worldId),this.activeArm=this.prefs.personal_tuning&&this.prefs.mode===`adaptive`?de(this.learner,this.prefs.speech_shield):null,this.applyAudioParams(this.activeArm),this.prefs.mode===`classic`&&this.plannedMinutes!==null?this.audio.startWork(this.plannedMinutes*60):this.audio.startAdaptiveWork(),this.audio.setTransport(`running`),this.prefs.start_ritual&&this.audio.triggerStartRitual(this.prefs.exhale_cue),this.stage=`work`,this.paused=!1,this.sessionStartMs=Date.now(),this.lastTickMs=performance.now(),this.activeSessionId=Date.now(),this.updateMediaSession(),this.emit()}catch(e){this.errorMessage=e instanceof Error?e.message:`Unable to start audio engine.`,this.emit()}}togglePause(){this.stage!==`ready`&&(this.paused=!this.paused,this.audio.setTransport(this.paused?`paused`:`running`),this.lastTickMs=performance.now(),this.updateMediaSession(),this.emit())}async switchWorldLive(e){if(e!==this.worldId&&(this.worldId=e,this.prefs={...this.prefs,last_world:e},this.store.savePreferences(this.prefs),this.emit(),this.stage===`work`))try{await this.audio.swapWork(e),this.applyAudioParams(this.activeArm),this.updateMediaSession();let t=this.catalog.find(t=>t.id===e)?.name??e;this.flashStatus(`Crossfading into ${t}`)}catch(e){this.errorMessage=e instanceof Error?e.message:`Failed to switch soundscape.`,this.emit()}}overridePersonalTuning(){this.tuningOverridden=!0,this.applyAudioParams(null),this.flashStatus(`Manual pulse & shield controls unlocked for this block`)}startEarRest(){this.stage===`work`&&(this.earRestActive=!0,this.earRestRemainingFloat=180,this.breakOffer=null,this.audio.startEarRest(this.prefs.ear_rest_bed),this.store.recordEarRest(),this.flashStatus(`Resting ears for 3 minutes — your timer stays running`),this.emit())}reportFeedback(e){if(this.stage===`work`)switch(e){case`in_the_zone`:this.audio.setAdaptiveSound(1,2,`hold`,0),this.flashStatus(`Holding steady — keeping this exact balance`);break;case`drifting`:this.audio.triggerMrt(`pulse_boost`,180),this.flashStatus(`Gentle 3-minute focus pulse boost + scene refresh`);break;case`tired`:this.breakOffer={id:this.offerCounter++,reason:`fatigue`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`Feeling low energy — take a quick reset?`,detail:`A 5-minute guided break restores alertness faster than pushing through.`},this.audio.setAdaptiveSound(.7,1,`slow`,-1.5),this.emit();break;case`too_much`:this.tooMuchFlag=!0,this.audio.setAdaptiveSound(.55,1,`deliberate_calm`,-2.5),this.prefs.focus_intensity===`strong`?this.updatePreferences({focus_intensity:`medium`}):this.prefs.focus_intensity===`medium`&&this.updatePreferences({focus_intensity:`weak`}),this.flashStatus(`Dialed back — softer energy and lighter texture`);break;case`too_little`:this.audio.triggerMrt(`energy_lift`,180),this.audio.setAdaptiveSound(1.35,3,`deliberate_pulse`,.8),this.flashStatus(`Lifting drive — fuller rhythm and forward momentum`)}}nextBreakMinutes(){return this.blocksSinceLong>=2?20:5}takeBreakNow(){this.stage===`work`&&this.finishWorkBlock(!0,!0)}endSessionNow(){this.stage===`break`?this.completeBreak(!0):this.stage===`work`&&this.finishWorkBlock(!1,!1)}finishWorkBlock(e,t){let n=Math.round(this.focusedSecondsFloat),r=this.plannedMinutes?this.plannedMinutes*60:1500,i=t||n>=Math.min(720,r*.5),a=this.activeSessionId??Date.now();if(n>=60){let t={id:a,date:E(new Date(this.sessionStartMs||Date.now())),started_at:this.sessionStartMs||Date.now(),hour:new Date(this.sessionStartMs||Date.now()).getHours(),world:this.worldId,goal:this.prefs.mental_goal,mode:this.prefs.mode,planned_minutes:this.prefs.mode===`classic`?this.plannedMinutes:null,focused_seconds:n,completed:i,intention:this.intention,rating:null,arm_id:this.activeArm&&!this.tuningOverridden?this.activeArm.arm.id:null,score:null,too_much:this.tooMuchFlag,flow_seconds:Math.round(this.flowSecondsFloat),tab_switches:this.tabSwitches};this.sessions=[...this.sessions,t],this.store.saveSessions(this.sessions),i&&(this.blocksSinceLong=(this.blocksSinceLong+1)%3,this.store.saveBlocksSinceLong(this.blocksSinceLong)),n>=180&&(this.pendingCheckin={epoch:this.checkinEpoch++,sessionId:a,focused_minutes:Math.max(1,Math.round(n/60)),going_to_break:e,blinded:!(!this.activeArm?.blinded||this.tuningOverridden),existing_next_step:this.resumeNote})}if(this.breakOffer=null,this.earRestActive=!1,this.earLoadSecondsFloat=0,e){let e=this.nextBreakMinutes();this.isLongBreak=e>=20,this.breakTotalSeconds=e*60,this.breakRemainingFloat=e*60,this.breakPhase=`release`,this.breakReturnCued=!1,this.stage=`break`,this.paused=!1;let t={id:Date.now(),date:E(),started_at:Date.now(),planned_minutes:e,taken:!1,skipped:!1,extended_minutes:0};this.activeBreakRecordId=t.id,this.breaks=[...this.breaks,t],this.store.saveBreaks(this.breaks),this.audio.startBreak(this.prefs.mode===`adaptive`,this.prefs.silent_breaks,this.breakTotalSeconds),this.audio.setTransport(`running`),this.notify(this.isLongBreak?`Long recharge break`:`Time for a break`,`Step away for ${e} minutes — 4s inhale, 6s exhale.`)}else this.stage=`ready`,this.paused=!1,this.audio.stop();this.updateMediaSession(),this.emit()}extendBreak(e=5){this.stage===`break`&&(this.breakTotalSeconds+=e*60,this.breakRemainingFloat+=e*60,this.breakReturnCued=!1,this.activeBreakRecordId!==null&&(this.breaks=this.breaks.map(t=>t.id===this.activeBreakRecordId?{...t,extended_minutes:t.extended_minutes+e}:t),this.store.saveBreaks(this.breaks)),this.flashStatus(`Extended break by ${e} minutes`),this.emit())}skipBreak(){this.stage===`break`&&this.completeBreak(!0)}completeBreak(e){this.activeBreakRecordId!==null&&(this.breaks=this.breaks.map(t=>t.id===this.activeBreakRecordId?{...t,taken:!e,skipped:e}:t),this.store.saveBreaks(this.breaks),this.activeBreakRecordId=null),this.stage=`ready`,this.paused=!1,this.audio.stop(),e||(this.notify(`Break complete`,`Ready whenever you want to start your next focus block.`),this.flashStatus(`Break complete — ready for your next block`)),this.updateMediaSession(),this.emit()}submitCheckin(e,t){let n=this.pendingCheckin;if(this.pendingCheckin=null,t.trim()&&(this.resumeNote=t.trim(),this.store.saveResumeNote(this.resumeNote)),n){let t=this.sessions.findIndex(e=>e.id===n.sessionId);if(t>=0){let n=this.sessions[t],r=n.score;if(n.arm_id!==null&&e!==null){let t=Math.max(1,n.focused_seconds/60),{state:i,score:a}=pe(this.learner,n.arm_id,{rating:e,work_ratio:Math.min(1,n.flow_seconds/Math.max(1,n.focused_seconds)),diverting_switches_per_min:n.tab_switches/t,completed:n.completed,too_much:n.too_much,early_stop:!n.completed});this.learner=i,this.store.saveLearner(this.learner),r=a}let i={...n,rating:e,score:r};this.sessions=[...this.sessions.slice(0,t),i,...this.sessions.slice(t+1)],this.store.saveSessions(this.sessions)}}this.emit()}dismissBreakOffer(){this.breakOffer=null,this.emit()}dismissMeetingNudge(){this.meetingNudge=null,this.emit()}clearResumeNote(){this.resumeNote=``,this.store.saveResumeNote(``),this.emit()}addParkingItem(e){let t=e.trim();if(!t)return;let n={id:Date.now(),created_at:new Date().toISOString(),text:t,done:!1};this.parking=[n,...this.parking],this.store.saveParking(this.parking),this.flashStatus(`Parked for later — back to focus`),this.emit()}toggleParkingItem(e){this.parking=this.parking.map(t=>t.id===e?{...t,done:!t.done}:t),this.store.saveParking(this.parking),this.emit()}deleteParkingItem(e){this.parking=this.parking.filter(t=>t.id!==e),this.store.saveParking(this.parking),this.emit()}importIcsFile(e,t){this.calendarText=e,this.calendarName=t,this.store.saveCalendar(e,t),this.calendar=v(e,t),this.flashStatus(`Loaded ${this.calendar.today_events.length} event${this.calendar.today_events.length===1?``:`s`} for today`),this.emit()}clearCalendar(){this.calendarText=null,this.calendarName=null,this.store.saveCalendar(null,null),this.calendar=v(null,null),this.meetingNudge=null,this.emit()}saveAsrsAnswers(e){this.updatePreferences({asrs_answers:e}),this.learner=se(this.learner,e),this.store.saveLearner(this.learner),this.flashStatus(e?`Focus check saved — tuning prior updated`:`Focus check cleared`),this.emit()}resetLearner(){this.learner=oe(this.prefs.asrs_answers),this.store.saveLearner(this.learner),this.flashStatus(`Personal focus calibration reset`),this.emit()}async requestNotifications(){if(!(`Notification`in window)){this.flashStatus(`Browser notifications are not supported here`);return}let e=await Notification.requestPermission()===`granted`;this.updatePreferences({notifications_enabled:e}),this.flashStatus(e?`Gentle break notifications enabled`:`Notification permission declined`)}updatePreferences(e){if(this.prefs={...this.prefs,...e},this.store.savePreferences(this.prefs),e.theme!==void 0&&this.applyTheme(),this.stage===`work`||this.previewWorldId!==null){let e=this.stage===`work`?this.activeArm:null;this.applyAudioParams(e),this.previewWorldId!==null&&this.audio.setOnRampMinutes(0)}else this.stage===`break`&&this.audio.setVolume(this.prefs.volume);this.emit()}applyTheme(){let e=document.documentElement;this.prefs.theme===`dark`?e.dataset.theme=`dark`:this.prefs.theme===`light`?e.dataset.theme=`light`:delete e.dataset.theme}notify(e,t){if(this.prefs.notifications_enabled&&`Notification`in window&&Notification.permission===`granted`)try{new Notification(e,{body:t,silent:!0})}catch{}}updateMediaSession(){if(!(`mediaSession`in navigator))return;let e=navigator.mediaSession;if(this.stage===`ready`){e.playbackState=`none`;return}let t=this.stage===`break`?`Break Air`:this.catalog.find(e=>e.id===this.worldId)?.name??this.worldId;try{e.metadata=new MediaMetadata({title:this.intention||(this.stage===`break`?`Guided Recovery Break`:`Deep Focus Session`),artist:`Sonoscape · ${t}`,album:`Sonoscape Focus Audio`}),e.playbackState=this.paused?`paused`:`playing`,e.setActionHandler(`play`,()=>{this.paused&&this.togglePause()}),e.setActionHandler(`pause`,()=>{this.paused||this.togglePause()}),e.setActionHandler(`stop`,()=>this.endSessionNow()),e.setActionHandler(`nexttrack`,()=>{if(this.stage!==`work`)return;let e=this.catalog.filter(e=>e.category!==`break`);if(e.length<2)return;let t=e[(e.findIndex(e=>e.id===this.worldId)+1)%e.length];this.switchWorldLive(t.id)})}catch{}}},O=[{id:`deep_focus`,label:`Focus`,band:`15–16 Hz Beta`,hint:`Steady rhythmic drive & beta phase-locking for deep analytical work.`},{id:`study`,label:`Study`,band:`11–12 Hz Alpha`,hint:`Calm alpha focus with melody pulled -16 dB & speech-band masking so reading stays clear.`},{id:`creative`,label:`Create`,band:`8–9 Hz Alpha-Theta`,hint:`Looser harmonic motion and melodic blooms for open ideation.`},{id:`wind_down`,label:`Unwind`,band:`5–6 Hz Theta`,hint:`Slower theta rhythm and warmer tilt for decompression.`}],k=[{id:`off`,label:`Off`},{id:`weak`,label:`Light`},{id:`medium`,label:`Medium`},{id:`strong`,label:`Strong`}],xe=[0,3,5,8],A=[{id:`off`,label:`None`},{id:`rain`,label:`Rain`},{id:`brown`,label:`Brown`},{id:`vinyl`,label:`Vinyl`}],j=new be,M=`focus`,N=!1,P=!1,F=!1,I=!1,L=!1,R=``,z=``,B=[!1,!1,!1],V=``,H=``,U=``,W=``,G=document.getElementById(`main-view`),Se=document.getElementById(`modal-root`),Ce=document.getElementById(`break-overlay-root`),we=document.getElementById(`toast-region`),Te=document.getElementById(`live-pill`),Ee=document.getElementById(`live-pill-dot`),De=document.getElementById(`live-pill-text`),Oe=document.getElementById(`parking-badge`);function K(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function q(e){let t=Math.max(0,Math.floor(e)),n=Math.floor(t/3600),r=Math.floor(t%3600/60),i=t%60;return n>0?`${n}:${String(r).padStart(2,`0`)}:${String(i).padStart(2,`0`)}`:`${String(r).padStart(2,`0`)}:${String(i).padStart(2,`0`)}`}function J(e){if(e<60)return`${e}m`;let t=Math.floor(e/60),n=e%60;return n===0?`${t}h`:`${t}h ${n}m`}function ke(e){if(e.paused)return`Paused`;if(e.earRestActive)return`Ear rest · ${q(e.earRestRemainingSeconds)} left`;let t=e.telemetry;if(e.blindedArm?.blinded&&!e.tuningOverridden)return t.onRampActive?`Personal tuning · warming up (${q(t.onRampRemainingSecs)})`:`Personal tuning active`;if(t.onRampActive&&t.targetHz>0)return`ISO warm-up · ${t.currentHz.toFixed(1)} → ${t.targetHz.toFixed(1)} Hz · ${q(t.onRampRemainingSecs)}`;if(t.currentHz>.2){let e=t.currentHz>=13?`Beta`:t.currentHz>=9.5?`Alpha`:t.currentHz>=7.5?`Alpha-Theta`:`Theta`;return`${t.currentHz.toFixed(1)} Hz ${e} · Locked`}return`Unmodulated steady bed`}function Ae(e){return JSON.stringify({tab:M,stage:e.stage,paused:e.paused,worldId:e.worldId,plannedMinutes:e.plannedMinutes,firstStepDone:e.firstStepDone,earRestActive:e.earRestActive,previewWorldId:e.previewWorldId,loadingWorldId:e.loadingWorldId,tuningOverridden:e.tuningOverridden,blinded:!!e.blindedArm?.blinded,prefs:e.prefs,resumeNote:e.resumeNote,catalogLen:e.catalog.length,parkingCount:e.parking.length,parkingDone:e.parking.filter(e=>e.done).length,todaySessions:e.today.todaySessions.length,scoredBlocks:e.insights.proof.scored_blocks,calSource:e.calendar.source_name,calNext:e.calendar.next_event?.id??null,calFit:e.calendar.suggested_fit_minutes,asrsOpen:I,exportInt:L})}function je(e,t){let n=t.worldId===e.id,r=t.previewWorldId===e.id,i=t.loadingWorldId===e.id,a=e.kind===`musical`?`Musical`:`Textural`,o=e.bpm>0?`${Math.round(e.bpm)} BPM`:`Beatless`;return`
    <div class="world-card ${n?`is-selected`:``}" data-select-world="${K(e.id)}" role="button" tabindex="0" aria-pressed="${n}">
      <div class="world-card-top">
        <div>
          <div class="world-title">${K(e.name)}</div>
          <div class="world-desc">${K(e.description)}</div>
        </div>
        <button
          type="button"
          class="preview-btn"
          data-preview-world="${K(e.id)}"
          aria-pressed="${r}"
          title="${r?`Stop preview`:`Preview 14s full-focus mix`}"
          aria-label="${r?`Stop ${K(e.name)} preview`:`Preview ${K(e.name)}`}"
        >
          ${i?`<span class="num" style="font-size:10px;font-weight:700" data-loading-pct="${K(e.id)}">${t.loadingPct}%</span>`:r?`<span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>`:`<svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3.5 2.2v9.6L11.8 7 3.5 2.2z"/></svg>`}
        </button>
      </div>
      <div class="world-science">${K(e.science)}</div>
      <div class="world-meta">
        <span class="pill">${a}</span>
        <span class="pill num">${o}</span>
        ${n?`<span class="pill is-live">Selected</span>`:``}
      </div>
    </div>
  `}function Me(e){let t=e.catalog.filter(e=>e.category===`focus`),n=e.catalog.filter(e=>e.category===`ease_in`),r=O.find(t=>t.id===e.prefs.mental_goal)??O[0],i=e.calendar,a=[25,45,60,90],o=i.suggested_fit_minutes,s=e.loadingWorldId!==null&&e.previewWorldId===null;return`
    <div class="stack-lg">
      ${e.prefs.habit_cue?`<div class="habit-whisper">
              <span class="dot" data-tone="live"></span>
              <span>Cue: ${K(e.prefs.habit_cue)}</span>
            </div>`:``}

      ${e.resumeNote?`<div class="banner-strip">
              <div>
                <span class="label" style="display:block;margin-bottom:2px">Pick up where you left off</span>
                <span>${K(e.resumeNote)}</span>
              </div>
              <div style="display:flex;gap:6px">
                <button type="button" class="btn btn-quiet btn-sm" id="use-resume-btn">Use as first step</button>
                <button type="button" class="btn btn-text btn-sm" id="clear-resume-btn">Dismiss</button>
              </div>
            </div>`:``}

      ${i.enabled&&(i.in_event_now||i.next_event)?`<div class="banner-strip">
              <div>
                <span class="label" style="display:block;margin-bottom:2px">Calendar · ${K(i.source_name||`Local`)}</span>
                ${i.in_event_now?`<span>In progress: <strong>${K(i.in_event_now)}</strong></span>`:`<span>Next: <strong>${K(i.next_event.summary)}</strong> at ${K(i.next_event.start_label)} (in ${i.next_event.minutes_until}m)</span>`}
              </div>
              ${o?`<button type="button" class="btn btn-quiet btn-sm" id="fit-calendar-btn">Fit ${o}m</button>`:``}
            </div>`:``}

      <section class="stack-sm">
        <div class="section-head">
          <span class="label">Focus Intention</span>
          <span class="subtle" style="font-size:12px">Optional · stays on your device</span>
        </div>
        <div class="inputs-grid">
          <input
            type="text"
            class="field"
            id="intention-input"
            placeholder="What are you working on?"
            value="${K(R)}"
            maxlength="140"
          />
          <input
            type="text"
            class="field"
            id="first-step-input"
            placeholder="2-minute first step to start immediately..."
            value="${K(z)}"
            maxlength="120"
          />
        </div>
      </section>

      <section>
        <div class="section-head">
          <span class="label">Focus Soundscapes</span>
          <span class="subtle" style="font-size:12px">Click play to preview full neural focus mix</span>
        </div>
        <div class="worlds-grid">
          ${t.map(t=>je(t,e)).join(``)}
        </div>
      </section>

      ${n.length>0?`<section>
              <div class="section-head">
                <span class="label">Ease In &amp; Unwind</span>
                <span class="subtle" style="font-size:12px">Gentle acoustic warmth for decompression</span>
              </div>
              <div class="worlds-grid">
                ${n.map(t=>je(t,e)).join(``)}
              </div>
            </section>`:``}

      <section class="card stack-md">
        <div>
          <div class="section-head">
            <span class="label">Mental Goal</span>
            <span class="pill num">${K(r.band)}</span>
          </div>
          <div class="seg" role="group" aria-label="Mental goal">
            ${O.map(t=>`
                <button type="button" data-goal="${t.id}" aria-pressed="${e.prefs.mental_goal===t.id}">
                  <span>${t.label}</span>
                  <span class="seg-sub">${t.band.split(` `)[0]} Hz</span>
                </button>
              `).join(``)}
          </div>
          <p class="muted" style="font-size:12.5px;margin-top:8px">${K(r.hint)}</p>
        </div>

        <div class="control-pair">
          <div>
            <div class="section-head"><span class="label">Session Mode</span></div>
            <div class="seg" role="group" aria-label="Session mode">
              <button type="button" data-mode="adaptive" aria-pressed="${e.prefs.mode===`adaptive`}">Adaptive</button>
              <button type="button" data-mode="classic" aria-pressed="${e.prefs.mode===`classic`}">Classic Timer</button>
            </div>
          </div>

          <div>
            <div class="section-head">
              <span class="label">${e.prefs.mode===`classic`?`Block Length`:`Flow Pacing`}</span>
            </div>
            ${e.prefs.mode===`classic`?`<div class="length-pills">
                    ${a.map(t=>`
                          <button type="button" class="chip num" data-length="${t}" aria-pressed="${e.plannedMinutes===t}">${t}m</button>
                        `).join(``)}
                    ${o&&!a.includes(o)?`<button type="button" class="chip num" data-length="${o}" aria-pressed="${e.plannedMinutes===o}">Fit ${o}m</button>`:``}
                  </div>`:`<p class="muted" style="font-size:12.5px;padding-top:4px">Plays continuously with gentle 50m ear rests &amp; break offers.</p>`}
          </div>
        </div>
      </section>

      <details class="drawer" id="tune-drawer" ${P?`open`:``}>
        <summary>
          <span>Acoustic Tuning &amp; Texture</span>
          <span class="muted num" style="font-size:12.5px">
            Pulse: ${k.find(t=>t.id===e.prefs.focus_intensity)?.label} · Warm-up: ${e.prefs.on_ramp_minutes}m · Vol ${Math.round(e.prefs.volume*100)}%
          </span>
        </summary>
        <div class="drawer-body">
          <div class="control-pair">
            <div>
              <div class="section-head"><span class="label">Neural Pulse Depth</span></div>
              <div class="seg">
                ${k.map(t=>`<button type="button" data-pulse="${t.id}" aria-pressed="${e.prefs.focus_intensity===t.id}">${t.label}</button>`).join(``)}
              </div>
            </div>
            <div>
              <div class="section-head"><span class="label">ISO Warm-Up Ramp</span></div>
              <div class="seg">
                ${xe.map(t=>`<button type="button" data-warmup="${t}" aria-pressed="${e.prefs.on_ramp_minutes===t}">${t===0?`Instant`:`${t} min`}</button>`).join(``)}
              </div>
            </div>
          </div>

          <div class="control-pair">
            <div>
              <div class="section-head">
                <span class="label">Background Texture</span>
                <span class="muted num" style="font-size:12px">${e.prefs.underlay_style===`off`?`Off`:`${Math.round(e.prefs.underlay_level*100)}%`}</span>
              </div>
              <div class="seg">
                ${A.map(t=>`<button type="button" data-underlay="${t.id}" aria-pressed="${e.prefs.underlay_style===t.id}">${t.label}</button>`).join(``)}
              </div>
              ${e.prefs.underlay_style===`off`?``:`<input type="range" id="underlay-level-slider" min="0.05" max="0.85" step="0.02" value="${e.prefs.underlay_level}" style="--p:${Math.round((e.prefs.underlay_level-.05)/.8*100)}%;margin-top:8px" aria-label="Background texture level" />`}
            </div>

            <div>
              <div class="section-head">
                <span class="label">Tone Warmth</span>
                <span class="muted" style="font-size:12px">${e.prefs.tone_warmth<-.15?`Warmer`:e.prefs.tone_warmth>.15?`Brighter`:`Balanced`}</span>
              </div>
              <input type="range" class="centered" id="tone-slider" min="-1" max="1" step="0.05" value="${e.prefs.tone_warmth}" aria-label="Tone warmth" />
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-3)">
                <span>Warm</span><span>Balanced</span><span>Crisp</span>
              </div>
            </div>
          </div>

          <div class="row" style="padding:4px 0;min-height:0">
            <div class="row-text">
              <strong>Chatter Shield</strong>
              <span>Soft speech-band masking (500–2500 Hz) for open offices or cafes</span>
            </div>
            <label class="switch">
              <input type="checkbox" id="shield-toggle" ${e.prefs.speech_shield?`checked`:``} />
              <span></span>
            </label>
          </div>

          <div>
            <div class="section-head">
              <span class="label">Master Volume</span>
              <span class="muted num" id="ready-vol-label" style="font-size:12px">${Math.round(e.prefs.volume*100)}%</span>
            </div>
            <input type="range" id="volume-slider" min="0" max="1" step="0.01" value="${e.prefs.volume}" style="--p:${Math.round(e.prefs.volume*100)}%" aria-label="Master volume" />
          </div>
        </div>
      </details>

      ${e.prefs.preflight_check?`<div class="preflight-strip">
              <span class="label" style="align-self:center">Pre-flight</span>
              <label><input type="checkbox" data-preflight="0" ${B[0]?`checked`:``} /> Phone out of reach</label>
              <label><input type="checkbox" data-preflight="1" ${B[1]?`checked`:``} /> Notifications muted</label>
              <label><input type="checkbox" data-preflight="2" ${B[2]?`checked`:``} /> Water nearby</label>
            </div>`:``}

      <div class="start-bar">
        <div class="muted" style="font-size:12.5px">
          100% local Rust WebAssembly audio · Runs uninterrupted while you work in other apps
        </div>
        <button type="button" class="btn btn-primary btn-lg" id="start-session-btn" ${s?`disabled`:``}>
          ${s?`Preparing audio (${e.loadingPct}%)...`:`Start ${e.prefs.mode===`classic`&&e.plannedMinutes?`${e.plannedMinutes}m `:``}Focus`}
        </button>
      </div>
    </div>
  `}function Ne(e){let t=e.catalog.filter(e=>e.category!==`break`),n=e.catalog.find(t=>t.id===e.worldId),r=e.remainingSeconds===null?e.elapsedSeconds:e.remainingSeconds,i=!(!e.blindedArm?.blinded||e.tuningOverridden),a=Math.min(100,Math.round(e.earLoadMinutes/50*100));return`
    <div class="hud-stage">
      <section class="hud-hero">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center">
          <span class="pill ${e.paused?`is-warn`:e.earRestActive?`is-rest`:`is-live`}" id="hud-telemetry-pill">
            <span class="dot" data-tone="${e.paused?`paused`:e.earRestActive?`rest`:`live`}"></span>
            <span class="num" id="hud-telemetry-text">${K(ke(e))}</span>
          </span>
          <span class="pill">${K(n?.name??e.worldId)}</span>
        </div>

        <div class="hud-halo ${e.paused?`is-paused`:``} ${e.earRestActive?`is-rest`:``}" id="hud-halo">
          <div>
            <div class="hud-clock num" id="hud-clock">${q(r)}</div>
            <div class="hud-subclock num" id="hud-subclock">
              ${e.remainingSeconds===null?`Adaptive flow`:`Remaining of ${e.plannedMinutes}m`}
            </div>
          </div>
        </div>

        ${e.intention?`<div class="hud-intention">${K(e.intention)}</div>`:``}

        ${e.firstStep?`<button type="button" class="first-step-strip ${e.firstStepDone?`is-done`:``}" id="toggle-first-step-btn">
                <span>${e.firstStepDone?`✓`:`○`}</span>
                <span>${K(e.firstStep)}</span>
              </button>`:``}

        <div class="transport-row">
          <button type="button" class="btn btn-primary" id="pause-btn">
            <span>${e.paused?`Resume`:`Pause`}</span>
            <kbd>Space</kbd>
          </button>
          <button type="button" class="btn btn-quiet" id="take-break-btn">Take break</button>
          <button type="button" class="btn btn-quiet" id="ear-rest-btn" ${e.earRestActive?`disabled`:``}>
            <span>${e.earRestActive?`Resting ears`:`Rest ears`}</span>
            <kbd>R</kbd>
          </button>
          <button type="button" class="btn btn-text" id="end-session-btn">End</button>
        </div>

        <div class="volume-row">
          <span>Vol</span>
          <input type="range" id="volume-slider" min="0" max="1" step="0.01" value="${e.prefs.volume}" style="--p:${Math.round(e.prefs.volume*100)}%" aria-label="Volume" />
          <span class="num" id="hud-vol-label">${Math.round(e.prefs.volume*100)}%</span>
        </div>
      </section>

      <section class="card stack-md">
        <div>
          <div class="section-head">
            <span class="label">Soundscape · 4s Crossfade</span>
            ${e.loadingWorldId?`<span class="muted num" style="font-size:12px" id="hud-loading-label">Loading ${e.loadingPct}%...</span>`:``}
          </div>
          <div class="world-switcher">
            ${t.map(t=>`
                  <button type="button" class="chip" data-live-world="${K(t.id)}" aria-pressed="${e.worldId===t.id}">
                    ${K(t.name)}
                  </button>
                `).join(``)}
          </div>
        </div>

        <div class="control-pair">
          <div>
            <div class="section-head"><span class="label">Goal</span></div>
            <div class="seg">
              ${O.map(t=>`<button type="button" data-goal="${t.id}" aria-pressed="${e.prefs.mental_goal===t.id}">${t.label}</button>`).join(``)}
            </div>
          </div>

          <div>
            <div class="section-head"><span class="label">Pulse Strength</span></div>
            ${i?`<div class="blinded-banner">
                    <span>Blinded A/B tuning active</span>
                    <button type="button" class="btn btn-quiet btn-sm" id="override-tuning-btn">Override</button>
                  </div>`:`<div class="seg">
                    ${k.map(t=>`<button type="button" data-pulse="${t.id}" aria-pressed="${e.prefs.focus_intensity===t.id}">${t.label}</button>`).join(``)}
                  </div>`}
          </div>
        </div>
      </section>

      <details class="drawer" id="adjust-drawer" ${F?`open`:``}>
        <summary>
          <span>Shape Mix &amp; Live Feedback</span>
          <span class="muted num" style="font-size:12.5px">Ear load: <span id="ear-load-summary">${e.earLoadMinutes}</span>/50m</span>
        </summary>
        <div class="drawer-body">
          <div>
            <div class="section-head"><span class="label">How's it going?</span></div>
            <div class="feedback-chips">
              <button type="button" class="chip" data-feedback="in_the_zone">In flow</button>
              <button type="button" class="chip" data-feedback="drifting">Drifting</button>
              <button type="button" class="chip" data-feedback="tired">Tired</button>
              <button type="button" class="chip" data-feedback="too_much">Too intense</button>
              <button type="button" class="chip" data-feedback="too_little">Need more drive</button>
            </div>
          </div>

          <div class="control-pair">
            <div>
              <div class="section-head"><span class="label">Background Layer</span></div>
              <div class="seg">
                ${A.map(t=>`<button type="button" data-underlay="${t.id}" aria-pressed="${e.prefs.underlay_style===t.id}">${t.label}</button>`).join(``)}
              </div>
              ${e.prefs.underlay_style===`off`?``:`<input type="range" id="underlay-level-slider" min="0.05" max="0.85" step="0.02" value="${e.prefs.underlay_level}" style="--p:${Math.round((e.prefs.underlay_level-.05)/.8*100)}%;margin-top:8px" aria-label="Background level" />`}
            </div>
            <div>
              <div class="section-head"><span class="label">Tone Tilt</span></div>
              <input type="range" class="centered" id="tone-slider" min="-1" max="1" step="0.05" value="${e.prefs.tone_warmth}" aria-label="Tone warmth" />
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-3)">
                <span>Warm</span><span>Balanced</span><span>Crisp</span>
              </div>
            </div>
          </div>

          ${i?``:`<div class="row" style="padding:2px 0;min-height:0">
                  <div class="row-text">
                    <strong>Chatter Shield</strong>
                    <span>Gentle voice-band masking (500–2500 Hz)</span>
                  </div>
                  <label class="switch">
                    <input type="checkbox" id="shield-toggle" ${e.prefs.speech_shield?`checked`:``} />
                    <span></span>
                  </label>
                </div>`}

          <div>
            <div class="section-head">
              <span class="label">Listening Ear Load</span>
              <span class="muted num" style="font-size:12px" id="ear-load-detail">${e.earLoadMinutes} / 50 min</span>
            </div>
            <div class="meter-track"><div class="meter-fill" id="ear-load-bar" style="width:${a}%"></div></div>
          </div>
        </div>
      </details>
    </div>
  `}function Pe(e){let{today:t,insights:n}=e,r=Math.max(30,...n.days.map(e=>e.focused_minutes)),i=n.proof,a=n.rhythm,o=Math.min(100,Math.round(i.scored_blocks/i.lock_target*100));return`
    <div class="stack-lg">
      <section class="stats-grid">
        <div class="stat-tile">
          <div class="stat-value num">${J(t.focusedMinutes)}</div>
          <div class="stat-label">Focused today</div>
        </div>
        <div class="stat-tile">
          <div class="stat-value num">${t.completedBlocks}</div>
          <div class="stat-label">Blocks completed</div>
        </div>
        <div class="stat-tile">
          <div class="stat-value num">${t.breaksTaken}</div>
          <div class="stat-label">Breaks taken</div>
        </div>
        <div class="stat-tile">
          <div class="stat-value num">${J(n.week_focused_minutes)}</div>
          <div class="stat-label">7-day total</div>
        </div>
      </section>

      <section class="card stack-md">
        <div class="section-head">
          <span class="label">Last 7 Days</span>
          <span class="muted num" style="font-size:12.5px">${n.week_sessions} completed blocks · ${n.week_ear_rests} ear rests</span>
        </div>
        <div class="chart-bars">
          ${n.days.map((e,t)=>{let n=Math.round(e.focused_minutes/r*100);return`
                <div class="chart-col ${t===6?`is-today`:``}">
                  <span class="chart-val num">${e.focused_minutes>0?`${e.focused_minutes}m`:`—`}</span>
                  <div class="chart-bar-wrap">
                    <div class="chart-bar" style="height:${e.focused_minutes>0?Math.max(6,n):0}%"></div>
                  </div>
                  <span class="chart-day">${K(e.label)}</span>
                </div>
              `}).join(``)}
        </div>
      </section>

      <div class="insights-two">
        <section class="card stack-md">
          <div class="section-head">
            <span class="label">What Works For You</span>
            <span class="pill">${K(i.phase_label)}</span>
          </div>
          <p style="font-size:13.5px;line-height:1.5">${K(i.verdict)}</p>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px" class="muted num">
              <span>Calibration progress</span>
              <span>${i.scored_blocks} / ${i.lock_target} blocks</span>
            </div>
            <div class="meter-track"><div class="meter-fill" style="width:${o}%"></div></div>
          </div>
          ${i.pulse_on_blocks>0||i.pulse_off_blocks>0?`<div style="display:flex;gap:14px;font-size:12.5px" class="muted num">
                  <span>Pulse on: ${i.pulse_on_mean===null?`—`:`${Math.round(i.pulse_on_mean*100)}%`} (${i.pulse_on_blocks})</span>
                  <span>Pulse off: ${i.pulse_off_mean===null?`—`:`${Math.round(i.pulse_off_mean*100)}%`} (${i.pulse_off_blocks})</span>
                </div>`:``}
          <div style="display:flex;justify-content:flex-end">
            <button type="button" class="btn btn-text btn-sm" id="reset-learner-btn">Reset calibration</button>
          </div>
        </section>

        <section class="card stack-md">
          <div class="section-head">
            <span class="label">Your Focus Rhythm</span>
            ${a.recommended_minutes?`<span class="pill num">Sweet spot: ${a.recommended_minutes}m</span>`:``}
          </div>
          <p style="font-size:13.5px;line-height:1.5">${K(a.current_period_note)}</p>
          <div class="period-grid">
            ${a.periods.map(e=>`
                  <div class="period-tile ${a.peak_period===e.label?`is-peak`:``}">
                    <strong style="font-size:12px">${K(e.label)}</strong>
                    <span class="num" style="font-size:15px;font-weight:600">${e.blocks>0?`${e.avg_score_pct}%`:`—`}</span>
                    <span class="subtle num" style="font-size:11px">${e.blocks} blk</span>
                  </div>
                `).join(``)}
          </div>
        </section>
      </div>

      <div class="insights-two">
        <section class="card stack-sm">
          <div class="section-head">
            <span class="label">Soundscapes This Week</span>
          </div>
          ${n.worlds.length===0?`<p class="muted" style="font-size:13px">Finish a focus block to see which soundscapes help you stay in flow.</p>`:`<div>
                  ${n.worlds.map(e=>`
                        <div class="list-item">
                          <div>
                            <strong>${K(e.world)}</strong>
                            <div class="muted" style="font-size:12px">${e.positive_reports} productive check-ins</div>
                          </div>
                          <span class="num" style="font-weight:600">${J(e.focused_minutes)}</span>
                        </div>
                      `).join(``)}
                </div>`}
        </section>

        <section class="card stack-sm">
          <div class="section-head">
            <span class="label">Parking Lot</span>
            <button type="button" class="btn btn-quiet btn-sm" id="open-parking-today-btn">Add thought</button>
          </div>
          ${e.parking.length===0?`<p class="muted" style="font-size:13px">Press <kbd>J</kbd> anytime during focus to park stray thoughts without losing momentum.</p>`:`<div>
                  ${e.parking.slice(0,8).map(e=>`
                        <div class="list-item">
                          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;min-width:0;${e.done?`text-decoration:line-through;opacity:0.55`:``}">
                            <input type="checkbox" data-toggle-parking="${e.id}" ${e.done?`checked`:``} />
                            <span style="overflow:hidden;text-overflow:ellipsis">${K(e.text)}</span>
                          </label>
                          <button type="button" class="btn btn-text btn-sm" data-delete-parking="${e.id}" aria-label="Remove">×</button>
                        </div>
                      `).join(``)}
                </div>`}
        </section>
      </div>

      ${t.todaySessions.length>0?`<section class="card stack-sm">
              <div class="section-head"><span class="label">Today's Blocks</span></div>
              <div>
                ${t.todaySessions.map(t=>{let n=e.catalog.find(e=>e.id===t.world)?.name??t.world,r=new Date(t.started_at).toLocaleTimeString([],{hour:`numeric`,minute:`2-digit`});return`
                      <div class="list-item">
                        <div>
                          <strong>${K(t.intention||n)}</strong>
                          <div class="muted" style="font-size:12px">${r} · ${K(n)} · ${t.goal.replace(`_`,` `)}${t.rating?` · ${t.rating}`:``}</div>
                        </div>
                        <span class="num" style="font-weight:600">${J(Math.max(1,Math.round(t.focused_seconds/60)))}</span>
                      </div>
                    `}).join(``)}
              </div>
            </section>`:``}

      <section class="card" style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
        <div class="stack-sm">
          <span class="label">Local Data Export</span>
          <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
            <input type="checkbox" id="export-intentions-cb" ${L?`checked`:``} />
            <span>Include session intention text in JSON export</span>
          </label>
        </div>
        <div style="display:flex;gap:8px">
          <button type="button" class="btn btn-quiet" id="export-json-btn">Export JSON</button>
          <button type="button" class="btn btn-quiet" id="export-csv-btn">Export CSV</button>
        </div>
      </section>
    </div>
  `}function Fe(e){let t=e.prefs,n=e.calendar,r=t.asrs_answers??[-1,-1,-1,-1,-1,-1];return`
    <div class="stack-lg">
      <section>
        <div class="section-head"><span class="label">Sessions &amp; Ear Health</span></div>
        <div class="group">
          <div class="row">
            <div class="row-text">
              <strong>Ear rests after 50 minutes</strong>
              <span>Suggest a 3-minute soft acoustic breather without pausing your timer</span>
            </div>
            <label class="switch">
              <input type="checkbox" data-pref-bool="ear_rests" ${t.ear_rests?`checked`:``} />
              <span></span>
            </label>
          </div>
          <div class="row">
            <div class="row-text">
              <strong>Silent breaks</strong>
              <span>Pause audio completely during breaks instead of playing Break Air meadow</span>
            </div>
            <label class="switch">
              <input type="checkbox" data-pref-bool="silent_breaks" ${t.silent_breaks?`checked`:``} />
              <span></span>
            </label>
          </div>
          <div class="row">
            <div class="row-text">
              <strong>Start ritual chime</strong>
              <span>Soft acoustic cue + 10s grounding exhale when starting a focus block</span>
            </div>
            <label class="switch">
              <input type="checkbox" data-pref-bool="start_ritual" ${t.start_ritual?`checked`:``} />
              <span></span>
            </label>
          </div>
          <div class="row">
            <div class="row-text">
              <strong>Flow protection</strong>
              <span>Keep acoustic transitions extra gradual during sustained uninterrupted work</span>
            </div>
            <label class="switch">
              <input type="checkbox" data-pref-bool="flow_protection" ${t.flow_protection?`checked`:``} />
              <span></span>
            </label>
          </div>
          <div class="row">
            <div class="row-text">
              <strong>Strict in-tab Focus Anchor</strong>
              <span>Gently dim audio if you leave this browser tab (keep OFF if you work in other apps or tabs)</span>
            </div>
            <label class="switch">
              <input type="checkbox" data-pref-bool="focus_anchor" ${t.focus_anchor?`checked`:``} />
              <span></span>
            </label>
          </div>
        </div>
      </section>

      <section>
        <div class="section-head"><span class="label">Personal Tuning &amp; Routine</span></div>
        <div class="group">
          <div class="row">
            <div class="row-text">
              <strong>Blinded personal A/B tuning</strong>
              <span>Tests pulse on vs. off over 10 blocks in Adaptive mode to find what objectively boosts your focus</span>
            </div>
            <label class="switch">
              <input type="checkbox" data-pref-bool="personal_tuning" ${t.personal_tuning?`checked`:``} />
              <span></span>
            </label>
          </div>
          <div class="row">
            <div class="row-text">
              <strong>Pre-flight check</strong>
              <span>Show a lightweight 3-item readiness strip before starting a session</span>
            </div>
            <label class="switch">
              <input type="checkbox" data-pref-bool="preflight_check" ${t.preflight_check?`checked`:``} />
              <span></span>
            </label>
          </div>
          <div class="row" style="flex-wrap:wrap">
            <div class="row-text">
              <strong>Habit cue</strong>
              <span>Short trigger phrase shown above your setup (e.g. "After morning coffee")</span>
            </div>
            <input
              type="text"
              class="field"
              id="habit-cue-input"
              style="max-width:260px;height:34px"
              placeholder="Optional habit cue..."
              value="${K(t.habit_cue)}"
              maxlength="80"
            />
          </div>
        </div>

        <details class="drawer" id="asrs-drawer" style="margin-top:10px" ${I?`open`:``}>
          <summary>
            <span>Optional WHO ASRS-6 Focus Profile</span>
            <span class="muted" style="font-size:12px">
              ${t.asrs_answers?`Saved · informs tuning prior`:`Not filled · 100% private`}
            </span>
          </summary>
          <div class="drawer-body">
            <p class="muted" style="font-size:12.5px">
              Six brief questions from the WHO Adult Self-Report Scale. Used solely as a gentle starting prior for neural pulse depth — never leaves your browser.
            </p>
            <div>
              ${ee.map((e,t)=>`
                  <div class="asrs-q">
                    <p>${t+1}. ${K(e)}</p>
                    <div class="seg">
                      ${te.map((e,n)=>`
                          <button type="button" data-asrs-q="${t}" data-asrs-v="${n}" aria-pressed="${r[t]===n}">
                            ${e}
                          </button>
                        `).join(``)}
                    </div>
                  </div>
                `).join(``)}
            </div>
            <div style="display:flex;gap:8px;justify-content:flex-end">
              ${t.asrs_answers?`<button type="button" class="btn btn-text btn-sm" id="clear-asrs-btn">Clear answers</button>`:``}
              <button type="button" class="btn btn-primary btn-sm" id="save-asrs-btn">Save focus profile</button>
            </div>
          </div>
        </details>
      </section>

      <section>
        <div class="section-head"><span class="label">Offline Calendar (.ics)</span></div>
        <div class="group">
          <div class="row" style="flex-wrap:wrap">
            <div class="row-text">
              <strong>${n.enabled?K(n.source_name||`calendar.ics`):`Import local .ics calendar`}</strong>
              <span>
                ${n.enabled?`${n.today_events.length} event${n.today_events.length===1?``:`s`} today · enables 1-click Fit Xm &amp; 5m pre-meeting wrap-up`:`Parsed 100% offline in your browser to fit focus blocks before meetings`}
              </span>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <label class="btn btn-quiet btn-sm" style="cursor:pointer">
                <span>${n.enabled?`Replace .ics`:`Choose .ics file`}</span>
                <input type="file" id="ics-file-input" accept=".ics,text/calendar" hidden />
              </label>
              ${n.enabled?`<button type="button" class="btn btn-text btn-sm" id="clear-ics-btn">Remove</button>`:``}
            </div>
          </div>
          ${n.enabled&&n.open_windows.length>0?`<div class="row">
                  <div class="row-text">
                    <strong>Open focus windows today</strong>
                    <span>${n.open_windows.map(e=>`${e.label} (${e.minutes}m)`).join(` · `)}</span>
                  </div>
                </div>`:``}
        </div>
      </section>

      <section>
        <div class="section-head"><span class="label">Evening, Theme &amp; Notifications</span></div>
        <div class="group">
          <div class="row">
            <div class="row-text">
              <strong>Circadian evening warmth</strong>
              <span>Softens brightness &amp; high-beta pulse after ${t.evening_start_hour}:00 for easier sleep</span>
            </div>
            <label class="switch">
              <input type="checkbox" data-pref-bool="circadian_evening" ${t.circadian_evening?`checked`:``} />
              <span></span>
            </label>
          </div>
          <div class="row">
            <div class="row-text">
              <strong>Appearance</strong>
              <span>Calm studio light or dark mode</span>
            </div>
            <div class="seg" style="width:220px">
              <button type="button" data-theme-choice="system" aria-pressed="${t.theme===`system`}">System</button>
              <button type="button" data-theme-choice="light" aria-pressed="${t.theme===`light`}">Light</button>
              <button type="button" data-theme-choice="dark" aria-pressed="${t.theme===`dark`}">Dark</button>
            </div>
          </div>
          <div class="row">
            <div class="row-text">
              <strong>Browser notifications</strong>
              <span>Silent break reminders &amp; 5-minute meeting nudges while working in other apps</span>
            </div>
            <button type="button" class="btn btn-quiet btn-sm" id="notif-btn">
              ${t.notifications_enabled?`Enabled`:`Enable`}
            </button>
          </div>
        </div>
      </section>

      <section class="card stack-sm">
        <span class="label">Keyboard Shortcuts</span>
        <div class="shortcuts-grid">
          <div class="shortcut-item"><span>Pause / Resume</span><kbd>Space</kbd></div>
          <div class="shortcut-item"><span>Quick Parking Lot</span><kbd>J</kbd></div>
          <div class="shortcut-item"><span>3-min Ear Rest</span><kbd>R</kbd></div>
          <div class="shortcut-item"><span>Skip Break</span><kbd>S</kbd></div>
          <div class="shortcut-item"><span>Focus View</span><kbd>N</kbd></div>
          <div class="shortcut-item"><span>Close Modal</span><kbd>Esc</kbd></div>
        </div>
      </section>
    </div>
  `}function Ie(e){if(e.stage!==`break`)return``;let t=e.breakPhase,n=t===`release`?{title:`Release tension · 0.1 Hz breath`,body:`Follow the orb: inhale slowly for 4 seconds as it expands, exhale softly for 6 seconds as it settles.`,still:!1}:t===`deep_rest`?{title:e.isLongBreak?`Long recharge · let your mind wander`:`Deep rest · eyes off the screen`,body:`Look 20 feet away, stretch your shoulders, or grab water. Unstructured rest consolidates what you just built.`,still:!0}:{title:`Gentle re-entry`,body:e.resumeNote?`Returning soon. Next up: “${e.resumeNote}”.`:`A warm chime will bring you back in a moment. Take one clear breath before returning.`,still:!0};return`
    <div class="break-overlay" role="dialog" aria-modal="true" aria-label="Guided recovery break">
      <div class="break-card">
        <div class="break-phases">
          <span class="break-phase-pill ${t===`release`?`is-active`:``}">1 · Release</span>
          <span class="break-phase-pill ${t===`deep_rest`?`is-active`:``}">2 · Deep Rest</span>
          <span class="break-phase-pill ${t===`reentry`?`is-active`:``}">3 · Re-Entry</span>
        </div>

        <div class="breath-orb-wrap">
          <div class="breath-orb ${n.still?`is-still`:``}"></div>
          <div class="break-clock num" id="break-clock">${q(e.breakRemainingSeconds)}</div>
        </div>

        <div class="stack-sm">
          <h2 class="break-guide-title">${K(n.title)}</h2>
          <p class="break-guide-body">${K(n.body)}</p>
        </div>

        <div class="break-actions">
          <button type="button" class="btn btn-quiet" id="break-extend-btn">+5 minutes</button>
          <button type="button" class="btn btn-quiet" id="break-pause-btn">${e.paused?`Resume`:`Pause`}</button>
          <button type="button" class="btn btn-text" style="color:rgba(237,237,240,0.7)" id="break-skip-btn">
            <span>Skip break</span>
            <kbd>S</kbd>
          </button>
        </div>
      </div>
    </div>
  `}function Le(e){if(N)return`
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Quick parking lot">
          <div class="section-head" style="margin:0">
            <strong>Park a stray thought</strong>
            <button type="button" class="btn btn-text btn-sm" id="close-parking-btn">Esc</button>
          </div>
          <p class="muted" style="font-size:12.5px">Capture it fast so your working memory stays completely clear.</p>
          <form id="parking-form" class="stack-sm">
            <input type="text" class="field" id="parking-input" placeholder="e.g., Email Alex about design review..." autofocus maxlength="160" />
            <div style="display:flex;justify-content:flex-end;gap:8px">
              <button type="button" class="btn btn-text btn-sm" id="cancel-parking-btn">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Park &amp; return</button>
            </div>
          </form>
        </div>
      </div>
    `;if(e.pendingCheckin){let t=e.pendingCheckin;return`
      <div class="modal-backdrop" id="checkin-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Block check-in">
          <div>
            <span class="label">Block complete · ${t.focused_minutes} min</span>
            <h3 style="margin-top:4px;font-size:17px">How did that block feel?</h3>
            ${t.blinded?`<p class="muted" style="font-size:12.5px;margin-top:4px">Your honest tap trains Sonoscape's blinded personal tuning.</p>`:``}
          </div>
          <input
            type="text"
            class="field"
            id="checkin-next-input"
            placeholder="Optional: next small step to pick up with..."
            value="${K(t.existing_next_step)}"
            maxlength="120"
          />
          <div class="rating-row">
            <button type="button" class="rating-btn" data-checkin-rating="scattered">
              <strong>Scattered</strong>
              <span>Hard to settle</span>
            </button>
            <button type="button" class="rating-btn" data-checkin-rating="progress">
              <strong>Progress</strong>
              <span>Steady work</span>
            </button>
            <button type="button" class="rating-btn" data-checkin-rating="done">
              <strong>Locked in</strong>
              <span>Deep flow</span>
            </button>
          </div>
          <div style="display:flex;justify-content:flex-end">
            <button type="button" class="btn btn-text btn-sm" id="skip-checkin-btn">Skip</button>
          </div>
        </div>
      </div>
    `}return``}function Re(e){let t=[];if(e.errorMessage&&t.push(`
      <div class="toast is-error" role="alert">
        <strong>Audio notice</strong>
        <span class="muted">${K(e.errorMessage)}</span>
      </div>
    `),e.meetingNudge){let n=e.meetingNudge;t.push(`
      <div class="toast">
        <strong>${K(n.summary)} in ${n.minutes_until}m (${K(n.start_label)})</strong>
        <span class="muted">Good moment to jot your next step and wrap up cleanly.</span>
        <div class="toast-actions">
          <button type="button" class="btn btn-primary btn-sm" id="toast-end-for-meeting">Wrap up now</button>
          <button type="button" class="btn btn-text btn-sm" id="toast-dismiss-meeting">Dismiss</button>
        </div>
      </div>
    `)}if(e.breakOffer){let n=e.breakOffer;t.push(`
      <div class="toast">
        <strong>${K(n.headline)}</strong>
        <span class="muted">${K(n.detail)}</span>
        <div class="toast-actions">
          <button type="button" class="btn btn-primary btn-sm" id="toast-take-break">Take ${n.break_minutes}m break</button>
          ${n.can_rest_audio?`<button type="button" class="btn btn-quiet btn-sm" id="toast-rest-ears">3m ear rest</button>`:``}
          <button type="button" class="btn btn-text btn-sm" id="toast-dismiss-offer">Not now</button>
        </div>
      </div>
    `)}return e.statusMessage&&t.push(`
      <div class="toast">
        <span>${K(e.statusMessage)}</span>
      </div>
    `),t.join(``)}function ze(e){document.querySelectorAll(`.nav-btn`).forEach(e=>{e.setAttribute(`aria-pressed`,String(e.dataset.nav===M))}),e.stage===`ready`?Te.hidden=!0:(Te.hidden=!1,Ee.dataset.tone=e.paused?`paused`:e.stage===`break`?`rest`:`live`,De.textContent=q(e.stage===`break`?e.breakRemainingSeconds:e.remainingSeconds===null?e.elapsedSeconds:e.remainingSeconds));let t=e.parking.filter(e=>!e.done).length;Oe.hidden=t===0,Oe.textContent=String(t)}function Be(e){if(ze(e),e.loadingWorldId){let t=document.querySelector(`[data-loading-pct="${e.loadingWorldId}"]`);t&&(t.textContent=`${e.loadingPct}%`);let n=document.getElementById(`hud-loading-label`);n&&(n.textContent=`Loading ${e.loadingPct}%...`);let r=document.getElementById(`start-session-btn`);r&&e.previewWorldId===null&&e.stage===`ready`&&(r.textContent=`Preparing audio (${e.loadingPct}%)...`)}if(e.stage===`work`&&M===`focus`){let t=document.getElementById(`hud-clock`);t&&(t.textContent=q(e.remainingSeconds===null?e.elapsedSeconds:e.remainingSeconds));let n=document.getElementById(`hud-telemetry-text`);n&&(n.textContent=ke(e));let r=document.getElementById(`hud-halo`);if(r){let t=e.paused?0:Math.min(1,e.telemetry.rms*3.8);r.style.setProperty(`--rms`,t.toFixed(3))}let i=document.getElementById(`ear-load-summary`);i&&(i.textContent=String(e.earLoadMinutes));let a=document.getElementById(`ear-load-detail`);a&&(a.textContent=`${e.earLoadMinutes} / 50 min`);let o=document.getElementById(`ear-load-bar`);o&&(o.style.width=`${Math.min(100,Math.round(e.earLoadMinutes/50*100))}%`)}if(e.stage===`break`){let t=document.getElementById(`break-clock`);t&&(t.textContent=q(e.breakRemainingSeconds))}}var Y=null;function X(e){Be(e);let t=Ae(e);t!==V&&(V=t,G.innerHTML=M===`focus`?e.stage===`work`?Ne(e):Me(e):M===`today`?Pe(e):Fe(e),Ve(e));let n=`${e.stage}:${e.breakPhase}:${e.paused}:${e.isLongBreak}:${e.resumeNote}`;n!==U&&(U=n,Ce.innerHTML=Ie(e),He());let r=`${N}:${e.pendingCheckin?.epoch??`none`}`;r!==H&&(H=r,Se.innerHTML=Le(e),Ue());let i=JSON.stringify([e.errorMessage,e.meetingNudge?.id,e.breakOffer?.id,e.statusMessage]);i!==W&&(W=i,we.innerHTML=Re(e),We())}function Ve(e){let t=document.getElementById(`intention-input`);t?.addEventListener(`input`,()=>{R=t.value,j.setDraftInputs(R,z)});let n=document.getElementById(`first-step-input`);n?.addEventListener(`input`,()=>{z=n.value,j.setDraftInputs(R,z)}),document.getElementById(`use-resume-btn`)?.addEventListener(`click`,()=>{z=e.resumeNote,j.setDraftInputs(R,z),V=``,X(j.snapshot())}),document.getElementById(`clear-resume-btn`)?.addEventListener(`click`,()=>j.clearResumeNote()),document.getElementById(`fit-calendar-btn`)?.addEventListener(`click`,()=>{let t=e.calendar.suggested_fit_minutes;t&&(j.updatePreferences({mode:`classic`}),j.setPlannedMinutes(t))}),G.querySelectorAll(`[data-select-world]`).forEach(e=>{let t=e.dataset.selectWorld,n=e=>{e.target.closest(`[data-preview-world]`)||j.selectWorld(t)};e.addEventListener(`click`,n),e.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),n(e))})}),G.querySelectorAll(`[data-preview-world]`).forEach(e=>{e.addEventListener(`click`,t=>{t.stopPropagation(),j.togglePreview(e.dataset.previewWorld)})}),G.querySelectorAll(`[data-live-world]`).forEach(e=>{e.addEventListener(`click`,()=>void j.switchWorldLive(e.dataset.liveWorld))}),G.querySelectorAll(`[data-goal]`).forEach(e=>{e.addEventListener(`click`,()=>j.updatePreferences({mental_goal:e.dataset.goal}))}),G.querySelectorAll(`[data-mode]`).forEach(e=>{e.addEventListener(`click`,()=>j.updatePreferences({mode:e.dataset.mode}))}),G.querySelectorAll(`[data-length]`).forEach(e=>{e.addEventListener(`click`,()=>j.setPlannedMinutes(Number(e.dataset.length)))}),G.querySelectorAll(`[data-pulse]`).forEach(e=>{e.addEventListener(`click`,()=>j.updatePreferences({focus_intensity:e.dataset.pulse}))}),G.querySelectorAll(`[data-warmup]`).forEach(e=>{e.addEventListener(`click`,()=>j.updatePreferences({on_ramp_minutes:Number(e.dataset.warmup)}))}),G.querySelectorAll(`[data-underlay]`).forEach(e=>{e.addEventListener(`click`,()=>j.updatePreferences({underlay_style:e.dataset.underlay}))});let r=document.getElementById(`volume-slider`);r?.addEventListener(`input`,()=>{let e=Number(r.value);r.style.setProperty(`--p`,`${Math.round(e*100)}%`);let t=document.getElementById(`hud-vol-label`)||document.getElementById(`ready-vol-label`);t&&(t.textContent=`${Math.round(e*100)}%`),j.audio.setVolume(e)}),r?.addEventListener(`change`,()=>j.updatePreferences({volume:Number(r.value)}));let i=document.getElementById(`underlay-level-slider`);i?.addEventListener(`input`,()=>{let t=Number(i.value);i.style.setProperty(`--p`,`${Math.round((t-.05)/.8*100)}%`),j.audio.setUnderlay(e.prefs.underlay_style,t)}),i?.addEventListener(`change`,()=>j.updatePreferences({underlay_level:Number(i.value)}));let a=document.getElementById(`tone-slider`);a?.addEventListener(`input`,()=>j.audio.setToneTilt(Number(a.value))),a?.addEventListener(`change`,()=>j.updatePreferences({tone_warmth:Number(a.value)}));let o=document.getElementById(`shield-toggle`);o?.addEventListener(`change`,()=>j.updatePreferences({speech_shield:o.checked}));let s=document.getElementById(`tune-drawer`);s?.addEventListener(`toggle`,()=>{P=s.open});let c=document.getElementById(`adjust-drawer`);c?.addEventListener(`toggle`,()=>{F=c.open});let l=document.getElementById(`asrs-drawer`);l?.addEventListener(`toggle`,()=>{I=l.open}),G.querySelectorAll(`[data-preflight]`).forEach(e=>{e.addEventListener(`change`,()=>{B[Number(e.dataset.preflight)]=e.checked})}),document.getElementById(`start-session-btn`)?.addEventListener(`click`,()=>{j.startSession({worldId:e.worldId,minutes:e.plannedMinutes,intention:R,firstStep:z})}),document.getElementById(`pause-btn`)?.addEventListener(`click`,()=>j.togglePause()),document.getElementById(`take-break-btn`)?.addEventListener(`click`,()=>j.takeBreakNow()),document.getElementById(`ear-rest-btn`)?.addEventListener(`click`,()=>j.startEarRest()),document.getElementById(`end-session-btn`)?.addEventListener(`click`,()=>j.endSessionNow()),document.getElementById(`toggle-first-step-btn`)?.addEventListener(`click`,()=>j.toggleFirstStepDone()),document.getElementById(`override-tuning-btn`)?.addEventListener(`click`,()=>j.overridePersonalTuning()),G.querySelectorAll(`[data-feedback]`).forEach(e=>{e.addEventListener(`click`,()=>j.reportFeedback(e.dataset.feedback))}),document.getElementById(`reset-learner-btn`)?.addEventListener(`click`,()=>j.resetLearner()),document.getElementById(`open-parking-today-btn`)?.addEventListener(`click`,()=>Z()),G.querySelectorAll(`[data-toggle-parking]`).forEach(e=>{e.addEventListener(`change`,()=>j.toggleParkingItem(Number(e.dataset.toggleParking)))}),G.querySelectorAll(`[data-delete-parking]`).forEach(e=>{e.addEventListener(`click`,()=>j.deleteParkingItem(Number(e.dataset.deleteParking)))});let u=document.getElementById(`export-intentions-cb`);u?.addEventListener(`change`,()=>{L=u.checked}),document.getElementById(`export-json-btn`)?.addEventListener(`click`,()=>{j.store.downloadJsonExport(L,j.snapshot().catalog)}),document.getElementById(`export-csv-btn`)?.addEventListener(`click`,()=>{j.store.downloadSessionsCsv()}),G.querySelectorAll(`[data-pref-bool]`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.prefBool;j.updatePreferences({[t]:e.checked})})});let d=document.getElementById(`habit-cue-input`);d?.addEventListener(`change`,()=>j.updatePreferences({habit_cue:d.value.trim()})),G.querySelectorAll(`[data-theme-choice]`).forEach(e=>{e.addEventListener(`click`,()=>j.updatePreferences({theme:e.dataset.themeChoice}))}),document.getElementById(`notif-btn`)?.addEventListener(`click`,()=>void j.requestNotifications());let f=document.getElementById(`ics-file-input`);f?.addEventListener(`change`,async()=>{let e=f.files?.[0];if(!e)return;let t=await e.text();j.importIcsFile(t,e.name)}),document.getElementById(`clear-ics-btn`)?.addEventListener(`click`,()=>j.clearCalendar()),G.querySelectorAll(`[data-asrs-q]`).forEach(t=>{t.addEventListener(`click`,()=>{let n=Number(t.dataset.asrsQ),r=Number(t.dataset.asrsV);Y||=e.prefs.asrs_answers?[...e.prefs.asrs_answers]:[0,0,0,0,0,0],Y[n]=r,G.querySelectorAll(`[data-asrs-q="${n}"]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(Number(e.dataset.asrsV)===r))})})}),document.getElementById(`save-asrs-btn`)?.addEventListener(`click`,()=>{let t=Y??e.prefs.asrs_answers??[0,0,0,0,0,0];j.saveAsrsAnswers(t),Y=null}),document.getElementById(`clear-asrs-btn`)?.addEventListener(`click`,()=>{Y=null,j.saveAsrsAnswers(null)})}function He(){document.getElementById(`break-extend-btn`)?.addEventListener(`click`,()=>j.extendBreak(5)),document.getElementById(`break-pause-btn`)?.addEventListener(`click`,()=>j.togglePause()),document.getElementById(`break-skip-btn`)?.addEventListener(`click`,()=>j.skipBreak())}function Ue(){document.getElementById(`close-parking-btn`)?.addEventListener(`click`,Q),document.getElementById(`cancel-parking-btn`)?.addEventListener(`click`,Q),document.getElementById(`modal-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&Q()}),document.getElementById(`parking-form`)?.addEventListener(`submit`,e=>{e.preventDefault();let t=document.getElementById(`parking-input`);t?.value.trim()&&j.addParkingItem(t.value),Q()});let e=document.getElementById(`checkin-next-input`);Se.querySelectorAll(`[data-checkin-rating]`).forEach(t=>{t.addEventListener(`click`,()=>{j.submitCheckin(t.dataset.checkinRating,e?.value??``)})}),document.getElementById(`skip-checkin-btn`)?.addEventListener(`click`,()=>{j.submitCheckin(null,e?.value??``)})}function We(){document.getElementById(`toast-take-break`)?.addEventListener(`click`,()=>j.takeBreakNow()),document.getElementById(`toast-rest-ears`)?.addEventListener(`click`,()=>j.startEarRest()),document.getElementById(`toast-dismiss-offer`)?.addEventListener(`click`,()=>j.dismissBreakOffer()),document.getElementById(`toast-end-for-meeting`)?.addEventListener(`click`,()=>{j.dismissMeetingNudge(),j.endSessionNow()}),document.getElementById(`toast-dismiss-meeting`)?.addEventListener(`click`,()=>j.dismissMeetingNudge())}function Z(){N=!0,X(j.snapshot()),setTimeout(()=>document.getElementById(`parking-input`)?.focus(),20)}function Q(){N&&(N=!1,X(j.snapshot()))}function $(e){M=e,X(j.snapshot())}document.getElementById(`brand-btn`)?.addEventListener(`click`,()=>$(`focus`)),document.querySelectorAll(`.nav-btn`).forEach(e=>{e.addEventListener(`click`,()=>$(e.dataset.nav))}),document.getElementById(`parking-btn`)?.addEventListener(`click`,()=>Z()),document.getElementById(`theme-btn`)?.addEventListener(`click`,()=>{let e=j.snapshot().prefs.theme,t=e===`system`?`dark`:e===`dark`?`light`:`system`;j.updatePreferences({theme:t})}),document.addEventListener(`keydown`,e=>{let t=e.target?.tagName,n=t===`INPUT`||t===`TEXTAREA`||t===`SELECT`;if(e.key===`Escape`){if(N){Q();return}if(j.snapshot().pendingCheckin){j.submitCheckin(null,``);return}return}if(n||e.metaKey||e.ctrlKey||e.altKey)return;let r=j.snapshot(),i=e.key.toLowerCase();e.code===`Space`&&r.stage!==`ready`?(e.preventDefault(),j.togglePause()):i===`j`?(e.preventDefault(),Z()):i===`r`&&r.stage===`work`&&!r.earRestActive?(e.preventDefault(),j.startEarRest()):i===`s`&&r.stage===`break`?(e.preventDefault(),j.skipBreak()):i===`n`&&(e.preventDefault(),$(`focus`))}),j.subscribe(X),j.init();