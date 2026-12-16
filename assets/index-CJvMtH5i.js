(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=48e3,t={deep_focus:0,study:1,creative:2,wind_down:3},n={off:0,weak:1,medium:2,strong:3},r={off:0,rain:1,brown:2,vinyl:3},i={build:0,slow:1,deliberate_pulse:2,deliberate_calm:3,hold:4,thin:5},a=`6`;function o(e){let t=new URL(e,document.baseURI);return t.searchParams.set(`v`,a),t.toString()}function s(){let e=new Uint32Array(2);return crypto.getRandomValues(e),[e[0]||1,e[1]||1343292874]}function c(e,t,n){let r=!!(e&1),i=e>>>1&7,a=e>>>8&65535,o=e>>>24&255|(t&255)<<8,s=t>>>8&65535,c=i===1?`release`:i===2?`deep_rest`:i===3?`reentry`:null;return{onRampActive:r,onRampRemainingSecs:a,currentHz:o/10,targetHz:s/10,breakPhase:c,rms:n}}async function l(t,n){let r=await t.decodeAudioData(n.slice(0));if(r.sampleRate===e){let e=new Float32Array(r.getChannelData(0));return[e,r.numberOfChannels>1?new Float32Array(r.getChannelData(1)):new Float32Array(e)]}let i=Math.max(1,Math.round(r.length*e/r.sampleRate)),a=new OfflineAudioContext(2,i,e),o=a.createBufferSource();o.buffer=r,o.connect(a.destination),o.start(0);let s=await a.startRendering();return[new Float32Array(s.getChannelData(0)),new Float32Array(s.getChannelData(1))]}var u=class{ctx=null;node=null;analyser=null;freqBuf=null;subPeak=.24;subAvg=0;smoothBass=0;smoothKick=0;smoothMid=0;smoothLevel=0;initPromise=null;wasmBytesCache=null;loadedWorlds=new Set;loadingWorlds=new Map;manifestCache=new Map;engineInitialized=!1;activeWorkKey=null;prevWorkKey=null;reqCounter=1;pending=new Map;telemetryListener=null;loadProgressListener=null;wakeLock=null;onTelemetry(e){this.telemetryListener=e}onLoadProgress(e){this.loadProgressListener=e}async fetchCatalog(){let e=await fetch(o(`worlds/catalog.json`));if(!e.ok)throw Error(`Failed to load soundscape catalog (${e.status})`);return await e.json()}sendRequest(e,t=[]){if(!this.node)return Promise.reject(Error(`AudioWorklet not ready`));let n=this.reqCounter++;return new Promise((r,i)=>{this.pending.set(n,{resolve:e=>r(e),reject:i}),this.node.port.postMessage({...e,reqId:n},t)})}post(e){this.node?.port.postMessage(e)}async ensureContext(){if(this.initPromise)await this.initPromise,this.ctx?.state===`suspended`&&await this.ctx.resume();else{this.initPromise=(async()=>{let t=new(window.AudioContext||window.webkitAudioContext)({sampleRate:e,latencyHint:`playback`});if(this.ctx=t,!this.wasmBytesCache){let e=await fetch(o(`sonoscape_engine.wasm`));if(!e.ok)throw Error(`Failed to fetch WASM audio engine (${e.status})`);this.wasmBytesCache=await e.arrayBuffer()}await t.audioWorklet.addModule(o(`sonoscape-worklet.js`));let n=new AudioWorkletNode(t,`sonoscape-engine`,{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]}),r=t.createAnalyser();r.fftSize=1024,r.smoothingTimeConstant=.52,r.minDecibels=-88,r.maxDecibels=-16,n.connect(t.destination),n.connect(r),this.analyser=r,this.freqBuf=new Uint8Array(new ArrayBuffer(r.frequencyBinCount)),n.port.onmessage=e=>{let t=e.data;if(t){if(t.type===`telemetry`)this.telemetryListener?.(c(t.lo,t.hi,t.rms));else if(t.reqId!==void 0){let e=this.pending.get(t.reqId);e&&(this.pending.delete(t.reqId),t.type===`error`?e.reject(Error(String(t.error||`WASM error`))):e.resolve(t))}}},this.node=n;let i=this.wasmBytesCache.slice(0);await this.sendRequest({type:`init_wasm`,wasmBytes:i},[i]),t.state===`suspended`&&await t.resume()})();try{await this.initPromise}catch(e){throw this.initPromise=null,e}}}async ensureWorldLoaded(e){if(await this.ensureContext(),this.loadedWorlds.has(e))return;let t=this.loadingWorlds.get(e);if(t){await t;return}let n=(async()=>{this.loadProgressListener?.(e,5);let t=this.manifestCache.get(e);if(!t){let n=await fetch(o(`worlds/${e}/world.json`));if(!n.ok)throw Error(`Failed to fetch world manifest for ${e}`);t=await n.json(),this.manifestCache.set(e,t)}let n=[];t.stems.forEach((e,t)=>{e.procedural||(e.url&&n.push({stemIndex:t,variantIndex:0,url:e.url}),(e.variants??[]).forEach((e,r)=>{n.push({stemIndex:t,variantIndex:r+1,url:e})}))});let r=0,i=Math.max(1,n.length),a=[],s=[];await Promise.all(n.map(async t=>{let n=await fetch(o(t.url));if(!n.ok)throw Error(`Failed to fetch stem ${t.url} (${n.status})`);let c=await n.arrayBuffer(),[u,d]=await l(this.ctx,c);a.push({stemIndex:t.stemIndex,variantIndex:t.variantIndex,left:u,right:d}),s.push(u.buffer,d.buffer),r+=1,this.loadProgressListener?.(e,Math.round(10+r/i*85))}));let c=new TextEncoder().encode(JSON.stringify(t));s.push(c.buffer),await this.sendRequest({type:`load_world`,worldKey:e,metaBytes:c,stems:a},s),this.loadedWorlds.add(e),this.loadProgressListener?.(null,100)})();this.loadingWorlds.set(e,n);try{await n}finally{this.loadingWorlds.delete(e),this.loadProgressListener?.(null,100)}}evictUnusedWorlds(e,t){for(let n of Array.from(this.loadedWorlds))n!==`break_air`&&n!==e&&n!==t&&(this.post({type:`unload_world`,worldKey:n}),this.loadedWorlds.delete(n))}async prepareWorld(e){await Promise.all([this.ensureWorldLoaded(e),this.ensureWorldLoaded(`break_air`)]);let[t,n]=s();this.engineInitialized?this.activeWorkKey!==e&&(await this.sendRequest({type:`swap_work`,workKey:e,seedLo:t,seedHi:n}),this.prevWorkKey=this.activeWorkKey,this.activeWorkKey=e,this.evictUnusedWorlds(this.activeWorkKey,this.prevWorkKey)):(await this.sendRequest({type:`init_engine`,workKey:e,breakKey:`break_air`,seedLo:t,seedHi:n}),this.engineInitialized=!0,this.prevWorkKey=this.activeWorkKey,this.activeWorkKey=e)}async swapWork(e){if(await this.ensureWorldLoaded(e),!this.engineInitialized){await this.prepareWorld(e);return}let[t,n]=s();await this.sendRequest({type:`swap_work`,workKey:e,seedLo:t,seedHi:n}),this.prevWorkKey=this.activeWorkKey,this.activeWorkKey=e,this.evictUnusedWorlds(this.activeWorkKey,this.prevWorkKey)}startWork(e){this.post({type:`start_work`,lengthSeconds:e}),this.requestWakeLock()}startAdaptiveWork(){this.post({type:`start_adaptive_work`}),this.requestWakeLock()}startBreak(e,t,n){this.post({type:`start_break`,adaptive:e,silent:t,durationSeconds:n})}stop(){this.post({type:`stop`}),this.releaseWakeLock()}setTransport(e){let t=e===`paused`?1:e===`idle`?2:e===`yielded`?3:0;this.post({type:`set_transport`,code:t}),e===`running`?this.requestWakeLock():this.releaseWakeLock()}setVolume(e){this.post({type:`set_volume`,volume:Math.max(0,Math.min(1,e))})}setMentalGoal(e){this.post({type:`set_mental_goal`,code:t[e]})}setFocusIntensity(e){this.post({type:`set_focus_intensity`,code:n[e]})}setOnRampMinutes(e){this.post({type:`set_on_ramp_minutes`,minutes:Math.max(0,Math.min(15,Math.round(e)))})}setToneTilt(e){this.post({type:`set_tone_tilt`,tilt:Math.max(-1,Math.min(1,e))})}setUnderlay(e,t){this.post({type:`set_underlay`,styleCode:r[e],level:Math.max(0,Math.min(1,t))})}setSpeechShield(e){this.post({type:`set_speech_shield`,level:Math.max(0,Math.min(1,e))})}setCircadianEvening(e){this.post({type:`set_circadian_evening`,factor:Math.max(0,Math.min(1,e))})}setFocusAnchor(e){this.post({type:`set_focus_anchor`,enabled:e})}setAnchorDistracted(e){this.post({type:`set_anchor_distracted`,distracted:e})}setFlowProtection(e){this.post({type:`set_flow_protection`,enabled:e})}setPulseHzOverride(e){this.post({type:`set_pulse_hz_override`,hz:e??0})}triggerStartRitual(e){this.post({type:`trigger_start_ritual`,withExhale:e})}cueReturn(){this.post({type:`cue_return`})}startEarRest(e){let t=e===null?-1:+!!e;this.post({type:`start_ear_rest`,bedMode:t})}setAdaptiveSound(e,t,n,r=0){this.post({type:`set_adaptive_sound`,energy:e,extraStems:t,changeCode:i[n],levelDb:r})}triggerMrt(e,t=180){let n=e===`pivot`?1:e===`pulse_boost`?2:3;this.post({type:`trigger_mrt`,kind:n,seconds:t})}sampleRate(){return this.ctx?.sampleRate??e}sampleAudioBands(e,t){if(!t||!this.analyser||!this.freqBuf||this.ctx?.state!==`running`){this.smoothBass*=.9,this.smoothKick*=.84,this.smoothMid*=.9,this.smoothLevel*=.9,this.smoothBass<.002&&(this.smoothBass=0),this.smoothKick<.002&&(this.smoothKick=0),this.smoothMid<.002&&(this.smoothMid=0),this.smoothLevel<.002&&(this.smoothLevel=0),e.bass=this.smoothBass,e.kick=this.smoothKick,e.mid=this.smoothMid,e.level=this.smoothLevel;return}this.analyser.getByteFrequencyData(this.freqBuf);let n=this.freqBuf,r=(n[1]*.42+n[2]*.36+n[3]*.16+n[4]*.06)/255,i=0;for(let e=6;e<=30;e+=1)i+=n[e];let a=i/6375;if(r<.012&&a<.012)this.smoothBass*=.88,this.smoothKick*=.82,this.smoothMid*=.88,this.smoothLevel*=.88;else{this.subPeak=Math.max(r,this.subPeak*.993,.16);let e=this.subAvg;this.subAvg=this.subAvg*.9+r*.1;let t=Math.min(1,(r/this.subPeak)**1.05),n=t>this.smoothBass?.34:.1;this.smoothBass+=(t-this.smoothBass)*n;let i=Math.max(0,r-e*.92),o=Math.min(1,(i/Math.max(.055,this.subPeak*.34))**1.15),s=o>this.smoothKick?.58:.11;this.smoothKick+=(o-this.smoothKick)*s;let c=Math.min(1,a/Math.max(.14,this.subPeak*.85));this.smoothMid+=(c-this.smoothMid)*.14;let l=Math.min(1,t*.65+c*.35);this.smoothLevel+=(l-this.smoothLevel)*.14}e.bass=this.smoothBass,e.kick=this.smoothKick,e.mid=this.smoothMid,e.level=this.smoothLevel}async requestWakeLock(){if(`wakeLock`in navigator&&!this.wakeLock)try{this.wakeLock=await navigator.wakeLock.request(`screen`),this.wakeLock.addEventListener(`release`,()=>{this.wakeLock=null})}catch{}}async releaseWakeLock(){if(this.wakeLock){try{await this.wakeLock.release()}catch{}this.wakeLock=null}}},d={SU:0,MO:1,TU:2,WE:3,TH:4,FR:5,SA:6};function f(e){let t=e.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`),n=[];for(let e of t)(e.startsWith(` `)||e.startsWith(`	`))&&n.length>0?n[n.length-1]+=e.slice(1):n.push(e);return n}function p(e){return e.replace(/\\n/gi,` `).replace(/\\,/g,`,`).replace(/\\;/g,`;`).replace(/\\\\/g,`\\`).trim()}function m(e){let t=e.trim(),n=/^(\d{4})(\d{2})(\d{2})$/.exec(t);if(n){let[,e,t,r]=n;return{ms:new Date(Number(e),Number(t)-1,Number(r),0,0,0,0).getTime(),allDay:!0}}let r=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(t);if(!r)return null;let[,i,a,o,s,c,l,u]=r;return{ms:u===`Z`?Date.UTC(Number(i),Number(a)-1,Number(o),Number(s),Number(c),Number(l)):new Date(Number(i),Number(a)-1,Number(o),Number(s),Number(c),Number(l)).getTime(),allDay:!1}}function h(e){let t=/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(e.trim());if(!t)return 18e5;let n=Number(t[1]||0),r=Number(t[2]||0),i=Number(t[3]||0),a=Number(t[4]||0),o=Number(t[5]||0);return(((n*7+r)*24+i)*60+a)*6e4+o*1e3}function g(e){let t=f(e),n=[],r=!1,i=``,a=`Calendar event`,o=null,s=null,c=null,l=!1,u=!1,d,g=new Set;for(let e of t){if(e===`BEGIN:VEVENT`){r=!0,i=``,a=`Calendar event`,o=null,s=null,c=null,l=!1,u=!1,d=void 0,g=new Set;continue}if(e===`END:VEVENT`){if(r&&o&&!l&&!u){let e=s?s.ms:o.ms+(c??(o.allDay?864e5:18e5));e>o.ms&&n.push({uid:i||`${o.ms}-${a}`,summary:a,startMs:o.ms,endMs:e,allDay:o.allDay,cancelled:l,transparent:u,rrule:d,exdates:g})}r=!1;continue}if(!r)continue;let t=e.indexOf(`:`);if(t<0)continue;let f=e.slice(0,t),_=e.slice(t+1),v=f.split(`;`)[0].toUpperCase();if(v===`UID`)i=_.trim();else if(v===`SUMMARY`)a=p(_)||`Calendar event`;else if(v===`DTSTART`)o=m(_);else if(v===`DTEND`)s=m(_);else if(v===`DURATION`)c=h(_);else if(v===`STATUS`&&_.trim().toUpperCase()===`CANCELLED`)l=!0;else if(v===`TRANSP`&&_.trim().toUpperCase()===`TRANSPARENT`)u=!0;else if(v===`RRULE`)d=_.trim();else if(v===`EXDATE`)for(let e of _.split(`,`)){let t=m(e);t&&g.add(t.ms)}}return n}function _(e,t,n){if(e.allDay)return[];let r=e.endMs-e.startMs,i=t.getTime(),a=n.getTime();if(!e.rrule)return e.endMs>i&&e.startMs<a?[{startMs:e.startMs,endMs:e.endMs}]:[];let o=new Map;for(let t of e.rrule.split(`;`)){let[e,n]=t.split(`=`);e&&n&&o.set(e.toUpperCase(),n.toUpperCase())}let s=o.get(`FREQ`),c=Math.max(1,Number(o.get(`INTERVAL`)||`1`)),l=o.get(`UNTIL`),u=l?m(l)?.ms??1/0:1/0,f=o.has(`COUNT`)?Number(o.get(`COUNT`)):1/0;if(e.startMs>a||u<i)return[];let p=new Date(e.startMs),h=new Date(t.getFullYear(),t.getMonth(),t.getDate(),p.getHours(),p.getMinutes(),p.getSeconds()).getTime();if(h<e.startMs||h>u||e.exdates.has(h))return[];let g=Math.round((t.getTime()-new Date(p.getFullYear(),p.getMonth(),p.getDate()).getTime())/864e5);if(g<0)return[];let _=!1,v=0;if(s===`DAILY`)_=g%c===0,v=Math.floor(g/c)+1;else if(s===`WEEKLY`){let e=o.get(`BYDAY`),n=e?e.split(`,`).map(e=>d[e.slice(-2)]).filter(e=>e!==void 0):[p.getDay()],r=Math.floor(g/7);_=r%c===0&&n.includes(t.getDay()),v=r*Math.max(1,n.length)+1}else if(s===`MONTHLY`){let e=(t.getFullYear()-p.getFullYear())*12+(t.getMonth()-p.getMonth());_=e>=0&&e%c===0&&t.getDate()===p.getDate(),v=Math.floor(e/c)+1}return!_||v>f?[]:[{startMs:h,endMs:h+r}]}function v(e){return new Date(e).toLocaleTimeString([],{hour:`numeric`,minute:`2-digit`})}function y(e,t,n=Date.now()){if(!e||!e.trim())return{enabled:!1,source_name:null,next_event:null,in_event_now:null,suggested_fit_minutes:null,today_events:[],open_windows:[]};let r=new Date(n),i=new Date(r.getFullYear(),r.getMonth(),r.getDate(),0,0,0,0),a=new Date(r.getFullYear(),r.getMonth(),r.getDate(),23,59,59,999),o=g(e),s=[];for(let e of o)for(let t of _(e,i,a))s.push({id:`${e.uid}-${t.startMs}`,summary:e.summary,start_label:v(t.startMs),end_label:v(t.endMs),minutes_until:Math.max(0,Math.round((t.startMs-n)/6e4)),duration_minutes:Math.max(1,Math.round((t.endMs-t.startMs)/6e4)),start_epoch:t.startMs,end_epoch:t.endMs});s.sort((e,t)=>e.start_epoch-t.start_epoch);let c=s.find(e=>e.start_epoch<=n&&e.end_epoch>n)??null,l=s.find(e=>e.start_epoch>n)??null,u=null;if(!c&&l){let e=Math.floor((l.start_epoch-n)/6e4)-8;e>=15&&(u=Math.min(90,Math.floor(e/5)*5))}let d=[],f=Math.max(n,i.getTime()),p=new Date(r.getFullYear(),r.getMonth(),r.getDate(),20,0,0,0).getTime();for(let e of s)if(!(e.end_epoch<=f)){if(e.start_epoch>f){let t=Math.floor((e.start_epoch-f)/6e4);t>=25&&d.push({label:`${v(f)} – ${v(e.start_epoch)}`,minutes:t})}f=Math.max(f,e.end_epoch)}if(p>f){let e=Math.floor((p-f)/6e4);e>=25&&d.push({label:`${v(f)} – ${v(p)}`,minutes:e})}return{enabled:!0,source_name:t||`calendar.ics`,next_event:l,in_event_now:c?.summary??null,suggested_fit_minutes:u,today_events:s,open_windows:d.slice(0,4)}}var b=[{id:0,pulse:`off`,pink_shield:!1,label:`No pulse`,intensity:`off`,hz_override:null},{id:1,pulse:`off`,pink_shield:!0,label:`No pulse + chatter shield`,intensity:`off`,hz_override:null},{id:2,pulse:`light_alpha_10`,pink_shield:!1,label:`Light pulse (10.5 Hz)`,intensity:`weak`,hz_override:10.5},{id:3,pulse:`light_alpha_10`,pink_shield:!0,label:`Light pulse + chatter shield`,intensity:`weak`,hz_override:10.5},{id:4,pulse:`medium_beta_15`,pink_shield:!1,label:`Medium pulse (15.5 Hz)`,intensity:`medium`,hz_override:15.5},{id:5,pulse:`medium_beta_15`,pink_shield:!0,label:`Medium pulse + chatter shield`,intensity:`medium`,hz_override:15.5}],ee=[`How often do you have trouble wrapping up the final details of a project once the challenging parts are done?`,`How often do you have difficulty getting things in order when a task requires organization?`,`How often do you have problems remembering appointments or obligations?`,`When you have a task that requires a lot of thought, how often do you avoid or delay getting started?`,`How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?`,`How often do you feel overly active and compelled to do things, like you were driven by a motor?`],te=[`Never`,`Rarely`,`Sometimes`,`Often`,`Very often`],ne=[2,2,2,3,3,3];function re(e){if(!e||e.length!==6)return null;let t=0;for(let n=0;n<6;n++)(e[n]??0)>=ne[n]&&(t+=1);return t>=4}function ie(e){return b.map(t=>{let n=2,r=2;return e===!0&&t.pulse===`medium_beta_15`?(n=2.6,r=1.6):e===!1&&t.pulse===`light_alpha_10`&&(n=2.3,r=1.8),{prior_alpha:n,prior_beta:r,obs_alpha:0,obs_beta:0,pulls:0,score_sum:0,score_sq_sum:0,too_much_count:0}})}function ae(){let e=[];for(let t=0;t<5;t++){let t=Math.random()<.5;e.push(t,!t)}return e}function oe(e=null){let t=re(e);return{phase:`calibrate_abba`,scored_blocks:0,abba_order:ae(),abba_index:0,arms:ie(t),best_arm_id:null,recent_scores:[],baseline_mean:null,baseline_sd:null,asrs_high_prior:t}}function se(e,t){let n=re(t),r=e.arms.map((e,t)=>{let r=ie(n)[t];return{...e,prior_alpha:r.prior_alpha,prior_beta:r.prior_beta}});return{...e,asrs_high_prior:n,arms:r}}function ce(e){switch(e){case`calibrate_abba`:return`Calibrating (Pulse on vs. off)`;case`calibrate_bandit`:return`Fine-tuning your mix`;case`consolidate`:return`Locked in for habit building`;case`retune`:return`Re-tuning after a dip`}}function x(e){return b[e]??b[0]}function le(e){let t=Math.max(.5,e.prior_alpha+e.obs_alpha);return t/(t+Math.max(.5,e.prior_beta+e.obs_beta))}function ue(e){if(e<1)return ue(e+1)*Math.max(1e-9,Math.random())**(1/e);let t=e-1/3,n=1/Math.sqrt(9*t);for(let e=0;e<64;e++){let e=0,r=0;do{let t=Math.max(1e-9,Math.random()),i=Math.random();e=Math.sqrt(-2*Math.log(t))*Math.cos(2*Math.PI*i),r=1+n*e}while(r<=0);r=r*r*r;let i=Math.random();if(i<1-.0331*e*e*e*e||Math.log(Math.max(1e-9,i))<.5*e*e+t*(1-r+Math.log(r)))return t*r}return t}function de(e,t){let n=ue(Math.max(.5,e)),r=ue(Math.max(.5,t));return n/Math.max(1e-9,n+r)}function S(e){let t=4,n=-1;return e.forEach((e,r)=>{let i=le(e);i>n&&(n=i,t=r)}),t}function fe(e,t){if(e.phase===`calibrate_abba`)return{arm:x(e.abba_order[e.abba_index%e.abba_order.length]??!0?t?5:4:+!!t),blinded:!0,exploratory:!0,phase:e.phase};if(e.phase===`consolidate`){let t=e.best_arm_id??S(e.arms);if(!(Math.random()<.05))return{arm:x(t),blinded:!1,exploratory:!1,phase:e.phase}}let n=0,r=-1;return e.arms.forEach((e,t)=>{let i=de(Math.max(.5,e.prior_alpha+e.obs_alpha),Math.max(.5,e.prior_beta+e.obs_beta));i>r&&(r=i,n=t)}),{arm:x(n),blinded:e.phase!==`consolidate`,exploratory:!0,phase:e.phase}}function pe(e){if(e.too_much||e.early_stop)return 0;let t=e.rating===`done`?1:e.rating===`progress`?.5:e.rating===`scattered`?0:e.completed?.6:.3,n=Math.max(0,Math.min(1,e.work_ratio)),r=Math.exp(-Math.max(0,e.diverting_switches_per_min)/1.5);return Math.max(0,Math.min(1,.5*t+.3*n+.2*r))}function me(e,t,n){let r=pe(n),i=e.arms.map(e=>({...e})),a=i[t];a&&(a.pulls+=1,a.obs_alpha+=r,a.obs_beta+=1-r,a.score_sum+=r,a.score_sq_sum+=r*r,n.too_much&&(a.too_much_count+=1));let o=e.scored_blocks+1,s=e.phase===`calibrate_abba`?e.abba_index+1:e.abba_index,c=[...e.recent_scores,r].slice(-12),l=e.phase,u=e.best_arm_id,d=e.baseline_mean,f=e.baseline_sd;if(l===`calibrate_abba`&&o>=10&&(l=`calibrate_bandit`),(l===`calibrate_bandit`||l===`retune`)&&o>=12){u=S(i),l=`consolidate`;let e=c.reduce((e,t)=>e+t,0)/Math.max(1,c.length),t=c.reduce((t,n)=>t+(n-e)*(n-e),0)/Math.max(1,c.length);d=e,f=Math.max(.12,Math.sqrt(t))}else if(l===`consolidate`&&c.length>=6&&d!==null&&f!==null){let e=c.slice(-6);e.reduce((e,t)=>e+t,0)/e.length<d-f&&(l=`retune`)}return{score:r,state:{...e,phase:l,scored_blocks:o,abba_index:s,arms:i,best_arm_id:u??S(i),recent_scores:c,baseline_mean:d,baseline_sd:f}}}function he(e){let t=0,n=0,r=0,i=0,a=0,o=0;e.arms.forEach((e,s)=>{x(s).pulse===`off`?(i+=e.pulls,a+=e.score_sum,o+=e.score_sq_sum):(t+=e.pulls,n+=e.score_sum,r+=e.score_sq_sum)});let s=t>0?n/t:null,c=i>0?a/i:null,l=null,u=null;if(s!==null&&c!==null&&t>=2&&i>=2){l=Math.round((s-c)*100);let e=Math.max(.01,r/t-s*s),n=Math.max(.01,o/i-c*c),a=Math.sqrt(e/t+n/i);u=Math.round(1.96*a*100)}let d=e.scored_blocks>0?e.best_arm_id??S(e.arms):null,f=d===null?null:x(d).label,p;return p=e.scored_blocks<4?`Rate ${10-e.scored_blocks} more blocks so Sonoscape can prove whether rhythmic pulse helps your focus.`:e.scored_blocks<10?`Blinded A/B running (${e.scored_blocks}/10 blocks). Keep rating honestly after each block.`:l!==null&&u!==null?l-u>2?`Pulse boosts your focus blocks by +${l}% (±${u}%). Best mix: ${f}.`:l+u<-2?`You focus better without pulse (${l}% ±${u}%). Sonoscape prefers calm unmodulated beds for you.`:`Pulse and steady beds score within ${Math.abs(l)}% (±${u}%). Locking your highest-scoring mix: ${f}.`:`Best-scoring mix so far: ${f??`Medium pulse (15.5 Hz)`}.`,{phase:e.phase,phase_label:ce(e.phase),scored_blocks:e.scored_blocks,abba_target:10,lock_target:12,pulse_on_blocks:t,pulse_off_blocks:i,pulse_on_mean:s,pulse_off_mean:c,pulse_delta_pct:l,pulse_ci_half_pct:u,best_arm_id:d,best_arm_label:f,verdict:p,asrs_high_prior:e.asrs_high_prior}}function ge(e){let t=[{label:`Morning`,minH:5,maxH:11,sum:0,count:0},{label:`Midday`,minH:11,maxH:14,sum:0,count:0},{label:`Afternoon`,minH:14,maxH:18,sum:0,count:0},{label:`Evening`,minH:18,maxH:24,sum:0,count:0}],n=e.filter(e=>e.focused_seconds>=300);for(let e of n){let n=e.score??(e.completed?.72:.45),r=t.find(t=>e.hour>=t.minH&&e.hour<t.maxH)??t[3];r.sum+=n,r.count+=1}let r=t.map(e=>({label:e.label,blocks:e.count,avg_score_pct:e.count>0?Math.round(e.sum/e.count*100):0})),i=r.filter(e=>e.blocks>=2).sort((e,t)=>t.avg_score_pct-e.avg_score_pct)[0]?.label??null,a=n.filter(e=>e.completed).map(e=>Math.round(e.focused_seconds/60));a.sort((e,t)=>e-t);let o=a.length>=4?a[Math.floor(a.length*.65)]:null,s=o?Math.max(25,Math.min(60,Math.round(o/5)*5)):null,c=new Date().getHours(),l=t.find(e=>c>=e.minH&&c<e.maxH)??t[3],u=n.length<4?`Complete 4+ blocks to map your peak focus hours and natural break rhythm.`:i===l.label?`${l.label} is your strongest focus window — great time for hard analytical work.`:i?`Your peak window is ${i}. In the ${l.label.toLowerCase()}, shorter blocks keep momentum high.`:`Building your daily focus curve from completed blocks.`;return{total_blocks:n.length,peak_period:i,fatigue_knee_minutes:o,recommended_minutes:s,current_period_note:u,periods:r}}var C={prefs:`sonoscape.v1.prefs`,sessions:`sonoscape.v1.sessions`,breaks:`sonoscape.v1.breaks`,parking:`sonoscape.v1.parking`,learner:`sonoscape.v1.learner`,resume:`sonoscape.v1.resume_note`,icsText:`sonoscape.v1.calendar_ics`,icsName:`sonoscape.v1.calendar_name`,earRests:`sonoscape.v1.ear_rests`,blocksSinceLong:`sonoscape.v1.blocks_since_long`,visitMeta:`sonoscape.v1.visit_meta`},_e=`sonoscape.v1.visit_counted`,ve=18e5,ye={mode:`adaptive`,ear_rests:!0,ear_rest_bed:null,silent_breaks:!1,focus_intensity:`medium`,mental_goal:`deep_focus`,on_ramp_minutes:3,circadian_evening:!0,evening_start_hour:21,personal_tuning:!1,start_ritual:!1,exhale_cue:!1,focus_anchor:!1,flow_protection:!0,preflight_check:!1,habit_cue:``,asrs_answers:null,volume:.72,last_world:`warm_synth`,underlay_style:`off`,underlay_level:.35,tone_warmth:0,speech_shield:!1,notifications_enabled:!1,theme:`system`,bg_palette:`auto`,bg_custom_color:`#4c78c8`};function w(e,t){try{let n=localStorage.getItem(e);return n?JSON.parse(n):t}catch{return t}}function T(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch{}}function E(e=new Date){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}var be=class{loadPreferences(){let e=w(C.prefs,{});return{...ye,...e}}savePreferences(e){T(C.prefs,e)}loadSessions(){return w(C.sessions,[])}saveSessions(e){T(C.sessions,e.slice(-500))}loadBreaks(){return w(C.breaks,[])}saveBreaks(e){T(C.breaks,e.slice(-500))}loadEarRests(){return w(C.earRests,[])}recordEarRest(){let e=this.loadEarRests();e.push({date:E(),at:Date.now()}),T(C.earRests,e.slice(-300))}loadParking(){return w(C.parking,[])}saveParking(e){T(C.parking,e)}loadLearner(e){let t=w(C.learner,null);return t&&Array.isArray(t.arms)&&t.arms.length===6?t:oe(e)}saveLearner(e){T(C.learner,e)}loadResumeNote(){try{return localStorage.getItem(C.resume)||``}catch{return``}}saveResumeNote(e){try{let t=e.trim();t?localStorage.setItem(C.resume,t):localStorage.removeItem(C.resume)}catch{}}loadCalendar(){try{return{text:localStorage.getItem(C.icsText),name:localStorage.getItem(C.icsName)}}catch{return{text:null,name:null}}}saveCalendar(e,t){try{e&&e.trim()?(localStorage.setItem(C.icsText,e),localStorage.setItem(C.icsName,t||`calendar.ics`)):(localStorage.removeItem(C.icsText),localStorage.removeItem(C.icsName))}catch{}}loadBlocksSinceLong(){return w(C.blocksSinceLong,0)}saveBlocksSinceLong(e){T(C.blocksSinceLong,e)}recordVisit(e=Date.now()){let t=w(C.visitMeta,null),n;if(!t||typeof t.first_visit_ms!=`number`)n={first_visit_ms:e,last_visit_ms:e,visit_count:1,autolearn_nudge_dismissed:!1};else{let r=!1;try{r=sessionStorage.getItem(_e)===`1`}catch{}let i=e-(t.last_visit_ms??e),a=!r||i>=ve;n={first_visit_ms:t.first_visit_ms,last_visit_ms:e,visit_count:Math.max(1,Number(t.visit_count||1))+ +!!a,autolearn_nudge_dismissed:!!t.autolearn_nudge_dismissed}}try{sessionStorage.setItem(_e,`1`)}catch{}return T(C.visitMeta,n),n}saveVisitMeta(e){T(C.visitMeta,e)}buildTodayStats(e,t){let n=E(),r=e.filter(e=>e.date===n),i=t.filter(e=>e.date===n),a=r.reduce((e,t)=>e+t.focused_seconds,0);return{focusedMinutes:Math.round(a/60),completedBlocks:r.filter(e=>e.completed).length,breaksTaken:i.filter(e=>e.taken).length,breaksSkipped:i.filter(e=>e.skipped).length,todaySessions:[...r].reverse()}}buildInsights(e,t,n,r){let i=[],a=new Date;for(let e=6;e>=0;e--){let t=new Date(a.getFullYear(),a.getMonth(),a.getDate()-e);i.push({date:E(t),label:e===0?`Today`:t.toLocaleDateString([],{weekday:`short`})})}let o=new Set(i.map(e=>e.date)),s=i.map(({date:t,label:n})=>{let r=e.filter(e=>e.date===t);return{date:t,label:n,focused_minutes:Math.round(r.reduce((e,t)=>e+t.focused_seconds,0)/60),sessions_completed:r.filter(e=>e.completed).length}}),c=e.filter(e=>o.has(e.date)),l=t.filter(e=>o.has(e.date)),u=this.loadEarRests().filter(e=>o.has(e.date)).length,d=new Map,f=e=>r.find(t=>t.id===e)?.name??e;for(let e of c){let t=d.get(e.world)??{world:f(e.world),world_id:e.world,focused_minutes:0,flow_minutes:0,positive_reports:0};t.focused_minutes+=Math.round(e.focused_seconds/60),t.flow_minutes+=Math.round(e.flow_seconds/60),(e.rating===`done`||e.rating===`progress`)&&(t.positive_reports+=1),d.set(e.world,t)}let p=Array.from(d.values()).sort((e,t)=>t.focused_minutes-e.focused_minutes),m=ge(e),h=he(n);return{days:s,week_focused_minutes:Math.round(c.reduce((e,t)=>e+t.focused_seconds,0)/60),week_sessions:c.filter(e=>e.completed).length,week_breaks_taken:l.filter(e=>e.taken).length,week_breaks_skipped:l.filter(e=>e.skipped).length,week_ear_rests:u,week_flow_minutes:Math.round(c.reduce((e,t)=>e+t.flow_seconds,0)/60),best_world:p[0]??null,worlds:p,peak_period:m.peak_period,proof:h,rhythm:m}}downloadJsonExport(e,t){let n=this.loadSessions(),r=this.loadBreaks(),i=this.loadPreferences(),a=this.loadLearner(i.asrs_answers),o=this.buildInsights(n,r,a,t),s={exported_at:new Date().toISOString(),app:`sonoscape-web`,version:`0.5.0`,summary:{week_focused_minutes:o.week_focused_minutes,week_sessions:o.week_sessions,week_breaks_taken:o.week_breaks_taken,week_breaks_skipped:o.week_breaks_skipped,week_ear_rests:o.week_ear_rests,focus_proof:o.proof,rhythm:o.rhythm},sessions:n.map(t=>({date:t.date,hour:t.hour,world:t.world,goal:t.goal,mode:t.mode,planned_minutes:t.planned_minutes,focused_seconds:t.focused_seconds,completed:t.completed,rating:t.rating,arm_id:t.arm_id,score:t.score,...e?{intention:t.intention}:{}})),breaks:r};xe(`focus-stats-${E()}.json`,JSON.stringify(s,null,2),`application/json`)}downloadSessionsCsv(){let e=this.loadSessions().map(e=>[e.date,e.hour,e.world,e.goal,e.mode,e.planned_minutes??``,e.focused_seconds,e.completed,e.rating??``,e.arm_id??``,e.score===null?``:e.score.toFixed(3)].join(`,`)).join(`
`);xe(`sonoscape-sessions-${E()}.csv`,`date,hour,world,goal,mode,planned_min,focused_sec,completed,rating,arm_id,score
`+e,`text/csv`)}};function xe(e,t,n){let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),1e3)}var Se=2592e5,Ce={onRampActive:!1,onRampRemainingSecs:0,currentHz:0,targetHz:0,breakPhase:null,rms:0};function we(e){if(!e.circadian_evening)return 0;let t=new Date,n=t.getHours()+t.getMinutes()/60,r=e.evening_start_hour;return n>=r?Math.min(1,(n-r)/2):+(n<5)}var Te=class{audio=new u;store=new be;catalog=[];prefs;sessions;breaks;parking;learner;resumeNote;blocksSinceLong;visitMeta;calendarText=null;calendarName=null;calendar;stage=`ready`;paused=!1;worldId;intention=``;firstStep=``;firstStepDone=!1;plannedMinutes=45;plannedSeconds=2700;activeSessionId=null;sessionStartMs=0;lastTickMs=0;focusedSecondsFloat=0;flowSecondsFloat=0;earLoadSecondsFloat=0;earRestActive=!1;earRestRemainingFloat=0;breakTotalSeconds=300;breakRemainingFloat=300;breakPhase=`release`;breakReturnCued=!1;isLongBreak=!1;activeBreakRecordId=null;activeArm=null;tuningOverridden=!1;tooMuchFlag=!1;tabSwitches=0;lastHiddenAt=0;offerCounter=1;checkinEpoch=1;lastBreakOfferAtSec=0;warnedMeetingIds=new Set;previewWorldId=null;previewTimer=null;loadingWorldId=null;loadingPct=0;switchToken=0;telemetry={...Ce};breakOffer=null;pendingCheckin=null;meetingNudge=null;statusMessage=null;statusTimer=null;errorMessage=null;listeners=new Set;tickInterval=null;calInterval=null;constructor(){this.prefs=this.store.loadPreferences(),this.sessions=this.store.loadSessions(),this.breaks=this.store.loadBreaks(),this.parking=this.store.loadParking(),this.learner=this.store.loadLearner(this.prefs.asrs_answers),this.resumeNote=this.store.loadResumeNote(),this.blocksSinceLong=this.store.loadBlocksSinceLong(),this.visitMeta=this.store.recordVisit(),this.worldId=this.prefs.last_world||`warm_synth`,this.plannedMinutes=this.prefs.mode===`classic`?45:null,this.plannedSeconds=this.plannedMinutes===null?null:this.plannedMinutes*60;let e=this.store.loadCalendar();this.calendarText=e.text,this.calendarName=e.name,this.calendar=y(this.calendarText,this.calendarName),this.audio.onTelemetry(e=>{this.telemetry=e,this.emit()}),this.audio.onLoadProgress((e,t)=>{this.loadingWorldId=e,this.loadingPct=t,this.emit()}),document.addEventListener(`visibilitychange`,()=>{if(!(this.stage!==`work`||this.paused)){if(document.hidden)this.lastHiddenAt=Date.now(),this.prefs.focus_anchor&&this.audio.setAnchorDistracted(!0);else{this.prefs.focus_anchor&&this.audio.setAnchorDistracted(!1);let e=Date.now()-this.lastHiddenAt;this.lastHiddenAt>0&&e>1500&&e<2e4&&(this.tabSwitches+=1)}}})}async init(){try{this.catalog=await this.audio.fetchCatalog(),this.catalog.some(e=>e.id===this.worldId&&e.category!==`break`)||(this.worldId=this.catalog.find(e=>e.category===`focus`)?.id??`warm_synth`)}catch(e){this.errorMessage=e instanceof Error?e.message:`Could not load soundscape catalog.`}this.applyTheme(),this.startTimers(),this.emit()}subscribe(e){return this.listeners.add(e),e(this.snapshot()),()=>this.listeners.delete(e)}snapshot(){let e=Math.floor(this.focusedSecondsFloat),t=this.stage===`work`&&this.prefs.mode===`classic`&&this.plannedSeconds!==null?Math.max(0,this.plannedSeconds-e):null;return{catalog:this.catalog,prefs:this.prefs,stage:this.stage,paused:this.paused,worldId:this.worldId,intention:this.intention,firstStep:this.firstStep,firstStepDone:this.firstStepDone,plannedMinutes:this.plannedMinutes,plannedSeconds:this.plannedSeconds,elapsedSeconds:e,remainingSeconds:t,breakTotalSeconds:this.breakTotalSeconds,breakRemainingSeconds:Math.max(0,Math.ceil(this.breakRemainingFloat)),breakPhase:this.breakPhase,isLongBreak:this.isLongBreak,earLoadMinutes:Math.floor(this.earLoadSecondsFloat/60),earRestActive:this.earRestActive,earRestRemainingSeconds:Math.max(0,Math.ceil(this.earRestRemainingFloat)),telemetry:this.telemetry,previewWorldId:this.previewWorldId,loadingWorldId:this.loadingWorldId,loadingPct:this.loadingPct,blindedArm:this.activeArm,tuningOverridden:this.tuningOverridden,showAutoLearnBanner:!this.prefs.personal_tuning&&!this.visitMeta.autolearn_nudge_dismissed&&(this.visitMeta.visit_count>=3||Date.now()-this.visitMeta.first_visit_ms>=Se),visitMeta:this.visitMeta,breakOffer:this.breakOffer,pendingCheckin:this.pendingCheckin,meetingNudge:this.meetingNudge,statusMessage:this.statusMessage,errorMessage:this.errorMessage,resumeNote:this.resumeNote,parking:this.parking,calendar:this.calendar,today:this.store.buildTodayStats(this.sessions,this.breaks),insights:this.store.buildInsights(this.sessions,this.breaks,this.learner,this.catalog)}}emit(){let e=this.snapshot();for(let t of this.listeners)t(e)}flashStatus(e,t=3600){this.statusMessage=e,this.statusTimer!==null&&window.clearTimeout(this.statusTimer),this.statusTimer=window.setTimeout(()=>{this.statusMessage=null,this.emit()},t),this.emit()}startTimers(){this.tickInterval===null&&(this.lastTickMs=performance.now(),this.tickInterval=window.setInterval(()=>this.onTick(),1e3),this.calInterval=window.setInterval(()=>{this.calendar=y(this.calendarText,this.calendarName),this.checkCalendarWrapUp(),this.stage===`work`&&this.audio.setCircadianEvening(we(this.prefs)),this.emit()},15e3))}onTick(){let e=performance.now(),t=Math.min(5,Math.max(0,(e-this.lastTickMs)/1e3));if(this.lastTickMs=e,this.stage===`work`&&!this.paused){if(this.focusedSecondsFloat+=t,this.earRestActive?(this.earRestRemainingFloat-=t,this.earRestRemainingFloat<=0&&(this.earRestActive=!1,this.earRestRemainingFloat=0,this.earLoadSecondsFloat=0,this.flashStatus(`Ear rest complete — returning gently to focus`))):this.earLoadSecondsFloat+=t,this.tabSwitches<=2&&(this.flowSecondsFloat+=t),this.prefs.mode===`classic`&&this.plannedSeconds!==null){if(this.focusedSecondsFloat>=this.plannedSeconds){this.finishWorkBlock(!0,!0);return}}else{let e=this.focusedSecondsFloat/60,t=this.focusedSecondsFloat-this.lastBreakOfferAtSec;e>=75&&t>=300&&!this.breakOffer?(this.lastBreakOfferAtSec=this.focusedSecondsFloat,this.breakOffer={id:this.offerCounter++,reason:`hard_cap`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`75 minutes deep — time to recharge`,detail:`A short break locks in memory consolidation and keeps the next block crisp.`}):this.prefs.ear_rests&&!this.earRestActive&&this.earLoadSecondsFloat>=3e3&&t>=600&&!this.breakOffer&&(this.lastBreakOfferAtSec=this.focusedSecondsFloat,this.breakOffer={id:this.offerCounter++,reason:`natural_boundary`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`50 minutes of listening — rest your ears?`,detail:`Take a 3-minute soft ear rest without stopping your timer, or step into a break.`})}this.emit()}else if(this.stage===`break`){if(!this.paused){this.breakRemainingFloat-=t;let e=1-Math.max(0,this.breakRemainingFloat)/Math.max(1,this.breakTotalSeconds),n=e<.2?`release`:e<.8?`deep_rest`:`reentry`;if(this.breakPhase=n,!this.breakReturnCued&&this.breakRemainingFloat<=20&&this.breakRemainingFloat>0&&(this.breakReturnCued=!0,this.audio.cueReturn()),this.breakRemainingFloat<=0){this.completeBreak(!1);return}}this.emit()}}checkCalendarWrapUp(){if(this.stage!==`work`||!this.calendar.next_event)return;let e=this.calendar.next_event;e.minutes_until<=5&&e.minutes_until>=1&&!this.warnedMeetingIds.has(e.id)&&(this.warnedMeetingIds.add(e.id),this.meetingNudge={id:e.id,summary:e.summary,minutes_until:e.minutes_until,start_label:e.start_label},this.notify(`Upcoming meeting`,`${e.summary} starts in ${e.minutes_until} min (${e.start_label}).`))}applyAudioParams(e){let t=this.prefs,n=e&&!this.tuningOverridden?e.arm.intensity:t.focus_intensity,r=e&&!this.tuningOverridden?e.arm.hz_override:null,i=e&&!this.tuningOverridden?e.arm.pink_shield:t.speech_shield;this.audio.setVolume(t.volume),this.audio.setMentalGoal(t.mental_goal),this.audio.setFocusIntensity(n),this.audio.setPulseHzOverride(r),this.audio.setOnRampMinutes(t.on_ramp_minutes),this.audio.setToneTilt(t.tone_warmth),this.audio.setUnderlay(t.underlay_style,t.underlay_level),this.audio.setSpeechShield(i?.55:0),this.audio.setCircadianEvening(we(t)),this.audio.setFocusAnchor(t.focus_anchor),this.audio.setAnchorDistracted(!1),this.audio.setFlowProtection(t.flow_protection)}async togglePreview(e){if(this.stage===`ready`){if(this.errorMessage=null,this.previewWorldId===e)this.stopPreview();else{this.stopPreview(!1),this.previewWorldId=e,this.emit();try{if(await this.audio.prepareWorld(e),this.previewWorldId!==e||this.stage!==`ready`)return;this.applyAudioParams(null),this.audio.setOnRampMinutes(0),this.audio.startAdaptiveWork(),this.audio.setTransport(`running`),this.previewTimer=window.setTimeout(()=>{this.previewWorldId===e&&this.stage===`ready`&&this.stopPreview()},14e3),this.emit()}catch(e){this.previewWorldId=null,this.errorMessage=e instanceof Error?e.message:`Preview failed to start.`,this.emit()}}}}stopPreview(e=!0){this.previewTimer!==null&&(window.clearTimeout(this.previewTimer),this.previewTimer=null),this.previewWorldId!==null&&(this.previewWorldId=null,this.stage===`ready`&&this.audio.stop(),e&&this.emit())}selectWorld(e){this.worldId=e,this.updatePreferences({last_world:e})}async playOrSwitchWorld(e){if(this.stage===`ready`)await this.startSession({worldId:e,seconds:this.prefs.mode===`classic`?this.plannedSeconds:null,intention:this.intention,firstStep:this.firstStep});else if(this.stage===`work`){if(this.worldId===e){this.paused&&this.togglePause();return}await this.switchWorldLive(e)}}setDurationPreset(e){if(e===null){this.plannedSeconds=null,this.plannedMinutes=null,this.prefs.mode===`adaptive`?this.emit():this.updatePreferences({mode:`adaptive`});return}let t=Math.max(60,Math.round(e*60)),n=Math.floor(this.focusedSecondsFloat);this.plannedSeconds=this.stage===`work`&&n>=t?n+t:t,this.plannedMinutes=Math.max(1,Math.round(this.plannedSeconds/60)),this.prefs.mode===`classic`?this.emit():this.updatePreferences({mode:`classic`})}setCustomDurationSeconds(e){if(e===null||e<=0){this.plannedSeconds=null,this.plannedMinutes=null,this.prefs.mode===`adaptive`?this.emit():this.updatePreferences({mode:`adaptive`});return}let t=Math.max(10,Math.min(43200,Math.round(e)));this.stage===`work`?(this.plannedSeconds=Math.floor(this.focusedSecondsFloat)+t,this.plannedMinutes=Math.max(1,Math.round(this.plannedSeconds/60))):(this.plannedSeconds=t,this.plannedMinutes=Math.max(1,Math.round(t/60))),this.prefs.mode===`classic`?this.emit():this.updatePreferences({mode:`classic`})}setBreakRemainingSeconds(e){if(this.stage!==`break`)return;let t=Math.max(10,Math.min(7200,Math.round(e)));this.breakRemainingFloat=t,this.breakTotalSeconds=Math.max(this.breakTotalSeconds,t),this.breakReturnCued=t<=20,this.emit()}setPlannedMinutes(e){this.plannedMinutes=e,this.plannedSeconds=e===null?null:Math.max(60,Math.round(e*60)),this.emit()}setDraftInputs(e,t){this.intention=e,this.firstStep=t}toggleFirstStepDone(){this.firstStepDone=!this.firstStepDone,this.emit()}async startSession(e){this.errorMessage=null,this.stopPreview(!1),e?.worldId&&(this.worldId=e.worldId,this.prefs={...this.prefs,last_world:e.worldId},this.store.savePreferences(this.prefs)),e?.seconds===void 0?e?.minutes!==void 0&&(this.plannedMinutes=e.minutes,this.plannedSeconds=e.minutes===null?null:Math.max(60,Math.round(e.minutes*60))):(this.plannedSeconds=e.seconds,this.plannedMinutes=e.seconds===null?null:Math.max(1,Math.round(e.seconds/60))),e?.intention!==void 0&&(this.intention=e.intention.trim()),e?.firstStep!==void 0&&(this.firstStep=e.firstStep.trim()),this.firstStepDone=!1,this.breakOffer=null,this.pendingCheckin=null,this.meetingNudge=null,this.tooMuchFlag=!1,this.tabSwitches=0,this.lastHiddenAt=0,this.earRestActive=!1,this.earRestRemainingFloat=0,this.focusedSecondsFloat=0,this.flowSecondsFloat=0,this.lastBreakOfferAtSec=0,this.tuningOverridden=!1;let t=++this.switchToken,n=this.worldId;try{if(await this.audio.prepareWorld(n),t!==this.switchToken)return;this.activeArm=this.prefs.personal_tuning?fe(this.learner,this.prefs.speech_shield):null,this.applyAudioParams(this.activeArm),this.prefs.mode===`classic`&&this.plannedSeconds!==null?this.audio.startWork(this.plannedSeconds):this.audio.startAdaptiveWork(),this.audio.setTransport(`running`),this.prefs.start_ritual&&this.audio.triggerStartRitual(this.prefs.exhale_cue),this.stage=`work`,this.paused=!1,this.sessionStartMs=Date.now(),this.lastTickMs=performance.now(),this.activeSessionId=Date.now(),this.updateMediaSession(),this.emit()}catch(e){this.errorMessage=e instanceof Error?e.message:`Unable to start audio engine.`,this.emit()}}togglePause(){this.stage!==`ready`&&(this.paused=!this.paused,this.audio.setTransport(this.paused?`paused`:`running`),this.lastTickMs=performance.now(),this.updateMediaSession(),this.emit())}async switchWorldLive(e){if(e!==this.worldId&&(this.worldId=e,this.prefs={...this.prefs,last_world:e},this.store.savePreferences(this.prefs),this.emit(),this.stage===`work`)){let t=++this.switchToken;try{if(await this.audio.swapWork(e),t!==this.switchToken)return;this.applyAudioParams(this.activeArm),this.updateMediaSession();let n=this.catalog.find(t=>t.id===e)?.name??e;this.flashStatus(`Crossfading into ${n}`)}catch(e){this.errorMessage=e instanceof Error?e.message:`Failed to switch soundscape.`,this.emit()}}}setAutoLearn(e){this.prefs={...this.prefs,personal_tuning:e},this.store.savePreferences(this.prefs),this.tuningOverridden=!1,e?(this.visitMeta.autolearn_nudge_dismissed||(this.visitMeta={...this.visitMeta,autolearn_nudge_dismissed:!0},this.store.saveVisitMeta(this.visitMeta)),this.activeArm=this.stage===`work`?fe(this.learner,this.prefs.speech_shield):null,this.stage===`work`&&this.applyAudioParams(this.activeArm),this.flashStatus(`Auto-learn on — tuning oscillations over your upcoming blocks`)):(this.activeArm=null,(this.stage===`work`||this.previewWorldId!==null)&&this.applyAudioParams(null),this.flashStatus(`Auto-learn off — manual oscillation control active`)),this.emit()}selectManualOscillation(e){let t=this.prefs.personal_tuning;this.prefs={...this.prefs,focus_intensity:e,personal_tuning:!1},this.store.savePreferences(this.prefs),this.activeArm=null,this.tuningOverridden=!1,(this.stage===`work`||this.previewWorldId!==null)&&(this.applyAudioParams(null),this.previewWorldId!==null&&this.audio.setOnRampMinutes(0)),t?this.flashStatus(`Switched to manual oscillation level`):this.emit()}dismissAutoLearnBanner(){this.visitMeta={...this.visitMeta,autolearn_nudge_dismissed:!0},this.store.saveVisitMeta(this.visitMeta),this.emit()}overridePersonalTuning(){this.setAutoLearn(!1)}startEarRest(){this.stage===`work`&&(this.earRestActive=!0,this.earRestRemainingFloat=180,this.breakOffer=null,this.audio.startEarRest(this.prefs.ear_rest_bed),this.store.recordEarRest(),this.flashStatus(`Resting ears for 3 minutes — your timer stays running`),this.emit())}reportFeedback(e){if(this.stage===`work`)switch(e){case`in_the_zone`:this.audio.setAdaptiveSound(1,2,`hold`,0),this.flashStatus(`Holding steady — keeping this exact balance`);break;case`drifting`:this.audio.triggerMrt(`pulse_boost`,180),this.flashStatus(`Gentle 3-minute focus pulse boost + scene refresh`);break;case`tired`:this.breakOffer={id:this.offerCounter++,reason:`fatigue`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`Feeling low energy — take a quick reset?`,detail:`A 5-minute guided break restores alertness faster than pushing through.`},this.audio.setAdaptiveSound(.7,1,`slow`,-1.5),this.emit();break;case`too_much`:this.tooMuchFlag=!0,this.audio.setAdaptiveSound(.55,1,`deliberate_calm`,-2.5),this.prefs.focus_intensity===`strong`?this.updatePreferences({focus_intensity:`medium`}):this.prefs.focus_intensity===`medium`&&this.updatePreferences({focus_intensity:`weak`}),this.flashStatus(`Dialed back — softer energy and lighter texture`);break;case`too_little`:this.audio.triggerMrt(`energy_lift`,180),this.audio.setAdaptiveSound(1.35,3,`deliberate_pulse`,.8),this.flashStatus(`Lifting drive — fuller rhythm and forward momentum`)}}nextBreakMinutes(){return this.blocksSinceLong>=2?20:5}takeBreakNow(){this.stage===`work`&&this.finishWorkBlock(!0,!0)}endSessionNow(){this.stage===`break`?this.completeBreak(!0):this.stage===`work`&&this.finishWorkBlock(!1,!1)}finishWorkBlock(e,t){let n=Math.round(this.focusedSecondsFloat),r=this.plannedSeconds??(this.plannedMinutes?this.plannedMinutes*60:1500),i=t||n>=Math.min(720,r*.5),a=this.activeSessionId??Date.now();if(n>=60){let t={id:a,date:E(new Date(this.sessionStartMs||Date.now())),started_at:this.sessionStartMs||Date.now(),hour:new Date(this.sessionStartMs||Date.now()).getHours(),world:this.worldId,goal:this.prefs.mental_goal,mode:this.prefs.mode,planned_minutes:this.prefs.mode===`classic`?this.plannedMinutes:null,focused_seconds:n,completed:i,intention:this.intention,rating:null,arm_id:this.activeArm&&!this.tuningOverridden?this.activeArm.arm.id:null,score:null,too_much:this.tooMuchFlag,flow_seconds:Math.round(this.flowSecondsFloat),tab_switches:this.tabSwitches};this.sessions=[...this.sessions,t],this.store.saveSessions(this.sessions),i&&(this.blocksSinceLong=(this.blocksSinceLong+1)%3,this.store.saveBlocksSinceLong(this.blocksSinceLong)),n>=180&&(this.pendingCheckin={epoch:this.checkinEpoch++,sessionId:a,focused_minutes:Math.max(1,Math.round(n/60)),going_to_break:e,blinded:!(!this.activeArm?.blinded||this.tuningOverridden),existing_next_step:this.resumeNote})}if(this.breakOffer=null,this.earRestActive=!1,this.earLoadSecondsFloat=0,e){let e=this.nextBreakMinutes();this.isLongBreak=e>=20,this.breakTotalSeconds=e*60,this.breakRemainingFloat=e*60,this.breakPhase=`release`,this.breakReturnCued=!1,this.stage=`break`,this.paused=!1;let t={id:Date.now(),date:E(),started_at:Date.now(),planned_minutes:e,taken:!1,skipped:!1,extended_minutes:0};this.activeBreakRecordId=t.id,this.breaks=[...this.breaks,t],this.store.saveBreaks(this.breaks),this.audio.startBreak(this.prefs.mode===`adaptive`,this.prefs.silent_breaks,this.breakTotalSeconds),this.audio.setTransport(`running`),this.notify(this.isLongBreak?`Long recharge break`:`Time for a break`,`Step away for ${e} minutes — 4s inhale, 6s exhale.`)}else this.stage=`ready`,this.paused=!1,this.audio.stop();this.updateMediaSession(),this.emit()}extendBreak(e=5){this.stage===`break`&&(this.breakTotalSeconds+=e*60,this.breakRemainingFloat+=e*60,this.breakReturnCued=!1,this.activeBreakRecordId!==null&&(this.breaks=this.breaks.map(t=>t.id===this.activeBreakRecordId?{...t,extended_minutes:t.extended_minutes+e}:t),this.store.saveBreaks(this.breaks)),this.flashStatus(`Extended break by ${e} minutes`),this.emit())}skipBreak(){this.stage===`break`&&this.completeBreak(!0)}completeBreak(e){this.activeBreakRecordId!==null&&(this.breaks=this.breaks.map(t=>t.id===this.activeBreakRecordId?{...t,taken:!e,skipped:e}:t),this.store.saveBreaks(this.breaks),this.activeBreakRecordId=null),this.stage=`ready`,this.paused=!1,this.audio.stop(),e||(this.notify(`Break complete`,`Ready whenever you want to start your next focus block.`),this.flashStatus(`Break complete — ready for your next block`)),this.updateMediaSession(),this.emit()}submitCheckin(e,t){let n=this.pendingCheckin;if(this.pendingCheckin=null,t.trim()&&(this.resumeNote=t.trim(),this.store.saveResumeNote(this.resumeNote)),n){let t=this.sessions.findIndex(e=>e.id===n.sessionId);if(t>=0){let n=this.sessions[t],r=n.score;if(n.arm_id!==null&&e!==null){let t=Math.max(1,n.focused_seconds/60),{state:i,score:a}=me(this.learner,n.arm_id,{rating:e,work_ratio:Math.min(1,n.flow_seconds/Math.max(1,n.focused_seconds)),diverting_switches_per_min:n.tab_switches/t,completed:n.completed,too_much:n.too_much,early_stop:!n.completed});this.learner=i,this.store.saveLearner(this.learner),r=a}let i={...n,rating:e,score:r};this.sessions=[...this.sessions.slice(0,t),i,...this.sessions.slice(t+1)],this.store.saveSessions(this.sessions)}}this.emit()}dismissBreakOffer(){this.breakOffer=null,this.emit()}dismissMeetingNudge(){this.meetingNudge=null,this.emit()}clearResumeNote(){this.resumeNote=``,this.store.saveResumeNote(``),this.emit()}addParkingItem(e){let t=e.trim();if(!t)return;let n={id:Date.now(),created_at:new Date().toISOString(),text:t,done:!1};this.parking=[n,...this.parking],this.store.saveParking(this.parking),this.flashStatus(`Parked for later — back to focus`),this.emit()}toggleParkingItem(e){this.parking=this.parking.map(t=>t.id===e?{...t,done:!t.done}:t),this.store.saveParking(this.parking),this.emit()}deleteParkingItem(e){this.parking=this.parking.filter(t=>t.id!==e),this.store.saveParking(this.parking),this.emit()}importIcsFile(e,t){this.calendarText=e,this.calendarName=t,this.store.saveCalendar(e,t),this.calendar=y(e,t),this.flashStatus(`Loaded ${this.calendar.today_events.length} event${this.calendar.today_events.length===1?``:`s`} for today`),this.emit()}clearCalendar(){this.calendarText=null,this.calendarName=null,this.store.saveCalendar(null,null),this.calendar=y(null,null),this.meetingNudge=null,this.emit()}saveAsrsAnswers(e){this.updatePreferences({asrs_answers:e}),this.learner=se(this.learner,e),this.store.saveLearner(this.learner),this.flashStatus(e?`Focus check saved — tuning prior updated`:`Focus check cleared`),this.emit()}resetLearner(){this.learner=oe(this.prefs.asrs_answers),this.store.saveLearner(this.learner),this.flashStatus(`Personal focus calibration reset`),this.emit()}async requestNotifications(){if(!(`Notification`in window)){this.flashStatus(`Browser notifications are not supported here`);return}let e=await Notification.requestPermission()===`granted`;this.updatePreferences({notifications_enabled:e}),this.flashStatus(e?`Gentle break notifications enabled`:`Notification permission declined`)}updatePreferences(e){if(this.prefs={...this.prefs,...e},this.store.savePreferences(this.prefs),e.theme!==void 0&&this.applyTheme(),this.stage===`work`||this.previewWorldId!==null){let e=this.stage===`work`?this.activeArm:null;this.applyAudioParams(e),this.previewWorldId!==null&&this.audio.setOnRampMinutes(0)}else this.stage===`break`&&this.audio.setVolume(this.prefs.volume);this.emit()}applyTheme(){let e=document.documentElement;this.prefs.theme===`dark`?e.dataset.theme=`dark`:this.prefs.theme===`light`?e.dataset.theme=`light`:delete e.dataset.theme}notify(e,t){if(this.prefs.notifications_enabled&&`Notification`in window&&Notification.permission===`granted`)try{new Notification(e,{body:t,silent:!0})}catch{}}updateMediaSession(){if(!(`mediaSession`in navigator))return;let e=navigator.mediaSession;if(this.stage===`ready`){e.playbackState=`none`;return}let t=this.stage===`break`?`Break Air`:this.catalog.find(e=>e.id===this.worldId)?.name??this.worldId;try{e.metadata=new MediaMetadata({title:this.intention||(this.stage===`break`?`Guided Recovery Break`:`Deep Focus Session`),artist:`Sonoscape · ${t}`,album:`Sonoscape Focus Audio`}),e.playbackState=this.paused?`paused`:`playing`,e.setActionHandler(`play`,()=>{this.paused&&this.togglePause()}),e.setActionHandler(`pause`,()=>{this.paused||this.togglePause()}),e.setActionHandler(`stop`,()=>this.endSessionNow()),e.setActionHandler(`nexttrack`,()=>{if(this.stage!==`work`)return;let e=this.catalog.filter(e=>e.category!==`break`);if(e.length<2)return;let t=e[(e.findIndex(e=>e.id===this.worldId)+1)%e.length];this.switchWorldLive(t.id)})}catch{}}},D=[{id:`deep_focus`,label:`Focus`,band:`15–16 Hz Beta`,hint:`Steady rhythmic drive & beta phase-locking for deep analytical work.`},{id:`study`,label:`Study`,band:`11–12 Hz Alpha`,hint:`Calm alpha focus with melody pulled -16 dB & speech-band masking so reading stays clear.`},{id:`creative`,label:`Create`,band:`8–9 Hz Alpha-Theta`,hint:`Looser harmonic motion and melodic blooms for open ideation.`},{id:`wind_down`,label:`Unwind`,band:`5–6 Hz Theta`,hint:`Slower theta rhythm and warmer tilt for decompression.`}],Ee=[{id:`off`,label:`Off`},{id:`weak`,label:`Light`},{id:`medium`,label:`Medium`},{id:`strong`,label:`Strong`}],De=[0,3,5,8],Oe=[{id:`off`,label:`None`},{id:`rain`,label:`Rain`},{id:`brown`,label:`Brown`},{id:`vinyl`,label:`Vinyl`}],ke=[{id:`auto`,label:`Match`,swatch:`conic-gradient(from 40deg, #489ea8, #de8564, #8f5c9e, #489ea8)`},{id:`coast`,label:`Coast`,swatch:`linear-gradient(135deg, #2b8a96, #de8564)`},{id:`velvet`,label:`Velvet`,swatch:`linear-gradient(135deg, #9e3d5e, #cf9455)`},{id:`ember`,label:`Amber`,swatch:`linear-gradient(135deg, #d96236, #d8a35a)`},{id:`midnight`,label:`Indigo`,swatch:`linear-gradient(135deg, #4256a8, #7b5ba6)`},{id:`aurora`,label:`Aurora`,swatch:`linear-gradient(135deg, #278087, #6e70c4)`},{id:`forest`,label:`Forest`,swatch:`linear-gradient(135deg, #35756a, #b58746)`},{id:`mono`,label:`Mono`,swatch:`linear-gradient(135deg, #6b6b73, #a8a8b0)`}],O={dub_coast:{light:{base:`#ecefe9`,colors:[`#3595a3`,`#e07a58`,`#3c68ad`,`#5ab0a2`],accent:`#237b8a`},dark:{base:`#0a1016`,colors:[`#1b8796`,`#d96743`,`#274f96`,`#288a7d`],accent:`#58c9d4`}},velvet_house:{light:{base:`#f2ecee`,colors:[`#bf5475`,`#d6934c`,`#6a59ab`,`#a85a6f`],accent:`#a83659`},dark:{base:`#120b11`,colors:[`#a62e56`,`#c97d2c`,`#4a3a94`,`#8f3554`],accent:`#eb789a`}},micro_pulse:{light:{base:`#ebf1f0`,colors:[`#38a396`,`#467ac9`,`#61b585`,`#4295b8`],accent:`#1e7d73`},dark:{base:`#0a1214`,colors:[`#1b8c7f`,`#2860b8`,`#358c62`,`#227499`],accent:`#56d1c0`}},warm_synth:{light:{base:`#f3efe9`,colors:[`#e87443`,`#dca14e`,`#cf6361`,`#eb965e`],accent:`#d44d27`},dark:{base:`#140e0c`,colors:[`#d65627`,`#bd7d28`,`#a33b4d`,`#c76130`],accent:`#f07148`}},kinetic_flow:{light:{base:`#ecf0f5`,colors:[`#4374d4`,`#3da6c4`,`#7b62cc`,`#4690c4`],accent:`#295bc0`},dark:{base:`#090e18`,colors:[`#2858bf`,`#1f83a3`,`#5c3eb8`,`#256da3`],accent:`#639eff`}},orbital_glass:{light:{base:`#edf1f4`,colors:[`#4ca1ad`,`#7877cc`,`#5ca898`,`#8d6ec4`],accent:`#4862b8`},dark:{base:`#0b0e16`,colors:[`#227c8a`,`#5351b3`,`#2c8574`,`#6b47a8`],accent:`#82a7f2`}},midnight_study:{light:{base:`#eeeff4`,colors:[`#5b6ec2`,`#896cc2`,`#cc9860`,`#4d77a8`],accent:`#4759b0`},dark:{base:`#0b0c14`,colors:[`#3b4fa8`,`#6a44a3`,`#a87434`,`#2c5487`],accent:`#8297f0`}},tape_loft:{light:{base:`#f4eee9`,colors:[`#e0895c`,`#d4a157`,`#c47182`,`#db8a6c`],accent:`#c25738`},dark:{base:`#150f0d`,colors:[`#bd6237`,`#b07e30`,`#9c485c`,`#b35c42`],accent:`#e88864`}},kyoto_felt:{light:{base:`#f3efee`,colors:[`#cf8b84`,`#94ab8f`,`#8398b8`,`#c9a389`],accent:`#9e5654`},dark:{base:`#131011`,colors:[`#9e5d58`,`#5c7859`,`#52688c`,`#947259`],accent:`#d69792`}},ignition_pulse:{light:{base:`#f4eee9`,colors:[`#ed6432`,`#e69b2e`,`#d95e4c`,`#f0823c`],accent:`#d9481c`},dark:{base:`#160d0a`,colors:[`#d94c1a`,`#c77d16`,`#b53b2f`,`#cf6421`],accent:`#f57445`}},cedar_guitar:{light:{base:`#f2efe8`,colors:[`#c98b44`,`#81a162`,`#bf7445`,`#ad9c53`],accent:`#9e5e22`},dark:{base:`#13110b`,colors:[`#a66926`,`#5c7d3c`,`#945028`,`#857432`],accent:`#db9b4d`}},calm_horizon:{light:{base:`#edf2f0`,colors:[`#52998b`,`#6392b5`,`#87a87e`,`#4d8e9e`],accent:`#2e7569`},dark:{base:`#0a1212`,colors:[`#28786a`,`#31658a`,`#51784d`,`#25687a`],accent:`#68c2b1`}},rain_room:{light:{base:`#edf1f3`,colors:[`#5389a6`,`#61a39f`,`#7285ab`,`#4e96b3`],accent:`#2c708c`},dark:{base:`#0a1014`,colors:[`#296885`,`#2e7d79`,`#415582`,`#267291`],accent:`#63b3d1`}},deep_brown:{light:{base:`#f1ede8`,colors:[`#b5815a`,`#9c715c`,`#c99e73`,`#8f6c52`],accent:`#8c5734`},dark:{base:`#120e0b`,colors:[`#8a5732`,`#704635`,`#9e7242`,`#66432d`],accent:`#d19260`}},ember_cabin:{light:{base:`#f3ece8`,colors:[`#db5f30`,`#c78038`,`#a34538`,`#cc6b3f`],accent:`#c4401b`},dark:{base:`#150c09`,colors:[`#c44618`,`#ab641d`,`#8c2c24`,`#b34f24`],accent:`#f06e41`}},break_air:{light:{base:`#edf2ef`,colors:[`#5fa38b`,`#5e91bd`,`#9ab07d`,`#549aa8`],accent:`#33806b`},dark:{base:`#0a1212`,colors:[`#2e8068`,`#2f6596`,`#68824c`,`#266d7d`],accent:`#75c7ab`}}},Ae={coast:O.dub_coast,velvet:O.velvet_house,ember:O.warm_synth,midnight:O.midnight_study,aurora:O.orbital_glass,forest:O.calm_horizon,mono:{light:{base:`#f1f0ec`,colors:[`#8e8e96`,`#b0afa8`,`#75757d`,`#a3a29c`],accent:`#3a3a40`},dark:{base:`#0e0e10`,colors:[`#505059`,`#383840`,`#63636e`,`#44444d`],accent:`#c8c7c0`}}};function k(e){let t=e.replace(`#`,``).trim(),n=t.length===3?t.split(``).map(e=>e+e).join(``):t,r=parseInt(n,16);return Number.isFinite(r)?[(r>>16&255)/255,(r>>8&255)/255,(r&255)/255]:[.3,.47,.78]}function A([e,t,n]){let r=e=>Math.max(0,Math.min(255,Math.round(e*255))).toString(16).padStart(2,`0`);return`#${r(e)}${r(t)}${r(n)}`}function je([e,t,n]){let r=Math.max(e,t,n),i=Math.min(e,t,n),a=(r+i)*.5;if(r===i)return[0,0,a];let o=r-i,s=a>.5?o/(2-r-i):o/(r+i),c=0;return c=r===e?(t-n)/o+(t<n?6:0):r===t?(n-e)/o+2:(e-t)/o+4,[c/6*360,s,a]}function j(e,t,n){let r=(e%360+360)%360/360,i=Math.max(0,Math.min(1,t)),a=Math.max(0,Math.min(1,n));if(i===0)return[a,a,a];let o=a<.5?a*(1+i):a+i-a*i,s=2*a-o,c=e=>{let t=e;return t<0&&(t+=1),t>1&&--t,t<1/6?s+(o-s)*6*t:t<1/2?o:t<2/3?s+(o-s)*(2/3-t)*6:s};return[c(r+1/3),c(r),c(r-1/3)]}function Me(e,t){let[n,r,i]=je(k(e)),a=Math.max(.28,Math.min(.76,r||.45));return t?{base:A(j(n,Math.min(.28,a*.45),.06)),colors:[A(j(n,a*.96,Math.max(.32,Math.min(.46,i*.8)))),A(j(n+34,a*.92,.4)),A(j(n-38,a*.85,.34)),A(j(n+16,a*.88,.36))],accent:A(j(n,Math.min(.84,a*1.08),.65))}:{base:A(j(n,Math.min(.16,a*.28),.945)),colors:[A(j(n,a*.84,Math.max(.5,Math.min(.62,i)))),A(j(n+32,a*.8,.58)),A(j(n-36,a*.76,.55)),A(j(n+14,a*.78,.6))],accent:A(j(n,Math.min(.82,a*1.05),.42))}}function Ne(e,t,n,r){if(e===`custom`)return Me(t,r);if(e!==`auto`){let t=Ae[e]??O.warm_synth;return r?t.dark:t.light}let i=O[n]??O.warm_synth;return r?i.dark:i.light}var Pe=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,Fe=`
precision mediump float;
varying vec2 vUv;

uniform float uTime;
uniform float uFlow;
uniform float uBass;
uniform float uKick;
uniform float uMid;
uniform float uActive;
uniform float uDark;
uniform vec2 uRes;
uniform vec3 uBase;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uC4;

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

// Smooth 2-stage liquid domain warp creating Apple-Music-style folded silk color currents
vec2 fluidWarp(vec2 p, float t, float amp) {
  vec2 q = p;
  q += amp * 0.52 * vec2(
    sin(p.y * 2.15 + t * 0.72) + 0.55 * cos(p.x * 1.85 - t * 0.54),
    cos(p.x * 2.05 - t * 0.66) + 0.55 * sin(p.y * 1.95 + t * 0.48)
  );
  vec2 r = rot(0.32 * sin(t * 0.21)) * q;
  q += amp * 0.34 * vec2(
    sin(r.y * 3.1 - t * 0.58 + 1.4),
    cos(r.x * 2.9 + t * 0.62 - 0.8)
  );
  return q;
}

float softPlume(vec2 p, vec2 center, float radius) {
  vec2 d = p - center;
  float dist2 = dot(d, d);
  return exp(-dist2 / max(0.06, radius * radius));
}

void main() {
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  // Subtle breathing zoom & radial push on low-end kick / sub-bass swells
  float lowPulse = uBass * 0.55 + uKick * 0.85;
  p *= 1.0 - lowPulse * 0.085;

  // Fluid advection driven gently by time + low-end groove energy
  float warpAmp = 0.42 + uBass * 0.20 + uKick * 0.30;
  vec2 wp = fluidWarp(p, uFlow, warpAmp);

  // 5 smoothly orbiting organic color lobes (coprime frequencies -> never loops stiffly)
  float t1 = uFlow * 0.52 + uTime * 0.08;
  float t2 = uFlow * 0.41 - uTime * 0.07;
  float t3 = uFlow * 0.34 + uTime * 0.06;
  float t4 = uFlow * 0.47 - uTime * 0.05;

  vec2 c1 = vec2(sin(t1 * 0.91) * 0.62 * aspect * 0.55, cos(t1 * 0.73) * 0.44);
  vec2 c2 = vec2(cos(t2 * 0.83 + 1.3) * 0.66 * aspect * 0.55, sin(t2 * 0.67 - 0.6) * 0.48);
  vec2 c3 = vec2(sin(t3 * 0.77 - 2.1) * 0.58 * aspect * 0.55, cos(t3 * 0.89 + 0.9) * 0.46);
  vec2 c4 = vec2(cos(t4 * 0.63 + 2.7) * 0.52 * aspect * 0.55, sin(t4 * 0.97 + 1.7) * 0.40);
  // Secondary orbiting bass-reactive core plume that blooms on kicks
  vec2 c5 = vec2(sin(t2 * 0.55 + 0.4) * 0.36, cos(t1 * 0.49 - 1.1) * 0.30);

  float rBoost = 1.0 + uBass * 0.22 + uKick * 0.26;
  float w1 = softPlume(wp, c1, 0.74 * rBoost) * (0.95 + 0.28 * sin(uTime * 0.23));
  float w2 = softPlume(wp, c2, 0.78 * rBoost) * (0.92 + 0.26 * cos(uTime * 0.19 + 1.1));
  float w3 = softPlume(wp, c3, 0.72 * rBoost) * (0.90 + 0.28 * sin(uTime * 0.17 + 2.4));
  float w4 = softPlume(wp, c4, 0.68 * rBoost) * (0.85 + 0.25 * cos(uTime * 0.29 - 0.7));
  float w5 = softPlume(wp, c5, 0.56 * (1.0 + uKick * 0.45)) * (0.35 + uBass * 0.42 + uKick * 0.58);

  float wSum = w1 + w2 + w3 + w4 + w5 + 0.0001;
  vec3 fieldCol = (
    uC1 * (w1 + w5 * 0.55) +
    uC2 * (w2 + w5 * 0.45) +
    uC3 * w3 +
    uC4 * w4
  ) / wSum;

  // Silky liquid sheen along smooth fluid fold ridges (Apple Music iridescent depth on bass & kicks)
  float fold = sin(wp.x * 2.4 + wp.y * 1.9 + uFlow * 0.65) * cos(wp.y * 2.1 - wp.x * 1.7 - uFlow * 0.45);
  float ridge = smoothstep(0.18, 0.92, abs(fold));
  vec3 sheenCol = mix(uC2, uC4, 0.5 + 0.5 * sin(uFlow * 0.33));
  fieldCol = mix(fieldCol, sheenCol * (uDark > 0.5 ? 1.24 : 1.06), ridge * (0.14 + uKick * 0.24 + uMid * 0.12));

  // Blend liquid field over studio base canvas with calibrated legibility for both dark & light themes
  float fieldCoverage = clamp(pow(wSum * 0.58, 0.78), 0.0, 1.0);
  float intensity = mix(
    uDark > 0.5 ? 0.58 : 0.38,
    uDark > 0.5 ? 0.84 : 0.54,
    uActive
  );
  intensity += uBass * (uDark > 0.5 ? 0.12 : 0.08) + uKick * (uDark > 0.5 ? 0.14 : 0.09);

  vec3 col = mix(uBase, fieldCol, clamp(fieldCoverage * intensity, 0.0, uDark > 0.5 ? 0.94 : 0.68));

  // Gentle luminous swell on kick hits (soft studio lighting bloom, never harsh strobe)
  float centerGlow = exp(-dot(p, p) * 1.45);
  col += (uDark > 0.5 ? 1.0 : -0.18) * (fieldCol - uBase) * centerGlow * (uKick * 0.22 + uBass * 0.09);

  // Subtle architectural edge vignette for crisp foreground contrast
  float vig = smoothstep(1.38, 0.22, length(p));
  col = mix(uBase, col, 0.76 + 0.24 * vig);

  // Micro triangular dither to eliminate 8-bit gradient banding on wide monitors
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += dither * (1.2 / 255.0);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;function Ie(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(e.deleteShader(r),null)):null}var Le=class{canvas;gl=null;uniforms={};rafId=null;lastTs=0;time=0;flow=0;activeTarget=0;activeSmooth=0;darkTarget=1;darkSmooth=1;goalSpeed=1;curBase=[.08,.06,.06];curC=[[.84,.34,.15],[.74,.49,.16],[.64,.23,.3],[.78,.38,.19]];tgtBase=[...this.curBase];tgtC=[[...this.curC[0]],[...this.curC[1]],[...this.curC[2]],[...this.curC[3]]];snappedInitial=!1;reducedMotion=!1;bands={bass:0,kick:0,mid:0,level:0};sampleAudio;constructor(e,t){this.canvas=e,this.sampleAudio=t,this.reducedMotion=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,this.initWebGL(),document.addEventListener(`visibilitychange`,()=>{document.hidden?this.stop():(this.lastTs=performance.now(),this.start())})}isActive(){return this.gl!==null}initWebGL(){let e=this.canvas.getContext(`webgl`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:`low-power`,preserveDrawingBuffer:!1});if(!e)return;let t=Ie(e,e.VERTEX_SHADER,Pe),n=Ie(e,e.FRAGMENT_SHADER,Fe);if(!t||!n)return;let r=e.createProgram();if(!r)return;if(e.attachShader(r,t),e.attachShader(r,n),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS)){e.deleteProgram(r);return}e.useProgram(r);let i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);let a=e.getAttribLocation(r,`aPos`);e.enableVertexAttribArray(a),e.vertexAttribPointer(a,2,e.FLOAT,!1,0,0);for(let t of[`uTime`,`uFlow`,`uBass`,`uKick`,`uMid`,`uActive`,`uDark`,`uRes`,`uBase`,`uC1`,`uC2`,`uC3`,`uC4`])this.uniforms[t]=e.getUniformLocation(r,t);this.canvas.width=384,this.canvas.height=216,e.viewport(0,0,384,216),this.gl=e}setState(e){this.tgtBase=k(e.palette.base),this.tgtC=[k(e.palette.colors[0]),k(e.palette.colors[1]),k(e.palette.colors[2]),k(e.palette.colors[3])],this.darkTarget=+!!e.dark,this.activeTarget=+!!e.playing,this.goalSpeed=e.goal===`deep_focus`?1.05:e.goal===`creative`?1.2:e.goal===`wind_down`?.72:.9,this.snappedInitial||(this.snappedInitial=!0,this.curBase=[...this.tgtBase],this.curC=[[...this.tgtC[0]],[...this.tgtC[1]],[...this.tgtC[2]],[...this.tgtC[3]]],this.darkSmooth=this.darkTarget,this.activeSmooth=this.activeTarget)}start(){if(!this.gl||this.rafId!==null||document.hidden)return;this.lastTs=performance.now();let e=t=>{this.rafId=window.requestAnimationFrame(e);let n=Math.min(.05,Math.max(.001,(t-this.lastTs)/1e3));this.lastTs=t,this.renderFrame(n)};this.rafId=window.requestAnimationFrame(e)}stop(){this.rafId!==null&&(window.cancelAnimationFrame(this.rafId),this.rafId=null)}renderFrame(e){let t=this.gl;if(!t)return;this.sampleAudio(this.bands,this.activeTarget>.5);let n=1-Math.exp(-e*1.45);for(let e=0;e<3;e+=1){this.curBase[e]+=(this.tgtBase[e]-this.curBase[e])*n;for(let t=0;t<4;t+=1)this.curC[t][e]+=(this.tgtC[t][e]-this.curC[t][e])*n}if(this.darkSmooth+=(this.darkTarget-this.darkSmooth)*(1-Math.exp(-e*3)),this.activeSmooth+=(this.activeTarget-this.activeSmooth)*(1-Math.exp(-e*2.2)),!this.reducedMotion){this.time+=e;let t=(.14+.16*this.activeSmooth)*this.goalSpeed+this.bands.bass*.42+this.bands.kick*1.15;this.flow+=e*t}let r=this.uniforms;t.uniform1f(r.uTime,this.time),t.uniform1f(r.uFlow,this.flow),t.uniform1f(r.uBass,this.reducedMotion?0:this.bands.bass),t.uniform1f(r.uKick,this.reducedMotion?0:this.bands.kick),t.uniform1f(r.uMid,this.reducedMotion?0:this.bands.mid),t.uniform1f(r.uActive,this.activeSmooth),t.uniform1f(r.uDark,this.darkSmooth),t.uniform2f(r.uRes,window.innerWidth||1280,window.innerHeight||720),t.uniform3f(r.uBase,this.curBase[0],this.curBase[1],this.curBase[2]),t.uniform3f(r.uC1,this.curC[0][0],this.curC[0][1],this.curC[0][2]),t.uniform3f(r.uC2,this.curC[1][0],this.curC[1][1],this.curC[1][2]),t.uniform3f(r.uC3,this.curC[2][0],this.curC[2][1],this.curC[2][2]),t.uniform3f(r.uC4,this.curC[3][0],this.curC[3][1],this.curC[3][2]),t.drawArrays(t.TRIANGLE_STRIP,0,4)}},Re=[{id:`all`,label:`All`},{id:`house`,label:`House`},{id:`synth`,label:`Synth`},{id:`keys`,label:`Keys`},{id:`acoustic`,label:`Acoustic`},{id:`ambient`,label:`Ambient`}],ze={dub_coast:`house`,velvet_house:`house`,micro_pulse:`house`,warm_synth:`synth`,kinetic_flow:`synth`,orbital_glass:`synth`,midnight_study:`keys`,tape_loft:`keys`,kyoto_felt:`keys`,ignition_pulse:`acoustic`,cedar_guitar:`acoustic`,calm_horizon:`acoustic`,rain_room:`ambient`,deep_brown:`ambient`,ember_cabin:`ambient`},Be={dub_coast:`Deep dub · 122 BPM`,velvet_house:`Rhodes house · 120 BPM`,micro_pulse:`Microhouse · 124 BPM`,warm_synth:`Analog pad · 70 BPM`,kinetic_flow:`Electronica · 112 BPM`,orbital_glass:`Glass & synth · 68 BPM`,midnight_study:`Felt Rhodes · 80 BPM`,tape_loft:`Lo-fi keys · 76 BPM`,kyoto_felt:`Felt piano · 72 BPM`,ignition_pulse:`Marimba · 80 BPM`,cedar_guitar:`Acoustic guitar · 78 BPM`,calm_horizon:`Bowed cello`,rain_room:`Window rain`,deep_brown:`Velvet noise`,ember_cabin:`Hearth fire`},Ve={deep_focus:`15.5 Hz`,study:`11.2 Hz`,creative:`8.6 Hz`,wind_down:`6.2 Hz`},M={off:0,weak:35,medium:65,strong:100},N=new Te,P=null,F=`all`,I=!1,L=!1,R=``,z=[!1,!1,!1],B=null,V=!1,H=!1,He=``,Ue=``,We=0,U=``,Ge=``,Ke=``,qe=``,Je=``,W=document.getElementById(`deck-root`),G=document.getElementById(`drawer-root`),Ye=document.getElementById(`modal-root`),Xe=document.getElementById(`toast-root`),Ze=document.getElementById(`break-root`),Qe=document.getElementById(`status-led`),$e=document.getElementById(`mix-active-dot`),et=document.getElementById(`parking-count`),K=document.getElementById(`ambient-bg`),tt=document.getElementById(`ambient-canvas`),nt=window.matchMedia(`(prefers-color-scheme: dark)`),rt=new Le(tt,(e,t)=>N.audio.sampleAudioBands(e,t));rt.isActive()&&(K.dataset.webgl=`1`,rt.start());function it(e){return e===`dark`||e===`system`&&nt.matches}function at(e,t){let n=e.stage===`break`?`break_air`:e.worldId||`warm_synth`,r=e.stage===`break`||it(e.prefs.theme),i=Ne(t?`custom`:e.prefs.bg_palette,t??e.prefs.bg_custom_color,n,r),a=document.documentElement.style;a.setProperty(`--bg-1`,i.colors[0]),a.setProperty(`--bg-2`,i.colors[1]),a.setProperty(`--bg-3`,i.colors[2]),a.setProperty(`--bg-4`,i.colors[3]),a.setProperty(`--bg-accent`,i.accent);let o=(e.stage===`work`||e.stage===`break`)&&!e.paused;rt.setState({palette:i,dark:r,playing:o,goal:e.prefs.mental_goal})}nt.addEventListener(`change`,()=>{at(N.snapshot())});function q(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function J(e){let t=Math.max(0,Math.floor(e)),n=Math.floor(t/3600),r=Math.floor(t%3600/60),i=t%60;return n>0?`${n}:${String(r).padStart(2,`0`)}:${String(i).padStart(2,`0`)}`:`${String(r).padStart(2,`0`)}:${String(i).padStart(2,`0`)}`}function Y(e){if(e<60)return`${e}m`;let t=Math.floor(e/60),n=e%60;return n===0?`${t}h`:`${t}h ${n}m`}function ot(e){let t=Math.max(0,Math.round(e));return t%60==0?Y(Math.round(t/60)):J(t)}function st(e){let t=e.trim().toLowerCase();if(!t||t===`0`||t===`0:00`||t===`00:00`||t===`flow`||t===`off`||t===`none`||t===`inf`||t===`∞`)return{kind:`flow`};if(/^\d{1,3}:\d{1,2}(:\d{1,2})?$/.test(t)){let e=t.split(`:`).map(e=>Number(e));if(e.some(e=>!Number.isFinite(e)))return null;let n=e.length===3?e[0]*3600+e[1]*60+e[2]:e[0]*60+e[1];return n<=0?{kind:`flow`}:{kind:`seconds`,seconds:n}}if(/[hms]/.test(t)){let e=/(\d+(?:\.\d+)?)\s*([hms])/g,n=0,r=!1,i=t;for(let a of t.matchAll(e)){r=!0;let e=Number(a[1]),t=a[2];if(!Number.isFinite(e))return null;n+=t===`h`?e*3600:t===`m`?e*60:e,i=i.replace(a[0],``)}return r&&i.replace(/[\s,]+/g,``)===``?n<=0?{kind:`flow`}:{kind:`seconds`,seconds:Math.round(n)}:null}if(/^\d+(?:\.\d+)?$/.test(t)){let e=Number(t);return Number.isFinite(e)?e<=0?{kind:`flow`}:{kind:`seconds`,seconds:Math.round(e*60)}:null}return null}function ct(e,t,n,r){let i=st(e),a=i&&i.kind===`seconds`?i.seconds:n,o=Math.max(r?0:60,Math.min(43200,a+t));return o===0?`00:00`:J(o)}function X(e,t){return e.catalog.find(e=>e.id===t)?.name??t}function lt(e){let t=X(e,e.worldId).toUpperCase();if(e.loadingWorldId)return`LOADING · ${X(e,e.loadingWorldId).toUpperCase()} · ${e.loadingPct}%`;if(e.stage===`ready`){let n=Ve[e.prefs.mental_goal];return`STANDBY · ${t} · ${e.prefs.focus_intensity===`off`?`STEADY`:`${n} ${e.prefs.mental_goal===`deep_focus`?`BETA`:e.prefs.mental_goal===`study`?`ALPHA`:e.prefs.mental_goal===`creative`?`ALPHA-THETA`:`THETA`}`}`}if(e.paused)return`PAUSED · ${t}`;if(e.earRestActive)return`EAR REST · ${J(e.earRestRemainingSeconds)} LEFT`;if(e.blindedArm?.blinded&&!e.tuningOverridden)return`A/B CALIBRATION · ${t}`;let n=e.telemetry;if(n.onRampActive&&n.targetHz>0)return`RAMPING ${n.currentHz.toFixed(1)} → ${n.targetHz.toFixed(1)} HZ · ${J(n.onRampRemainingSecs)}`;if(n.currentHz>.2){let e=n.currentHz>=13?`BETA`:n.currentHz>=9.5?`ALPHA`:n.currentHz>=7.5?`ALPHA-THETA`:`THETA`;return`${n.currentHz.toFixed(1)} HZ ${e} · ${t}`}return`STEADY BED · ${t}`}function ut(e){let t=e.insights.proof;if(e.prefs.personal_tuning)return e.blindedArm?.blinded&&!e.tuningOverridden?`AUTO · LEARNING ${t.scored_blocks}/${t.abba_target}`:t.scored_blocks<t.abba_target?`AUTO · ${t.scored_blocks}/${t.abba_target} BLOCKS`:t.best_arm_label?`AUTO · ${t.best_arm_label.toUpperCase()}`:`AUTO · ACTIVE`;let n=M[e.prefs.focus_intensity];if(n===0)return`0% · OFF`;let r=e.telemetry;if(e.stage===`work`&&!e.paused){if(r.onRampActive&&r.targetHz>0)return`${n}% · ${r.currentHz.toFixed(1)} → ${r.targetHz.toFixed(1)} HZ`;if(r.currentHz>.2)return`${n}% · ${r.currentHz.toFixed(1)} HZ`}return`${n}% · ${Ve[e.prefs.mental_goal].toUpperCase()}`}function dt(e){return e.prefs.personal_tuning?58:M[e.prefs.focus_intensity]}function Z(e){return e.stage===`work`?e.remainingSeconds===null?e.elapsedSeconds:e.remainingSeconds:e.prefs.mode===`classic`&&e.plannedSeconds!==null?e.plannedSeconds:0}function ft(e){let t=e.catalog.filter(e=>e.category!==`break`),n=e.prefs.mode===`classic`?e.plannedSeconds:null,r=n===null||n===1500||n===2700||n===3600,i=e.stage===`work`&&!e.paused,a=e.loadingWorldId!==null,o=e.calendar,s=o.suggested_fit_minutes,c=i?`<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="3.5" height="12" rx="0.5"/><rect x="10.5" y="3" width="3.5" height="12" rx="0.5"/></svg>`:`<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M5 3.2v11.6L14.6 9 5 3.2z"/></svg>`;return`
    <section class="deck" aria-label="Focus audio player">
      <div class="deck-head">
        <div class="readout">
          <div class="clock-slot">
            ${V?`<input
                    type="text"
                    class="clock clock-input num"
                    id="deck-clock-input"
                    value="${q(He)}"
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
                    aria-label="Session timer ${J(Z(e))} — click to edit"
                  ><span id="deck-clock-text">${J(Z(e))}</span><span class="clock-edit-cue" aria-hidden="true">edit</span></button>`}
          </div>
          <div class="telemetry-line" id="deck-telemetry">${q(V?`ENTER TO SET · ↑↓ ±1M · E.G. 35, 12:30, 1H30M, FLOW`:lt(e))}</div>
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
          value="${q(R)}"
          maxlength="120"
          aria-label="Current focus intention"
        />

        <div class="duration-tabs" role="group" aria-label="Session length">
          <button type="button" class="dur-tab" data-dur="flow" aria-pressed="${n===null}">Flow</button>
          <button type="button" class="dur-tab num" data-dur="25" aria-pressed="${n===1500}">25m</button>
          <button type="button" class="dur-tab num" data-dur="45" aria-pressed="${n===2700}">45m</button>
          <button type="button" class="dur-tab num" data-dur="60" aria-pressed="${n===3600}">60m</button>
          ${!r&&n!==null?`<button type="button" class="dur-tab num" id="dur-custom-btn" aria-pressed="true" title="Click to edit custom duration">${q(ot(n))}</button>`:``}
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
              <span>${o.in_event_now?`Now: ${q(o.in_event_now)}`:`Next: ${q(o.next_event.summary)} at ${q(o.next_event.start_label)} (${o.next_event.minutes_until}m)`}</span>
              ${s?`<button type="button" class="text-action" id="fit-cal-btn">Fit ${s}m</button>`:``}
            </div>`:e.resumeNote&&e.stage===`ready`?`<div class="context-line">
                <span>Next step: ${q(e.resumeNote)}</span>
                <div style="display:flex;gap:10px">
                  <button type="button" class="text-action" id="use-resume-btn">Use</button>
                  <button type="button" class="text-action" id="clear-resume-btn">Clear</button>
                </div>
              </div>`:``}

      <div class="filter-strip" role="tablist" aria-label="Soundscape category">
        ${Re.map(e=>{let n=e.id===`all`?t.length:t.filter(t=>(t.category===`house`?`house`:ze[t.id]??`synth`)===e.id).length;return`<button type="button" class="filter-tab" role="tab" data-filter="${e.id}" aria-selected="${F===e.id}"><span>${e.label}</span><span class="filter-count num">${n}</span></button>`}).join(``)}
      </div>

      <div class="matrix" role="radiogroup" aria-label="Soundscapes">
        ${t.filter(e=>F===`all`||(e.category===`house`?`house`:ze[e.id]??`synth`)===F).map(t=>pt(t,e)).join(``)}
      </div>

      <div class="console-strip">
        <div class="mode-tabs" role="group" aria-label="Focus mode">
          ${D.map(t=>`
              <button type="button" class="mode-tab" data-goal="${t.id}" aria-pressed="${e.prefs.mental_goal===t.id}">
                <strong>${t.label}</strong>
                <span>${Ve[t.id]}</span>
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
          <span class="osc-bar" aria-hidden="true"><i id="deck-osc-fill" class="${e.prefs.personal_tuning?`is-auto`:``}" style="width:${dt(e)}%"></i></span>
          <span class="osc-readout num" id="deck-osc-val">${q(ut(e))}</span>
        </div>

        <div class="osc-controls">
          <div class="osc-levels ${e.prefs.personal_tuning?`is-auto-managed`:``}" role="group" aria-label="Oscillation amount">
            ${Ee.map(t=>`<button type="button" class="osc-lvl" data-deck-pulse="${t.id}" aria-pressed="${!e.prefs.personal_tuning&&e.prefs.focus_intensity===t.id}" title="${e.prefs.personal_tuning?`Switch to manual ${t.label} (${M[t.id]}%)`:`${t.label} (${M[t.id]}%)`}">${t.label}</button>`).join(``)}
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
              <label><input type="checkbox" data-pf="0" ${z[0]?`checked`:``} /> Phone away</label>
              <label><input type="checkbox" data-pf="1" ${z[1]?`checked`:``} /> Muted</label>
              <label><input type="checkbox" data-pf="2" ${z[2]?`checked`:``} /> Water</label>
            </div>`:``}
    </section>
  `}function pt(e,t){let n=t.worldId===e.id,r=n&&t.stage===`work`&&!t.paused,i=t.loadingWorldId===e.id,a=Be[e.id]??(e.bpm>0?`${Math.round(e.bpm)} BPM`:`Ambient`);return`
    <button
      type="button"
      class="world-cell ${n?`is-selected`:``} ${r?`is-playing`:``}"
      data-world="${q(e.id)}"
      role="radio"
      aria-checked="${n}"
    >
      <div class="cell-top">
        <span class="cell-name">${q(e.name)}</span>
        <span class="cell-ind">
          ${i?`<span class="cell-pct num" data-cell-pct="${q(e.id)}">${t.loadingPct}%</span>`:r?`<span class="eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>`:n?`<span class="cell-dot" aria-hidden="true"></span>`:``}
        </span>
      </div>
      <div class="cell-foot">
        <span class="cell-sub">${q(a)}</span>
        ${e.category===`house`?`<span class="cell-tag">HOUSE</span>`:``}
      </div>
    </button>
  `}function mt(e){let t=e.prefs,n=!(!e.blindedArm?.blinded||e.tuningOverridden),r=Math.min(100,Math.round(e.earLoadMinutes/50*100));return`
    <div>
      <div class="sec-head">
        <span class="sec-label">Neural Pulse</span>
        <span class="subtle mono" style="font-size:10.5px">${q((D.find(e=>e.id===t.mental_goal)??D[0]).band)}</span>
      </div>
      ${t.personal_tuning?`<div class="srow" style="padding-top:0">
              <div class="srow-text">
                <strong>${n?`Auto-Learn calibrating`:`Auto-Learn active`}</strong>
                <span>${n?`Oscillation depth hidden during this block to measure objective focus lift.`:`Sonoscape adapts focus oscillations automatically across sessions.`}</span>
              </div>
              <button type="button" class="flat-btn" id="override-ab-btn">Undo Auto</button>
            </div>`:`<div class="hseg">
              ${Ee.map(e=>`<button type="button" data-pulse="${e.id}" aria-pressed="${t.focus_intensity===e.id}">${e.label}</button>`).join(``)}
            </div>`}
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">ISO Warm-Up Ramp</span>
        <span class="subtle" style="font-size:11.5px">Alpha → target band</span>
      </div>
      <div class="hseg">
        ${De.map(e=>`<button type="button" data-warmup="${e}" aria-pressed="${t.on_ramp_minutes===e}">${e===0?`Instant`:`${e}m`}</button>`).join(``)}
      </div>
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">Background Layer</span>
        <span class="subtle num" id="mix-underlay-val" style="font-size:11.5px">${t.underlay_style===`off`?`Off`:`${Math.round(t.underlay_level*100)}%`}</span>
      </div>
      <div class="hseg">
        ${Oe.map(e=>`<button type="button" data-underlay="${e.id}" aria-pressed="${t.underlay_style===e.id}">${e.label}</button>`).join(``)}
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
  `}function ht(e){let{today:t,insights:n}=e,r=Math.max(30,...n.days.map(e=>e.focused_minutes)),i=n.proof,a=n.rhythm;return`
    <div class="stat-strip">
      <div class="stat-cell"><span class="stat-num num">${Y(t.focusedMinutes)}</span><span class="stat-lbl">Today</span></div>
      <div class="stat-cell"><span class="stat-num num">${t.completedBlocks}</span><span class="stat-lbl">Blocks</span></div>
      <div class="stat-cell"><span class="stat-num num">${t.breaksTaken}</span><span class="stat-lbl">Breaks</span></div>
      <div class="stat-cell"><span class="stat-num num">${Y(n.week_focused_minutes)}</span><span class="stat-lbl">7-day</span></div>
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
                <span class="bar-d">${q(e.label.slice(0,3))}</span>
              </div>
            `}).join(``)}
      </div>
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">Personal Tuning</span>
        <span class="subtle num" style="font-size:11px">${i.scored_blocks}/${i.lock_target} blocks</span>
      </div>
      <p class="muted" style="font-size:12.5px;line-height:1.5">${q(i.verdict)}</p>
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
                      <strong>${q(t.intention||X(e,t.world))}</strong>
                      <div class="subtle" style="font-size:11.5px">${n} · ${q(X(e,t.world))}${t.rating?` · ${t.rating}`:``}</div>
                    </div>
                    <span class="num">${Y(Math.max(1,Math.round(t.focused_seconds/60)))}</span>
                  </div>
                `}).join(``)}
          </div>`:``}

    <div style="border-top:1px solid var(--rule);padding-top:14px;display:grid;gap:10px">
      <span class="sec-label">Export Local Data</span>
      <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-2);cursor:pointer">
        <input type="checkbox" id="exp-int-cb" ${L?`checked`:``} />
        <span>Include intention text in JSON</span>
      </label>
      <div style="display:flex;gap:8px">
        <button type="button" class="flat-btn" id="exp-json-btn">Export JSON</button>
        <button type="button" class="flat-btn" id="exp-csv-btn">Export CSV</button>
      </div>
    </div>
  `}function gt(e){return`
    <form id="parking-form" style="display:flex;gap:8px">
      <input type="text" class="flat-input" id="parking-input" placeholder="Park a stray thought (Enter)..." maxlength="160" autofocus />
      <button type="submit" class="flat-btn is-solid">Add</button>
    </form>

    <div>
      ${e.parking.length===0?`<p class="muted" style="font-size:12.5px">Press <span class="mono">J</span> anytime while focusing to drop distractions here and keep working.</p>`:e.parking.map(e=>`
                  <div class="mini-list-row">
                    <label style="display:flex;align-items:center;gap:9px;flex:1;min-width:0;cursor:pointer;${e.done?`text-decoration:line-through;opacity:0.5`:``}">
                      <input type="checkbox" data-toggle-park="${e.id}" ${e.done?`checked`:``} />
                      <span style="overflow:hidden;text-overflow:ellipsis">${q(e.text)}</span>
                    </label>
                    <button type="button" class="text-action" data-del-park="${e.id}" aria-label="Delete">×</button>
                  </div>
                `).join(``)}
    </div>
  `}function _t(e){let t=e.prefs,n=e.calendar,r=t.asrs_answers??[-1,-1,-1,-1,-1,-1];return`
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
      <details class="flat-details" id="asrs-details" ${I?`open`:``}>
        <summary>
          <span>WHO ASRS-6 focus profile</span>
          <span class="subtle" style="font-size:11.5px">${t.asrs_answers?`Saved`:`Optional`}</span>
        </summary>
        <div style="display:grid;gap:12px;padding-top:12px">
          ${ee.map((e,t)=>`
              <div style="display:grid;gap:6px">
                <span style="font-size:12px;color:var(--ink-2)">${t+1}. ${q(e)}</span>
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
          <strong>${n.enabled?q(n.source_name||`calendar.ics`):`No calendar loaded`}</strong>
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
      <div class="srow is-stacked">
        <div class="srow-text">
          <strong>Background color</strong>
          <span>${t.bg_palette===`auto`?`Matches the active soundscape and reacts to low-end playback`:t.bg_palette===`custom`?`Custom tint (${t.bg_custom_color.toUpperCase()}) · low-end reactive`:`${ke.find(e=>e.id===t.bg_palette)?.label??t.bg_palette} palette · low-end reactive`}</span>
        </div>
        <div class="palette-grid" role="radiogroup" aria-label="Background color palette">
          ${ke.map(e=>`
              <button type="button" class="palette-chip" data-bg-palette="${e.id}" role="radio" aria-checked="${t.bg_palette===e.id}">
                <span class="palette-swatch" style="background:${e.swatch}"></span>
                <span>${e.label}</span>
              </button>
            `).join(``)}
          <label class="palette-chip palette-custom ${t.bg_palette===`custom`?`is-checked`:``}" title="Pick any custom background color">
            <span class="palette-swatch" id="bg-custom-swatch" style="background:${q(t.bg_custom_color)}"></span>
            <span>Custom</span>
            <input type="color" id="bg-custom-input" value="${q(t.bg_custom_color)}" aria-label="Custom background color" />
          </label>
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
  `}function vt(e){if(!P)return``;let t={mix:`Acoustic Mix`,today:`Today & Rhythm`,parking:`Parking Lot`,settings:`Settings`},n=P===`mix`?mt(e):P===`today`?ht(e):P===`parking`?gt(e):_t(e);return`
    <div class="sheet-backdrop" id="sheet-backdrop">
      <aside class="sheet" role="dialog" aria-modal="true" aria-label="${t[P]}">
        <header class="sheet-head">
          <span class="sheet-title">${t[P]}</span>
          <button type="button" class="text-action mono" id="close-sheet-btn">ESC</button>
        </header>
        <div class="sheet-body">${n}</div>
      </aside>
    </div>
  `}function yt(e){let t=e.pendingCheckin;return t?`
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
          value="${q(t.existing_next_step)}"
          maxlength="120"
        />
        <div class="hseg">
          <button type="button" data-rate="scattered">Scattered</button>
          <button type="button" data-rate="progress">Steady</button>
          <button type="button" data-rate="done">Locked in</button>
        </div>
      </div>
    </div>
  `:``}function bt(e){if(e.stage!==`break`)return``;let t=e.breakPhase,n=t===`release`?`Inhale 4 seconds, exhale 6 seconds.`:t===`deep_rest`?`Eyes off the screen. Let your mind wander.`:e.resumeNote?`Returning soon. Next: ${e.resumeNote}`:`Returning gently in a moment.`;return`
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
          ${H?`<input
                  type="text"
                  class="break-time break-clock-input num"
                  id="break-clock-input"
                  value="${q(Ue)}"
                  maxlength="8"
                  autocomplete="off"
                  spellcheck="false"
                  aria-label="Edit break timer"
                />`:`<button
                  type="button"
                  class="break-time break-clock-btn num"
                  id="break-clock"
                  title="Click to edit break time"
                  aria-label="Break timer ${J(e.breakRemainingSeconds)} — click to edit"
                ><span id="break-clock-text">${J(e.breakRemainingSeconds)}</span></button>`}
        </div>

        <p style="font-size:14.5px;color:rgba(238,237,232,0.78)">${q(H?`Enter minutes or MM:SS — press Enter to update.`:n)}</p>

        <div class="break-actions">
          <button type="button" class="flat-btn" id="brk-ext">+5m</button>
          <button type="button" class="flat-btn" id="brk-pause">${e.paused?`Resume`:`Pause`}</button>
          <button type="button" class="text-action" style="color:rgba(238,237,232,0.68)" id="brk-skip">Skip (S)</button>
        </div>
      </div>
    </div>
  `}function xt(e){let t=[];if(e.errorMessage&&t.push(`<div class="toast-item is-error" role="alert"><strong>Audio error</strong><span class="muted">${q(e.errorMessage)}</span></div>`),e.meetingNudge){let n=e.meetingNudge;t.push(`
      <div class="toast-item">
        <strong>${q(n.summary)} in ${n.minutes_until}m</strong>
        <div style="display:flex;gap:8px">
          <button type="button" class="flat-btn is-solid" id="t-meet-end">Wrap up</button>
          <button type="button" class="text-action" id="t-meet-dis">Dismiss</button>
        </div>
      </div>
    `)}if(e.breakOffer){let n=e.breakOffer;t.push(`
      <div class="toast-item">
        <strong>${q(n.headline)}</strong>
        <span class="muted">${q(n.detail)}</span>
        <div style="display:flex;gap:8px">
          <button type="button" class="flat-btn is-solid" id="t-brk-go">${n.break_minutes}m break</button>
          ${n.can_rest_audio?`<button type="button" class="flat-btn" id="t-brk-ear">3m ear rest</button>`:``}
          <button type="button" class="text-action" id="t-brk-dis">Later</button>
        </div>
      </div>
    `)}return e.statusMessage&&t.push(`<div class="toast-item"><span>${q(e.statusMessage)}</span></div>`),t.join(``)}function St(e){let t=e.stage===`break`||e.earRestActive?`rest`:e.stage===`work`?e.paused?`paused`:`live`:`idle`;Qe.dataset.state=t;let n=e.stage===`break`?`break_air`:e.worldId||`warm_synth`;document.documentElement.dataset.world!==n&&(document.documentElement.dataset.world=n),K.dataset.world=n,K.dataset.goal=e.prefs.mental_goal,K.dataset.state=t,at(e);let r=t===`live`?Math.min(1,e.telemetry.rms*7.5):0;We=We*.72+r*.28,K.style.setProperty(`--audio-energy`,We.toFixed(3)),$e.hidden=!(e.prefs.speech_shield||e.prefs.underlay_style!==`off`);let i=e.parking.filter(e=>!e.done).length;if(et.hidden=i===0,et.textContent=String(i),document.querySelectorAll(`[data-drawer]`).forEach(e=>{e.setAttribute(`aria-expanded`,String(e.dataset.drawer===P))}),!V){let t=document.getElementById(`deck-clock-text`);t&&(t.textContent=J(Z(e)));let n=document.getElementById(`deck-telemetry`);n&&(n.textContent=lt(e))}if(e.loadingWorldId){let t=document.querySelector(`[data-cell-pct="${e.loadingWorldId}"]`);t&&(t.textContent=`${e.loadingPct}%`)}if(!H){let t=document.getElementById(`break-clock-text`);t&&e.stage===`break`&&(t.textContent=J(e.breakRemainingSeconds))}let a=document.getElementById(`deck-osc-val`);a&&(a.textContent=ut(e));let o=document.getElementById(`deck-osc-fill`);o&&(o.style.width=`${dt(e)}%`,o.classList.toggle(`is-auto`,e.prefs.personal_tuning));let s=document.getElementById(`mix-ear-label`);s&&(s.textContent=`${e.earLoadMinutes} / 50 min`);let c=document.getElementById(`mix-ear-bar`);c&&(c.style.width=`${Math.min(100,Math.round(e.earLoadMinutes/50*100))}%`)}function Q(e){e.stage!==`break`&&H&&(H=!1),St(e);let t=JSON.stringify([e.stage,e.paused,e.worldId,e.plannedSeconds,V,F,e.earRestActive,e.loadingWorldId,e.prefs.mode,e.prefs.mental_goal,e.prefs.focus_intensity,e.prefs.personal_tuning,e.showAutoLearnBanner,e.insights.proof.scored_blocks,!!e.blindedArm?.blinded,e.prefs.preflight_check,e.resumeNote,e.catalog.length,e.calendar.next_event?.id??null,e.calendar.suggested_fit_minutes]);t!==U&&(U=t,W.innerHTML=ft(e),kt(e));let n=JSON.stringify([P,e.stage,e.prefs,e.tuningOverridden,!!e.blindedArm?.blinded,e.parking,e.today.todaySessions.length,e.insights.proof.scored_blocks,e.calendar.source_name,I,L]);n!==Ge&&(Ge=n,G.innerHTML=vt(e),At(e));let r=String(e.pendingCheckin?.epoch??`none`);r!==Ke&&(Ke=r,Ye.innerHTML=yt(e),jt());let i=`${e.stage}:${e.breakPhase}:${e.paused}:${e.resumeNote}:${H}`;i!==qe&&(qe=i,Ze.innerHTML=bt(e),Mt());let a=JSON.stringify([e.errorMessage,e.meetingNudge?.id,e.breakOffer?.id,e.statusMessage]);a!==Je&&(Je=a,Xe.innerHTML=xt(e),Nt())}function Ct(){let e=N.snapshot(),t=Z(e);He=t>0?J(t):`25:00`,V=!0,Q(e);let n=document.getElementById(`deck-clock-input`);n&&(n.focus(),n.select())}function wt(e){V=!1;let t=st(e);t&&(t.kind===`flow`?N.setCustomDurationSeconds(null):N.setCustomDurationSeconds(t.seconds)),Q(N.snapshot())}function Tt(){V&&(V=!1,Q(N.snapshot()))}function Et(){let e=N.snapshot();if(e.stage!==`break`)return;Ue=J(e.breakRemainingSeconds),H=!0,Q(e);let t=document.getElementById(`break-clock-input`);t&&(t.focus(),t.select())}function Dt(e){H=!1;let t=st(e);t&&t.kind===`seconds`&&N.setBreakRemainingSeconds(t.seconds),Q(N.snapshot())}function Ot(){H&&(H=!1,Q(N.snapshot()))}function kt(e){document.getElementById(`deck-clock`)?.addEventListener(`click`,()=>Ct()),document.getElementById(`dur-custom-btn`)?.addEventListener(`click`,()=>Ct());let t=document.getElementById(`deck-clock-input`);if(t){let n=!1;t.addEventListener(`keydown`,r=>{if(r.key===`Enter`)r.preventDefault(),n=!0,wt(t.value);else if(r.key===`Escape`)r.preventDefault(),r.stopPropagation(),n=!0,Tt();else if(r.key===`ArrowUp`||r.key===`ArrowDown`){r.preventDefault();let n=(r.shiftKey?5:1)*60*(r.key===`ArrowUp`?1:-1);t.value=ct(t.value,n,Z(e)||1500,!0),t.select()}}),t.addEventListener(`blur`,()=>{!n&&V&&(n=!0,wt(t.value))})}document.getElementById(`deck-play-btn`)?.addEventListener(`click`,()=>{e.stage===`ready`?N.startSession({worldId:e.worldId,seconds:e.prefs.mode===`classic`?e.plannedSeconds:null,intention:R}):N.togglePause()}),document.getElementById(`deck-break-btn`)?.addEventListener(`click`,()=>N.takeBreakNow()),document.getElementById(`deck-ear-btn`)?.addEventListener(`click`,()=>N.startEarRest()),document.getElementById(`deck-stop-btn`)?.addEventListener(`click`,()=>N.endSessionNow());let n=document.getElementById(`deck-intention`);n?.addEventListener(`input`,()=>{R=n.value,N.setDraftInputs(R,``)}),W.querySelectorAll(`[data-dur]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.dur;N.setDurationPreset(t===`flow`?null:Number(t))})}),document.getElementById(`fit-cal-btn`)?.addEventListener(`click`,()=>{let t=e.calendar.suggested_fit_minutes;t&&N.setDurationPreset(t)}),document.getElementById(`use-resume-btn`)?.addEventListener(`click`,()=>{R=e.resumeNote,N.setDraftInputs(R,``),U=``,Q(N.snapshot())}),document.getElementById(`clear-resume-btn`)?.addEventListener(`click`,()=>N.clearResumeNote()),W.querySelectorAll(`[data-filter]`).forEach(e=>{e.addEventListener(`click`,()=>{F=e.dataset.filter||`all`,Q(N.snapshot())})}),W.querySelectorAll(`[data-world]`).forEach(e=>{e.addEventListener(`click`,()=>{N.playOrSwitchWorld(e.dataset.world)})}),W.querySelectorAll(`[data-goal]`).forEach(e=>{e.addEventListener(`click`,()=>N.updatePreferences({mental_goal:e.dataset.goal}))}),document.getElementById(`banner-auto-on`)?.addEventListener(`click`,()=>N.setAutoLearn(!0)),document.getElementById(`banner-auto-dismiss`)?.addEventListener(`click`,()=>N.dismissAutoLearnBanner()),W.querySelectorAll(`[data-deck-pulse]`).forEach(e=>{e.addEventListener(`click`,()=>N.selectManualOscillation(e.dataset.deckPulse))}),document.getElementById(`deck-auto-btn`)?.addEventListener(`click`,()=>{N.setAutoLearn(!N.snapshot().prefs.personal_tuning)});let r=document.getElementById(`deck-volume`);r?.addEventListener(`input`,()=>{let e=Number(r.value);r.style.setProperty(`--p`,`${Math.round(e*100)}%`);let t=document.getElementById(`deck-vol-val`);t&&(t.textContent=`${Math.round(e*100)}%`),N.audio.setVolume(e)}),r?.addEventListener(`change`,()=>N.updatePreferences({volume:Number(r.value)})),W.querySelectorAll(`[data-pf]`).forEach(e=>{e.addEventListener(`change`,()=>{z[Number(e.dataset.pf)]=e.checked})})}function At(e){document.getElementById(`close-sheet-btn`)?.addEventListener(`click`,()=>$(null)),document.getElementById(`sheet-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&$(null)}),document.getElementById(`override-ab-btn`)?.addEventListener(`click`,()=>N.overridePersonalTuning()),G.querySelectorAll(`[data-pulse]`).forEach(e=>e.addEventListener(`click`,()=>N.selectManualOscillation(e.dataset.pulse))),G.querySelectorAll(`[data-warmup]`).forEach(e=>e.addEventListener(`click`,()=>N.updatePreferences({on_ramp_minutes:Number(e.dataset.warmup)}))),G.querySelectorAll(`[data-underlay]`).forEach(e=>e.addEventListener(`click`,()=>N.updatePreferences({underlay_style:e.dataset.underlay})));let t=document.getElementById(`mix-underlay-lvl`);t?.addEventListener(`input`,()=>{let n=Number(t.value);t.style.setProperty(`--p`,`${Math.round((n-.05)/.8*100)}%`);let r=document.getElementById(`mix-underlay-val`);r&&(r.textContent=`${Math.round(n*100)}%`),N.audio.setUnderlay(e.prefs.underlay_style,n)}),t?.addEventListener(`change`,()=>N.updatePreferences({underlay_level:Number(t.value)}));let n=document.getElementById(`mix-tone`);n?.addEventListener(`input`,()=>{let e=Number(n.value),t=document.getElementById(`mix-tone-val`);t&&(t.textContent=e<-.15?`Warm`:e>.15?`Crisp`:`Neutral`),N.audio.setToneTilt(e)}),n?.addEventListener(`change`,()=>N.updatePreferences({tone_warmth:Number(n.value)}));let r=document.getElementById(`mix-shield`);r?.addEventListener(`change`,()=>N.updatePreferences({speech_shield:r.checked})),G.querySelectorAll(`[data-fb]`).forEach(e=>e.addEventListener(`click`,()=>N.reportFeedback(e.dataset.fb))),document.getElementById(`reset-learner-btn`)?.addEventListener(`click`,()=>N.resetLearner());let i=document.getElementById(`exp-int-cb`);i?.addEventListener(`change`,()=>{L=i.checked}),document.getElementById(`exp-json-btn`)?.addEventListener(`click`,()=>N.store.downloadJsonExport(L,N.snapshot().catalog)),document.getElementById(`exp-csv-btn`)?.addEventListener(`click`,()=>N.store.downloadSessionsCsv()),document.getElementById(`parking-form`)?.addEventListener(`submit`,e=>{e.preventDefault();let t=document.getElementById(`parking-input`);t?.value.trim()&&(N.addParkingItem(t.value),t.value=``)}),G.querySelectorAll(`[data-toggle-park]`).forEach(e=>e.addEventListener(`change`,()=>N.toggleParkingItem(Number(e.dataset.togglePark)))),G.querySelectorAll(`[data-del-park]`).forEach(e=>e.addEventListener(`click`,()=>N.deleteParkingItem(Number(e.dataset.delPark)))),G.querySelectorAll(`[data-pbool]`).forEach(e=>e.addEventListener(`change`,()=>{e.dataset.pbool===`personal_tuning`?N.setAutoLearn(e.checked):N.updatePreferences({[e.dataset.pbool]:e.checked})}));let a=document.getElementById(`asrs-details`);a?.addEventListener(`toggle`,()=>{I=a.open}),G.querySelectorAll(`[data-asrs-q]`).forEach(t=>t.addEventListener(`click`,()=>{let n=Number(t.dataset.asrsQ),r=Number(t.dataset.asrsV);B||=e.prefs.asrs_answers?[...e.prefs.asrs_answers]:[0,0,0,0,0,0],B[n]=r,G.querySelectorAll(`[data-asrs-q="${n}"]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(Number(e.dataset.asrsV)===r))})})),document.getElementById(`save-asrs-btn`)?.addEventListener(`click`,()=>{N.saveAsrsAnswers(B??e.prefs.asrs_answers??[0,0,0,0,0,0]),B=null}),document.getElementById(`clear-asrs-btn`)?.addEventListener(`click`,()=>{B=null,N.saveAsrsAnswers(null)});let o=document.getElementById(`ics-input`);o?.addEventListener(`change`,async()=>{let e=o.files?.[0];e&&N.importIcsFile(await e.text(),e.name)}),document.getElementById(`clear-ics-btn`)?.addEventListener(`click`,()=>N.clearCalendar()),G.querySelectorAll(`[data-theme-set]`).forEach(e=>e.addEventListener(`click`,()=>N.updatePreferences({theme:e.dataset.themeSet}))),G.querySelectorAll(`[data-bg-palette]`).forEach(e=>e.addEventListener(`click`,()=>N.updatePreferences({bg_palette:e.dataset.bgPalette})));let s=document.getElementById(`bg-custom-input`);s?.addEventListener(`input`,()=>{let e=s.value,t=document.getElementById(`bg-custom-swatch`);t&&(t.style.background=e),at(N.snapshot(),e)}),s?.addEventListener(`change`,()=>{N.updatePreferences({bg_palette:`custom`,bg_custom_color:s.value})}),document.getElementById(`notif-btn`)?.addEventListener(`click`,()=>void N.requestNotifications())}function jt(){let e=document.getElementById(`checkin-next`);Ye.querySelectorAll(`[data-rate]`).forEach(t=>t.addEventListener(`click`,()=>N.submitCheckin(t.dataset.rate,e?.value??``))),document.getElementById(`skip-checkin-btn`)?.addEventListener(`click`,()=>N.submitCheckin(null,e?.value??``))}function Mt(){document.getElementById(`break-clock`)?.addEventListener(`click`,()=>Et());let e=document.getElementById(`break-clock-input`);if(e){let t=!1;e.addEventListener(`keydown`,n=>{if(n.key===`Enter`)n.preventDefault(),t=!0,Dt(e.value);else if(n.key===`Escape`)n.preventDefault(),n.stopPropagation(),t=!0,Ot();else if(n.key===`ArrowUp`||n.key===`ArrowDown`){n.preventDefault();let t=(n.shiftKey?5:1)*60*(n.key===`ArrowUp`?1:-1);e.value=ct(e.value,t,N.snapshot().breakRemainingSeconds||300,!1),e.select()}}),e.addEventListener(`blur`,()=>{!t&&H&&(t=!0,Dt(e.value))})}document.getElementById(`brk-ext`)?.addEventListener(`click`,()=>N.extendBreak(5)),document.getElementById(`brk-pause`)?.addEventListener(`click`,()=>N.togglePause()),document.getElementById(`brk-skip`)?.addEventListener(`click`,()=>N.skipBreak())}function Nt(){document.getElementById(`t-brk-go`)?.addEventListener(`click`,()=>N.takeBreakNow()),document.getElementById(`t-brk-ear`)?.addEventListener(`click`,()=>N.startEarRest()),document.getElementById(`t-brk-dis`)?.addEventListener(`click`,()=>N.dismissBreakOffer()),document.getElementById(`t-meet-end`)?.addEventListener(`click`,()=>{N.dismissMeetingNudge(),N.endSessionNow()}),document.getElementById(`t-meet-dis`)?.addEventListener(`click`,()=>N.dismissMeetingNudge())}function $(e){P=P===e?null:e,Q(N.snapshot()),P===`parking`&&setTimeout(()=>document.getElementById(`parking-input`)?.focus(),20)}document.querySelectorAll(`[data-drawer]`).forEach(e=>{e.addEventListener(`click`,()=>$(e.dataset.drawer))}),document.getElementById(`theme-btn`)?.addEventListener(`click`,()=>{let e=N.snapshot().prefs.theme,t=e===`dark`||e===`system`&&window.matchMedia(`(prefers-color-scheme: dark)`).matches;N.updatePreferences({theme:t?`light`:`dark`})}),document.addEventListener(`keydown`,e=>{let t=e.target?.tagName,n=t===`INPUT`||t===`TEXTAREA`;if(e.key===`Escape`){if(V){Tt();return}if(H){Ot();return}if(P){$(null);return}if(N.snapshot().pendingCheckin){N.submitCheckin(null,``);return}return}if(n||e.metaKey||e.ctrlKey||e.altKey)return;let r=N.snapshot(),i=e.key.toLowerCase();e.code===`Space`?(e.preventDefault(),r.stage===`ready`?N.startSession({worldId:r.worldId,seconds:r.prefs.mode===`classic`?r.plannedSeconds:null,intention:R}):N.togglePause()):i===`j`?(e.preventDefault(),$(`parking`)):i===`m`?(e.preventDefault(),$(`mix`)):i===`r`&&r.stage===`work`&&!r.earRestActive?(e.preventDefault(),N.startEarRest()):i===`s`&&r.stage===`break`&&(e.preventDefault(),N.skipBreak())}),N.subscribe(Q),N.init();