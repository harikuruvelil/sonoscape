(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=48e3,t={deep_focus:0,study:1,creative:2,wind_down:3},n={off:0,weak:1,medium:2,strong:3},r={off:0,rain:1,brown:2,vinyl:3},i={build:0,slow:1,deliberate_pulse:2,deliberate_calm:3,hold:4,thin:5},a=`9`,o=`10`;function s(e,t=a){let n=new URL(e,document.baseURI);return n.searchParams.set(`v`,t),n.toString()}function c(){let e=new Uint32Array(2);return crypto.getRandomValues(e),[e[0]||1,e[1]||1343292874]}function l(e,t,n){let r=!!(e&1),i=e>>>1&7,a=e>>>8&65535,o=e>>>24&255|(t&255)<<8,s=t>>>8&65535,c=i===1?`release`:i===2?`deep_rest`:i===3?`reentry`:null;return{onRampActive:r,onRampRemainingSecs:a,currentHz:o/10,targetHz:s/10,breakPhase:c,rms:n}}async function u(t,n){let r=await t.decodeAudioData(n);if(r.sampleRate===e){let e=new Float32Array(r.getChannelData(0));return[e,r.numberOfChannels>1?new Float32Array(r.getChannelData(1)):new Float32Array(e)]}let i=Math.max(1,Math.round(r.length*e/r.sampleRate)),a=new OfflineAudioContext(2,i,e),o=a.createBufferSource();o.buffer=r,o.connect(a.destination),o.start(0);let s=await a.startRendering();return[new Float32Array(s.getChannelData(0)),new Float32Array(s.getChannelData(1))]}var d=class{ctx=null;node=null;analyser=null;freqBuf=null;subFloor=.05;subMean=.18;smoothBass=0;smoothKick=0;smoothMid=0;smoothLevel=0;initPromise=null;wasmBytesCache=null;wasmPrefetch=null;loadedWorlds=new Set;loadingWorlds=new Map;manifestCache=new Map;engineInitialized=!1;activeWorkKey=null;prevWorkKey=null;reqCounter=1;pending=new Map;telemetryListener=null;loadProgressListener=null;wakeLock=null;wantRunning=!1;outputStoppedListener=null;onTelemetry(e){this.telemetryListener=e}onLoadProgress(e){this.loadProgressListener=e}onOutputStopped(e){this.outputStoppedListener=e}resumeOutput(){let e=this.ctx;if(!e)return;let t=e.state;t!==`running`&&t!==`closed`&&e.resume().catch(()=>{})}handleContextStateChange(){let e=this.ctx?.state;this.wantRunning&&e!==`running`&&e!==`closed`&&this.outputStoppedListener?.()}async fetchCatalog(){let e=await fetch(s(`worlds/catalog.json`));if(!e.ok)throw Error(`Failed to load soundscape catalog (${e.status})`);return await e.json()}prefetchEngine(){this.wasmBytesCache||this.wasmPrefetch||(this.wasmPrefetch=fetch(s(`sonoscape_engine.wasm`)).then(e=>{if(!e.ok)throw Error(`WASM prefetch ${e.status}`);return e.arrayBuffer()}).then(e=>(this.wasmBytesCache=e,e)).catch(()=>(this.wasmPrefetch=null,new ArrayBuffer(0))))}sendRequest(e,t=[]){if(!this.node)return Promise.reject(Error(`AudioWorklet not ready`));let n=this.reqCounter++;return new Promise((r,i)=>{this.pending.set(n,{resolve:e=>r(e),reject:i}),this.node.port.postMessage({...e,reqId:n},t)})}post(e){this.node?.port.postMessage(e)}async ensureContext(){if(this.initPromise)await this.initPromise,this.ctx?.state===`suspended`&&await this.ctx.resume();else{this.initPromise=(async()=>{let t=new(window.AudioContext||window.webkitAudioContext)({sampleRate:e,latencyHint:`playback`});if(this.ctx=t,t.addEventListener(`statechange`,()=>this.handleContextStateChange()),!this.wasmBytesCache){if(this.wasmPrefetch){let e=await this.wasmPrefetch;e.byteLength>0&&(this.wasmBytesCache=e)}if(!this.wasmBytesCache){let e=await fetch(s(`sonoscape_engine.wasm`));if(!e.ok)throw Error(`Failed to fetch WASM audio engine (${e.status})`);this.wasmBytesCache=await e.arrayBuffer()}}await t.audioWorklet.addModule(s(`sonoscape-worklet.js`,o));let n=new AudioWorkletNode(t,`sonoscape-engine`,{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]}),r=t.createAnalyser();r.fftSize=1024,r.smoothingTimeConstant=.22,r.minDecibels=-88,r.maxDecibels=-16,n.connect(t.destination),n.connect(r),this.analyser=r,this.freqBuf=new Uint8Array(new ArrayBuffer(r.frequencyBinCount)),n.port.onmessage=e=>{let t=e.data;if(t){if(t.type===`telemetry`)this.telemetryListener?.(l(t.lo,t.hi,t.rms));else if(t.reqId!==void 0){let e=this.pending.get(t.reqId);e&&(this.pending.delete(t.reqId),t.type===`error`?e.reject(Error(String(t.error||`WASM error`))):e.resolve(t))}}},this.node=n;let i=this.wasmBytesCache.slice(0);await this.sendRequest({type:`init_wasm`,wasmBytes:i},[i]),t.state===`suspended`&&await t.resume()})();try{await this.initPromise}catch(e){throw this.initPromise=null,e}}}async ensureWorldLoaded(e){if(await this.ensureContext(),this.loadedWorlds.has(e))return;let t=this.loadingWorlds.get(e);if(t){await t;return}let n=(async()=>{this.loadProgressListener?.(e,5);let t=this.manifestCache.get(e);if(!t){let n=await fetch(s(`worlds/${e}/world.json`));if(!n.ok)throw Error(`Failed to fetch world manifest for ${e}`);t=await n.json(),this.manifestCache.set(e,t)}let n=[];t.stems.forEach((e,t)=>{e.procedural||(e.url&&n.push({stemIndex:t,variantIndex:0,url:e.url}),(e.variants??[]).forEach((e,r)=>{n.push({stemIndex:t,variantIndex:r+1,url:e})}))});let r=0,i=Math.max(1,n.length),a=[],o=[];await Promise.all(n.map(async t=>{let n=await fetch(s(t.url));if(!n.ok)throw Error(`Failed to fetch stem ${t.url} (${n.status})`);let c=await n.arrayBuffer(),[l,d]=await u(this.ctx,c);a.push({stemIndex:t.stemIndex,variantIndex:t.variantIndex,left:l,right:d}),o.push(l.buffer,d.buffer),r+=1,this.loadProgressListener?.(e,Math.round(10+r/i*85))}));let c=new TextEncoder().encode(JSON.stringify(t));o.push(c.buffer),await this.sendRequest({type:`load_world`,worldKey:e,metaBytes:c,stems:a},o),this.loadedWorlds.add(e),this.loadProgressListener?.(null,100)})();this.loadingWorlds.set(e,n);try{await n}finally{this.loadingWorlds.delete(e),this.loadProgressListener?.(null,100)}}evictUnusedWorlds(e,t){for(let n of Array.from(this.loadedWorlds))n!==`break_air`&&n!==e&&n!==t&&(this.post({type:`unload_world`,worldKey:n}),this.loadedWorlds.delete(n))}async prepareWorld(e){await Promise.all([this.ensureWorldLoaded(e),this.ensureWorldLoaded(`break_air`)]);let[t,n]=c();this.engineInitialized?this.activeWorkKey!==e&&(await this.sendRequest({type:`swap_work`,workKey:e,seedLo:t,seedHi:n}),this.prevWorkKey=this.activeWorkKey,this.activeWorkKey=e,this.evictUnusedWorlds(this.activeWorkKey,this.prevWorkKey)):(await this.sendRequest({type:`init_engine`,workKey:e,breakKey:`break_air`,seedLo:t,seedHi:n}),this.engineInitialized=!0,this.prevWorkKey=this.activeWorkKey,this.activeWorkKey=e)}async swapWork(e){if(await this.ensureWorldLoaded(e),!this.engineInitialized){await this.prepareWorld(e);return}let[t,n]=c();await this.sendRequest({type:`swap_work`,workKey:e,seedLo:t,seedHi:n}),this.prevWorkKey=this.activeWorkKey,this.activeWorkKey=e,this.evictUnusedWorlds(this.activeWorkKey,this.prevWorkKey)}startWork(e){this.post({type:`start_work`,lengthSeconds:e}),this.requestWakeLock()}startAdaptiveWork(){this.post({type:`start_adaptive_work`}),this.requestWakeLock()}startBreak(e,t,n){this.post({type:`start_break`,adaptive:e,silent:t,durationSeconds:n})}setBreakSilent(e){this.post({type:`set_break_silent`,silent:e})}stop(){this.wantRunning=!1,this.post({type:`stop`}),this.releaseWakeLock()}setTransport(e){let t=e===`paused`?1:e===`idle`?2:e===`yielded`?3:0;this.wantRunning=e===`running`,e===`running`&&this.resumeOutput(),this.post({type:`set_transport`,code:t}),e===`running`?this.requestWakeLock():this.releaseWakeLock()}setVolume(e){this.post({type:`set_volume`,volume:Math.max(0,Math.min(1,e))})}setMentalGoal(e){this.post({type:`set_mental_goal`,code:t[e]})}setFocusIntensity(e){this.post({type:`set_focus_intensity`,code:n[e]})}setOnRampMinutes(e){this.post({type:`set_on_ramp_minutes`,minutes:Math.max(0,Math.min(15,Math.round(e)))})}setToneTilt(e){this.post({type:`set_tone_tilt`,tilt:Math.max(-1,Math.min(1,e))})}setUnderlay(e,t){this.post({type:`set_underlay`,styleCode:r[e],level:Math.max(0,Math.min(1,t))})}setSpeechShield(e){this.post({type:`set_speech_shield`,level:Math.max(0,Math.min(1,e))})}setCircadianEvening(e){this.post({type:`set_circadian_evening`,factor:Math.max(0,Math.min(1,e))})}setFocusAnchor(e){this.post({type:`set_focus_anchor`,enabled:e})}setAnchorDistracted(e){this.post({type:`set_anchor_distracted`,distracted:e})}setFlowProtection(e){this.post({type:`set_flow_protection`,enabled:e})}setPulseHzOverride(e){this.post({type:`set_pulse_hz_override`,hz:e??0})}triggerStartRitual(e){this.post({type:`trigger_start_ritual`,withExhale:e})}cueReturn(){this.post({type:`cue_return`})}startEarRest(e){let t=e===null?-1:+!!e;this.post({type:`start_ear_rest`,bedMode:t})}setAdaptiveSound(e,t,n,r=0){this.post({type:`set_adaptive_sound`,energy:e,extraStems:t,changeCode:i[n],levelDb:r})}triggerMrt(e,t=180){let n=e===`pivot`?1:e===`pulse_boost`?2:3;this.post({type:`trigger_mrt`,kind:n,seconds:t})}sampleRate(){return this.ctx?.sampleRate??e}sampleAudioBands(e,t){if(!t||!this.analyser||!this.freqBuf||this.ctx?.state!==`running`){this.smoothBass*=.9,this.smoothKick*=.84,this.smoothMid*=.9,this.smoothLevel*=.9,this.smoothBass<.002&&(this.smoothBass=0),this.smoothKick<.002&&(this.smoothKick=0),this.smoothMid<.002&&(this.smoothMid=0),this.smoothLevel<.002&&(this.smoothLevel=0),e.bass=this.smoothBass,e.kick=this.smoothKick,e.mid=this.smoothMid,e.level=this.smoothLevel;return}this.analyser.getByteFrequencyData(this.freqBuf);let n=this.freqBuf,r=(n[1]*.42+n[2]*.36+n[3]*.16+n[4]*.06)/255,i=0;for(let e=6;e<=30;e+=1)i+=n[e];let a=i/6375;if(r<.012&&a<.012)this.smoothBass*=.88,this.smoothKick*=.82,this.smoothMid*=.88,this.smoothLevel*=.88;else{let e=this.subMean;this.subMean=this.subMean*.985+r*.015,this.subFloor=Math.min(r,this.subFloor*.996+r*.004);let t=Math.max(.14,this.subMean*1.35),n=Math.min(1,Math.max(0,(r-this.subFloor*.45)/t)),i=n>this.smoothBass?.3:.09;this.smoothBass+=(n-this.smoothBass)*i;let o=Math.max(0,r-e*.96),s=Math.min(1,(o/Math.max(.035,e*.32))**1.05),c=s>this.smoothKick?.55:.12;this.smoothKick+=(s-this.smoothKick)*c;let l=Math.min(1,a/Math.max(.14,t*.9));this.smoothMid+=(l-this.smoothMid)*.14;let u=Math.min(1,n*.65+l*.35);this.smoothLevel+=(u-this.smoothLevel)*.14}e.bass=this.smoothBass,e.kick=this.smoothKick,e.mid=this.smoothMid,e.level=this.smoothLevel}async requestWakeLock(){if(`wakeLock`in navigator&&!this.wakeLock)try{this.wakeLock=await navigator.wakeLock.request(`screen`),this.wakeLock.addEventListener(`release`,()=>{this.wakeLock=null})}catch{}}async releaseWakeLock(){if(this.wakeLock){try{await this.wakeLock.release()}catch{}this.wakeLock=null}}},f={SU:0,MO:1,TU:2,WE:3,TH:4,FR:5,SA:6};function p(e){let t=e.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`),n=[];for(let e of t)(e.startsWith(` `)||e.startsWith(`	`))&&n.length>0?n[n.length-1]+=e.slice(1):n.push(e);return n}function m(e){return e.replace(/\\n/gi,` `).replace(/\\,/g,`,`).replace(/\\;/g,`;`).replace(/\\\\/g,`\\`).trim()}function h(e){let t=e.trim(),n=/^(\d{4})(\d{2})(\d{2})$/.exec(t);if(n){let[,e,t,r]=n;return{ms:new Date(Number(e),Number(t)-1,Number(r),0,0,0,0).getTime(),allDay:!0}}let r=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(t);if(!r)return null;let[,i,a,o,s,c,l,u]=r;return{ms:u===`Z`?Date.UTC(Number(i),Number(a)-1,Number(o),Number(s),Number(c),Number(l)):new Date(Number(i),Number(a)-1,Number(o),Number(s),Number(c),Number(l)).getTime(),allDay:!1}}function g(e){let t=/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(e.trim());if(!t)return 18e5;let n=Number(t[1]||0),r=Number(t[2]||0),i=Number(t[3]||0),a=Number(t[4]||0),o=Number(t[5]||0);return(((n*7+r)*24+i)*60+a)*6e4+o*1e3}function _(e){let t=p(e),n=[],r=!1,i=``,a=`Calendar event`,o=null,s=null,c=null,l=!1,u=!1,d,f=new Set;for(let e of t){if(e===`BEGIN:VEVENT`){r=!0,i=``,a=`Calendar event`,o=null,s=null,c=null,l=!1,u=!1,d=void 0,f=new Set;continue}if(e===`END:VEVENT`){if(r&&o&&!l&&!u){let e=s?s.ms:o.ms+(c??(o.allDay?864e5:18e5));e>o.ms&&n.push({uid:i||`${o.ms}-${a}`,summary:a,startMs:o.ms,endMs:e,allDay:o.allDay,cancelled:l,transparent:u,rrule:d,exdates:f})}r=!1;continue}if(!r)continue;let t=e.indexOf(`:`);if(t<0)continue;let p=e.slice(0,t),_=e.slice(t+1),v=p.split(`;`)[0].toUpperCase();if(v===`UID`)i=_.trim();else if(v===`SUMMARY`)a=m(_)||`Calendar event`;else if(v===`DTSTART`)o=h(_);else if(v===`DTEND`)s=h(_);else if(v===`DURATION`)c=g(_);else if(v===`STATUS`&&_.trim().toUpperCase()===`CANCELLED`)l=!0;else if(v===`TRANSP`&&_.trim().toUpperCase()===`TRANSPARENT`)u=!0;else if(v===`RRULE`)d=_.trim();else if(v===`EXDATE`)for(let e of _.split(`,`)){let t=h(e);t&&f.add(t.ms)}}return n}function v(e,t,n){if(e.allDay)return[];let r=e.endMs-e.startMs,i=t.getTime(),a=n.getTime();if(!e.rrule)return e.endMs>i&&e.startMs<a?[{startMs:e.startMs,endMs:e.endMs}]:[];let o=new Map;for(let t of e.rrule.split(`;`)){let[e,n]=t.split(`=`);e&&n&&o.set(e.toUpperCase(),n.toUpperCase())}let s=o.get(`FREQ`),c=Math.max(1,Number(o.get(`INTERVAL`)||`1`)),l=o.get(`UNTIL`),u=l?h(l)?.ms??1/0:1/0,d=o.has(`COUNT`)?Number(o.get(`COUNT`)):1/0;if(e.startMs>a||u<i)return[];let p=new Date(e.startMs),m=new Date(t.getFullYear(),t.getMonth(),t.getDate(),p.getHours(),p.getMinutes(),p.getSeconds()).getTime();if(m<e.startMs||m>u||e.exdates.has(m))return[];let g=Math.round((t.getTime()-new Date(p.getFullYear(),p.getMonth(),p.getDate()).getTime())/864e5);if(g<0)return[];let _=!1,v=0;if(s===`DAILY`)_=g%c===0,v=Math.floor(g/c)+1;else if(s===`WEEKLY`){let e=o.get(`BYDAY`),n=e?e.split(`,`).map(e=>f[e.slice(-2)]).filter(e=>e!==void 0):[p.getDay()],r=Math.floor(g/7);_=r%c===0&&n.includes(t.getDay()),v=r*Math.max(1,n.length)+1}else if(s===`MONTHLY`){let e=(t.getFullYear()-p.getFullYear())*12+(t.getMonth()-p.getMonth());_=e>=0&&e%c===0&&t.getDate()===p.getDate(),v=Math.floor(e/c)+1}return!_||v>d?[]:[{startMs:m,endMs:m+r}]}function y(e){return new Date(e).toLocaleTimeString([],{hour:`numeric`,minute:`2-digit`})}function b(e,t,n=Date.now()){if(!e||!e.trim())return{enabled:!1,source_name:null,next_event:null,in_event_now:null,suggested_fit_minutes:null,today_events:[],open_windows:[]};let r=new Date(n),i=new Date(r.getFullYear(),r.getMonth(),r.getDate(),0,0,0,0),a=new Date(r.getFullYear(),r.getMonth(),r.getDate(),23,59,59,999),o=_(e),s=[];for(let e of o)for(let t of v(e,i,a))s.push({id:`${e.uid}-${t.startMs}`,summary:e.summary,start_label:y(t.startMs),end_label:y(t.endMs),minutes_until:Math.max(0,Math.round((t.startMs-n)/6e4)),duration_minutes:Math.max(1,Math.round((t.endMs-t.startMs)/6e4)),start_epoch:t.startMs,end_epoch:t.endMs});s.sort((e,t)=>e.start_epoch-t.start_epoch);let c=s.find(e=>e.start_epoch<=n&&e.end_epoch>n)??null,l=s.find(e=>e.start_epoch>n)??null,u=null;if(!c&&l){let e=Math.floor((l.start_epoch-n)/6e4)-8;e>=15&&(u=Math.min(90,Math.floor(e/5)*5))}let d=[],f=Math.max(n,i.getTime()),p=new Date(r.getFullYear(),r.getMonth(),r.getDate(),20,0,0,0).getTime();for(let e of s)if(!(e.end_epoch<=f)){if(e.start_epoch>f){let t=Math.floor((e.start_epoch-f)/6e4);t>=25&&d.push({label:`${y(f)} – ${y(e.start_epoch)}`,minutes:t})}f=Math.max(f,e.end_epoch)}if(p>f){let e=Math.floor((p-f)/6e4);e>=25&&d.push({label:`${y(f)} – ${y(p)}`,minutes:e})}return{enabled:!0,source_name:t||`calendar.ics`,next_event:l,in_event_now:c?.summary??null,suggested_fit_minutes:u,today_events:s,open_windows:d.slice(0,4)}}var ee={monoMs:()=>typeof performance<`u`?performance.now():Date.now(),wallMs:()=>Date.now()},te=5e3,ne=432e5,x=class{source;accumulatedMs=0;running=!1;startMonoMs=0;startWallMs=0;constructor(e=ee){this.source=e}isRunning(){return this.running}reset(e=0,t=!1){this.accumulatedMs=Math.max(0,e),this.running=t,t&&(this.startMonoMs=this.source.monoMs(),this.startWallMs=this.source.wallMs())}start(){this.running||(this.running=!0,this.startMonoMs=this.source.monoMs(),this.startWallMs=this.source.wallMs())}pause(){this.running&&=(this.accumulatedMs=this.elapsedExactMs(),!1)}reconcileSleep(){if(!this.running)return;let e=this.source.monoMs(),t=this.source.wallMs(),n=Math.max(0,e-this.startMonoMs),r=t-this.startWallMs,i=r-n;i>=te&&i<=ne&&(this.accumulatedMs+=r,this.startMonoMs=e,this.startWallMs=t)}elapsedExactMs(){if(!this.running)return this.accumulatedMs;let e=this.source.monoMs(),t=this.source.wallMs(),n=Math.max(0,e-this.startMonoMs),r=t-this.startWallMs,i=r-n;return i>=te&&i<=ne?(this.accumulatedMs+=r,this.startMonoMs=e,this.startWallMs=t,this.accumulatedMs):this.accumulatedMs+n}elapsedMs(){return Math.max(0,Math.floor(this.elapsedExactMs()))}};function re(e){return Math.max(0,Math.floor(Math.max(0,e)/1e3))}function S(e){return e<=0?0:Math.ceil(e/1e3)}function ie(e){return 1e3-Math.max(0,Math.floor(e))%1e3}function ae(e){let t=Math.max(0,Math.floor(e));if(t===0)return 0;let n=t%1e3;return n===0?1e3:n}var oe=[{id:0,pulse:`off`,pink_shield:!1,label:`No pulse`,intensity:`off`,hz_override:null},{id:1,pulse:`off`,pink_shield:!0,label:`No pulse + chatter shield`,intensity:`off`,hz_override:null},{id:2,pulse:`light_alpha_10`,pink_shield:!1,label:`Light pulse (10.5 Hz)`,intensity:`weak`,hz_override:10.5},{id:3,pulse:`light_alpha_10`,pink_shield:!0,label:`Light pulse + chatter shield`,intensity:`weak`,hz_override:10.5},{id:4,pulse:`medium_beta_15`,pink_shield:!1,label:`Medium pulse (15.5 Hz)`,intensity:`medium`,hz_override:15.5},{id:5,pulse:`medium_beta_15`,pink_shield:!0,label:`Medium pulse + chatter shield`,intensity:`medium`,hz_override:15.5}],se=[`How often do you have trouble wrapping up the final details of a project once the challenging parts are done?`,`How often do you have difficulty getting things in order when a task requires organization?`,`How often do you have problems remembering appointments or obligations?`,`When you have a task that requires a lot of thought, how often do you avoid or delay getting started?`,`How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?`,`How often do you feel overly active and compelled to do things, like you were driven by a motor?`],ce=[`Never`,`Rarely`,`Sometimes`,`Often`,`Very often`],le=[2,2,2,3,3,3];function ue(e){if(!e||e.length!==6)return null;let t=0;for(let n=0;n<6;n++)(e[n]??0)>=le[n]&&(t+=1);return t>=4}function de(e){return oe.map(t=>{let n=2,r=2;return e===!0&&t.pulse===`medium_beta_15`?(n=2.6,r=1.6):e===!1&&t.pulse===`light_alpha_10`&&(n=2.3,r=1.8),{prior_alpha:n,prior_beta:r,obs_alpha:0,obs_beta:0,pulls:0,score_sum:0,score_sq_sum:0,too_much_count:0}})}function fe(){let e=[];for(let t=0;t<5;t++){let t=Math.random()<.5;e.push(t,!t)}return e}function pe(e=null){let t=ue(e);return{phase:`calibrate_abba`,scored_blocks:0,abba_order:fe(),abba_index:0,arms:de(t),best_arm_id:null,recent_scores:[],baseline_mean:null,baseline_sd:null,asrs_high_prior:t}}function me(e,t){let n=ue(t),r=e.arms.map((e,t)=>{let r=de(n)[t];return{...e,prior_alpha:r.prior_alpha,prior_beta:r.prior_beta}});return{...e,asrs_high_prior:n,arms:r}}function he(e){switch(e){case`calibrate_abba`:return`Calibrating (Pulse on vs. off)`;case`calibrate_bandit`:return`Fine-tuning your mix`;case`consolidate`:return`Locked in for habit building`;case`retune`:return`Re-tuning after a dip`}}function C(e){return oe[e]??oe[0]}function ge(e){let t=Math.max(.5,e.prior_alpha+e.obs_alpha);return t/(t+Math.max(.5,e.prior_beta+e.obs_beta))}function _e(e){if(e<1)return _e(e+1)*Math.max(1e-9,Math.random())**(1/e);let t=e-1/3,n=1/Math.sqrt(9*t);for(let e=0;e<64;e++){let e=0,r=0;do{let t=Math.max(1e-9,Math.random()),i=Math.random();e=Math.sqrt(-2*Math.log(t))*Math.cos(2*Math.PI*i),r=1+n*e}while(r<=0);r=r*r*r;let i=Math.random();if(i<1-.0331*e*e*e*e||Math.log(Math.max(1e-9,i))<.5*e*e+t*(1-r+Math.log(r)))return t*r}return t}function ve(e,t){let n=_e(Math.max(.5,e)),r=_e(Math.max(.5,t));return n/Math.max(1e-9,n+r)}function w(e){let t=4,n=-1;return e.forEach((e,r)=>{let i=ge(e);i>n&&(n=i,t=r)}),t}function ye(e,t){if(e.phase===`calibrate_abba`)return{arm:C(e.abba_order[e.abba_index%e.abba_order.length]??!0?t?5:4:+!!t),blinded:!0,exploratory:!0,phase:e.phase};if(e.phase===`consolidate`){let t=e.best_arm_id??w(e.arms);if(!(Math.random()<.05))return{arm:C(t),blinded:!1,exploratory:!1,phase:e.phase}}let n=0,r=-1;return e.arms.forEach((e,t)=>{let i=ve(Math.max(.5,e.prior_alpha+e.obs_alpha),Math.max(.5,e.prior_beta+e.obs_beta));i>r&&(r=i,n=t)}),{arm:C(n),blinded:e.phase!==`consolidate`,exploratory:!0,phase:e.phase}}function be(e){if(e.too_much||e.early_stop)return 0;let t=e.rating===`done`?1:e.rating===`progress`?.5:e.rating===`scattered`?0:e.completed?.6:.3,n=Math.max(0,Math.min(1,e.work_ratio)),r=Math.exp(-Math.max(0,e.diverting_switches_per_min)/1.5);return Math.max(0,Math.min(1,.5*t+.3*n+.2*r))}function xe(e,t,n){let r=be(n),i=e.arms.map(e=>({...e})),a=i[t];a&&(a.pulls+=1,a.obs_alpha+=r,a.obs_beta+=1-r,a.score_sum+=r,a.score_sq_sum+=r*r,n.too_much&&(a.too_much_count+=1));let o=e.scored_blocks+1,s=e.phase===`calibrate_abba`?e.abba_index+1:e.abba_index,c=[...e.recent_scores,r].slice(-12),l=e.phase,u=e.best_arm_id,d=e.baseline_mean,f=e.baseline_sd;if(l===`calibrate_abba`&&o>=10&&(l=`calibrate_bandit`),(l===`calibrate_bandit`||l===`retune`)&&o>=12){u=w(i),l=`consolidate`;let e=c.reduce((e,t)=>e+t,0)/Math.max(1,c.length),t=c.reduce((t,n)=>t+(n-e)*(n-e),0)/Math.max(1,c.length);d=e,f=Math.max(.12,Math.sqrt(t))}else if(l===`consolidate`&&c.length>=6&&d!==null&&f!==null){let e=c.slice(-6);e.reduce((e,t)=>e+t,0)/e.length<d-f&&(l=`retune`)}return{score:r,state:{...e,phase:l,scored_blocks:o,abba_index:s,arms:i,best_arm_id:u??w(i),recent_scores:c,baseline_mean:d,baseline_sd:f}}}function Se(e){let t=0,n=0,r=0,i=0,a=0,o=0;e.arms.forEach((e,s)=>{C(s).pulse===`off`?(i+=e.pulls,a+=e.score_sum,o+=e.score_sq_sum):(t+=e.pulls,n+=e.score_sum,r+=e.score_sq_sum)});let s=t>0?n/t:null,c=i>0?a/i:null,l=null,u=null;if(s!==null&&c!==null&&t>=2&&i>=2){l=Math.round((s-c)*100);let e=Math.max(.01,r/t-s*s),n=Math.max(.01,o/i-c*c),a=Math.sqrt(e/t+n/i);u=Math.round(1.96*a*100)}let d=e.scored_blocks>0?e.best_arm_id??w(e.arms):null,f=d===null?null:C(d).label,p;return p=e.scored_blocks<4?`Rate ${10-e.scored_blocks} more blocks so Sonoscape can prove whether rhythmic pulse helps your focus.`:e.scored_blocks<10?`Blinded A/B running (${e.scored_blocks}/10 blocks). Keep rating honestly after each block.`:l!==null&&u!==null?l-u>2?`Pulse boosts your focus blocks by +${l}% (±${u}%). Best mix: ${f}.`:l+u<-2?`You focus better without pulse (${l}% ±${u}%). Sonoscape prefers calm unmodulated beds for you.`:`Pulse and steady beds score within ${Math.abs(l)}% (±${u}%). Locking your highest-scoring mix: ${f}.`:`Best-scoring mix so far: ${f??`Medium pulse (15.5 Hz)`}.`,{phase:e.phase,phase_label:he(e.phase),scored_blocks:e.scored_blocks,abba_target:10,lock_target:12,pulse_on_blocks:t,pulse_off_blocks:i,pulse_on_mean:s,pulse_off_mean:c,pulse_delta_pct:l,pulse_ci_half_pct:u,best_arm_id:d,best_arm_label:f,verdict:p,asrs_high_prior:e.asrs_high_prior}}function Ce(e){let t=[{label:`Morning`,minH:5,maxH:11,sum:0,count:0},{label:`Midday`,minH:11,maxH:14,sum:0,count:0},{label:`Afternoon`,minH:14,maxH:18,sum:0,count:0},{label:`Evening`,minH:18,maxH:24,sum:0,count:0}],n=e.filter(e=>e.focused_seconds>=300);for(let e of n){let n=e.score??(e.completed?.72:.45),r=t.find(t=>e.hour>=t.minH&&e.hour<t.maxH)??t[3];r.sum+=n,r.count+=1}let r=t.map(e=>({label:e.label,blocks:e.count,avg_score_pct:e.count>0?Math.round(e.sum/e.count*100):0})),i=r.filter(e=>e.blocks>=2).sort((e,t)=>t.avg_score_pct-e.avg_score_pct)[0]?.label??null,a=n.filter(e=>e.completed).map(e=>Math.round(e.focused_seconds/60));a.sort((e,t)=>e-t);let o=a.length>=4?a[Math.floor(a.length*.65)]:null,s=o?Math.max(25,Math.min(60,Math.round(o/5)*5)):null,c=new Date().getHours(),l=t.find(e=>c>=e.minH&&c<e.maxH)??t[3],u=n.length<4?`Complete 4+ blocks to map your peak focus hours and natural break rhythm.`:i===l.label?`${l.label} is your strongest focus window — great time for hard analytical work.`:i?`Your peak window is ${i}. In the ${l.label.toLowerCase()}, shorter blocks keep momentum high.`:`Building your daily focus curve from completed blocks.`;return{total_blocks:n.length,peak_period:i,fatigue_knee_minutes:o,recommended_minutes:s,current_period_note:u,periods:r}}var T={prefs:`sonoscape.v1.prefs`,sessions:`sonoscape.v1.sessions`,breaks:`sonoscape.v1.breaks`,parking:`sonoscape.v1.parking`,learner:`sonoscape.v1.learner`,resume:`sonoscape.v1.resume_note`,icsText:`sonoscape.v1.calendar_ics`,icsName:`sonoscape.v1.calendar_name`,earRests:`sonoscape.v1.ear_rests`,blocksSinceLong:`sonoscape.v1.blocks_since_long`,visitMeta:`sonoscape.v1.visit_meta`,watchToken:`sonoscape.v1.watch_token`},we=`sonoscape.v1.visit_counted`,Te=18e5,Ee={mode:`adaptive`,ear_rests:!0,ear_rest_bed:null,silent_breaks:!1,focus_intensity:`medium`,mental_goal:`deep_focus`,on_ramp_minutes:3,circadian_evening:!0,evening_start_hour:21,personal_tuning:!1,start_ritual:!1,exhale_cue:!1,focus_anchor:!1,flow_protection:!0,preflight_check:!1,habit_cue:``,asrs_answers:null,volume:.72,last_world:`warm_synth`,underlay_style:`off`,underlay_level:.35,tone_warmth:0,speech_shield:!1,notifications_enabled:!1,theme:`system`,bg_palette:`auto`,bg_custom_color:`#4c78c8`,bg_blur:.72,bg_speed:1,bg_light_react:.15,watch_enabled:!1,watch_bridge_url:``,watch_adapt:!0,live_hr_device_id:``};function E(e,t){try{let n=localStorage.getItem(e);return n?JSON.parse(n):t}catch{return t}}function D(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch{}}function O(e=new Date){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}var De=class{loadPreferences(){let e=E(T.prefs,{});return{...Ee,...e}}savePreferences(e){D(T.prefs,e)}loadWatchToken(){return localStorage.getItem(T.watchToken)??``}saveWatchToken(e){e?localStorage.setItem(T.watchToken,e):localStorage.removeItem(T.watchToken)}loadSessions(){return E(T.sessions,[])}saveSessions(e){D(T.sessions,e.slice(-500))}loadBreaks(){return E(T.breaks,[])}saveBreaks(e){D(T.breaks,e.slice(-500))}loadEarRests(){return E(T.earRests,[])}recordEarRest(){let e=this.loadEarRests();e.push({date:O(),at:Date.now()}),D(T.earRests,e.slice(-300))}loadParking(){return E(T.parking,[])}saveParking(e){D(T.parking,e)}loadLearner(e){let t=E(T.learner,null);return t&&Array.isArray(t.arms)&&t.arms.length===6?t:pe(e)}saveLearner(e){D(T.learner,e)}loadResumeNote(){try{return localStorage.getItem(T.resume)||``}catch{return``}}saveResumeNote(e){try{let t=e.trim();t?localStorage.setItem(T.resume,t):localStorage.removeItem(T.resume)}catch{}}loadCalendar(){try{return{text:localStorage.getItem(T.icsText),name:localStorage.getItem(T.icsName)}}catch{return{text:null,name:null}}}saveCalendar(e,t){try{e&&e.trim()?(localStorage.setItem(T.icsText,e),localStorage.setItem(T.icsName,t||`calendar.ics`)):(localStorage.removeItem(T.icsText),localStorage.removeItem(T.icsName))}catch{}}loadBlocksSinceLong(){return E(T.blocksSinceLong,0)}saveBlocksSinceLong(e){D(T.blocksSinceLong,e)}recordVisit(e=Date.now()){let t=E(T.visitMeta,null),n;if(!t||typeof t.first_visit_ms!=`number`)n={first_visit_ms:e,last_visit_ms:e,visit_count:1,autolearn_nudge_dismissed:!1};else{let r=!1;try{r=sessionStorage.getItem(we)===`1`}catch{}let i=e-(t.last_visit_ms??e),a=!r||i>=Te;n={first_visit_ms:t.first_visit_ms,last_visit_ms:e,visit_count:Math.max(1,Number(t.visit_count||1))+ +!!a,autolearn_nudge_dismissed:!!t.autolearn_nudge_dismissed}}try{sessionStorage.setItem(we,`1`)}catch{}return D(T.visitMeta,n),n}saveVisitMeta(e){D(T.visitMeta,e)}buildTodayStats(e,t){let n=O(),r=e.filter(e=>e.date===n),i=t.filter(e=>e.date===n),a=r.reduce((e,t)=>e+t.focused_seconds,0);return{focusedMinutes:Math.round(a/60),completedBlocks:r.filter(e=>e.completed).length,breaksTaken:i.filter(e=>e.taken).length,breaksSkipped:i.filter(e=>e.skipped).length,todaySessions:[...r].reverse()}}buildInsights(e,t,n,r){let i=[],a=new Date;for(let e=6;e>=0;e--){let t=new Date(a.getFullYear(),a.getMonth(),a.getDate()-e);i.push({date:O(t),label:e===0?`Today`:t.toLocaleDateString([],{weekday:`short`})})}let o=new Set(i.map(e=>e.date)),s=i.map(({date:t,label:n})=>{let r=e.filter(e=>e.date===t);return{date:t,label:n,focused_minutes:Math.round(r.reduce((e,t)=>e+t.focused_seconds,0)/60),sessions_completed:r.filter(e=>e.completed).length}}),c=e.filter(e=>o.has(e.date)),l=t.filter(e=>o.has(e.date)),u=this.loadEarRests().filter(e=>o.has(e.date)).length,d=new Map,f=e=>r.find(t=>t.id===e)?.name??e;for(let e of c){let t=d.get(e.world)??{world:f(e.world),world_id:e.world,focused_minutes:0,flow_minutes:0,positive_reports:0};t.focused_minutes+=Math.round(e.focused_seconds/60),t.flow_minutes+=Math.round(e.flow_seconds/60),(e.rating===`done`||e.rating===`progress`)&&(t.positive_reports+=1),d.set(e.world,t)}let p=Array.from(d.values()).sort((e,t)=>t.focused_minutes-e.focused_minutes),m=Ce(e),h=Se(n);return{days:s,week_focused_minutes:Math.round(c.reduce((e,t)=>e+t.focused_seconds,0)/60),week_sessions:c.filter(e=>e.completed).length,week_breaks_taken:l.filter(e=>e.taken).length,week_breaks_skipped:l.filter(e=>e.skipped).length,week_ear_rests:u,week_flow_minutes:Math.round(c.reduce((e,t)=>e+t.flow_seconds,0)/60),best_world:p[0]??null,worlds:p,peak_period:m.peak_period,proof:h,rhythm:m}}downloadJsonExport(e,t){let n=this.loadSessions(),r=this.loadBreaks(),i=this.loadPreferences(),a=this.loadLearner(i.asrs_answers),o=this.buildInsights(n,r,a,t),s={exported_at:new Date().toISOString(),app:`sonoscape-web`,version:`0.5.0`,summary:{week_focused_minutes:o.week_focused_minutes,week_sessions:o.week_sessions,week_breaks_taken:o.week_breaks_taken,week_breaks_skipped:o.week_breaks_skipped,week_ear_rests:o.week_ear_rests,focus_proof:o.proof,rhythm:o.rhythm},sessions:n.map(t=>({date:t.date,hour:t.hour,world:t.world,goal:t.goal,mode:t.mode,planned_minutes:t.planned_minutes,focused_seconds:t.focused_seconds,completed:t.completed,rating:t.rating,arm_id:t.arm_id,score:t.score,...e?{intention:t.intention}:{}})),breaks:r};Oe(`focus-stats-${O()}.json`,JSON.stringify(s,null,2),`application/json`)}downloadSessionsCsv(){let e=this.loadSessions().map(e=>[e.date,e.hour,e.world,e.goal,e.mode,e.planned_minutes??``,e.focused_seconds,e.completed,e.rating??``,e.arm_id??``,e.score===null?``:e.score.toFixed(3)].join(`,`)).join(`
`);Oe(`sonoscape-sessions-${O()}.csv`,`date,hour,world,goal,mode,planned_min,focused_sec,completed,rating,arm_id,score
`+e,`text/csv`)}};function Oe(e,t,n){let r=new Blob([t],{type:n}),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=e,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),1e3)}function ke(e){let t=e.trim().replace(/\/+$/,``);return t&&!/^https?:\/\//i.test(t)&&(t=`https://${t}`),t}async function Ae(e,t){let n;try{n=await fetch(`${ke(e)}/health/summary`,{headers:{Authorization:`Bearer ${t.trim()}`},cache:`no-store`,signal:AbortSignal.timeout(8e3)})}catch{throw Error(`Bridge unreachable: check Tailscale is connected on this device and allow local network access if Chrome asks`)}if(n.status===401)throw Error(`Bridge rejected the token: paste it again from token.txt`);if(!n.ok)throw Error(`Bridge error (HTTP ${n.status})`);return await n.json()}async function je(e,t,n){let r=await fetch(`${ke(e)}/health/live?since=${n}`,{headers:{Authorization:`Bearer ${t.trim()}`},cache:`no-store`,signal:AbortSignal.timeout(5e3)});if(!r.ok)throw Error(`Bridge error (HTTP ${r.status})`);return await r.json()}function Me(){return typeof navigator<`u`&&`bluetooth`in navigator}function Ne(){return navigator.bluetooth}function Pe(e){let t=e.getUint8(0),n=!!(t&1),r=1,i=n?e.getUint16(r,!0):e.getUint8(r);r+=n?2:1,t&8&&(r+=2);let a=[];if(t&16)for(;r+1<e.byteLength;r+=2)a.push(e.getUint16(r,!0)/1024*1e3);return{bpm:i,rrMs:a}}var Fe=3,Ie=8,Le=e=>new Promise(t=>window.setTimeout(t,e));function Re(e){let t=e instanceof Error?e.message:String(e);return/gatt|disconnect|unreachable|network|connection/i.test(t)?Error(`Found your Watch but couldn't open a connection to it. Keep the broadcaster app on the Watch screen and click Connect again`):e instanceof Error?e:Error(t)}var ze=class{device=null;stopped=!0;live=!1;retry=0;h;constructor(e){this.h=e}async pick(){let e=await Ne().requestDevice({filters:[{services:[`heart_rate`]},{namePrefix:`Apple Watch`},{namePrefix:`Watch`},{namePrefix:`HRM`}],optionalServices:[`heart_rate`]});await this.attach(e)}async resume(e){let t=Ne();if(!t.getDevices)return!1;let n=(await t.getDevices()).find(t=>t.id===e);if(!n)return!1;try{return await this.attach(n),!0}catch{return this.h.onStatus(`off`,null),!1}}stop(){this.release(),this.h.onStatus(`off`,null)}release(){this.stopped=!0,this.live=!1,this.device?.gatt?.disconnect(),this.device=null}get deviceId(){return this.device?.id??null}async attach(e){this.release(),this.stopped=!1,this.device=e,e.addEventListener(`gattserverdisconnected`,()=>this.onDisconnected(e));let t=null;for(let n=0;n<Fe;n++){if(this.stopped||e!==this.device)return;try{await this.subscribe(e);return}catch(n){t=n,e.gatt?.disconnect(),await Le(1500)}}throw this.stopped=!0,this.device=null,Re(t)}async subscribe(e){let t=await(await(await e.gatt.connect()).getPrimaryService(`heart_rate`)).getCharacteristic(`heart_rate_measurement`);t.addEventListener(`characteristicvaluechanged`,()=>{if(!t.value)return;let{bpm:e,rrMs:n}=Pe(t.value);e>25&&e<230&&this.h.onSample(e,n)}),await t.startNotifications(),this.retry=0,this.live=!0,this.h.onStatus(`live`,e.name??`Heart rate monitor`)}onDisconnected(e){if(this.stopped||e!==this.device||!this.live)return;if(this.retry>=Ie){let t=e.name??`your Watch`;this.stopped=!0,this.live=!1,this.device=null,this.h.onStatus(`error`,null,`Lost the signal from ${t}. Check it's still broadcasting, then click Connect`);return}this.h.onStatus(`reconnecting`,e.name??null);let t=Math.min(3e4,1e3*2**this.retry++);window.setTimeout(()=>{this.stopped||e!==this.device||this.subscribe(e).catch(()=>this.onDisconnected(e))},t)}},Be=2592e5,Ve=18e5,He=9e4,Ue=12e4,We=3e3,Ge=45,Ke=6e4,qe=6e5,Je=6e5,Ye=9e5,Xe={strong:`medium`,medium:`weak`,weak:`weak`,off:`off`},Ze={onRampActive:!1,onRampRemainingSecs:0,currentHz:0,targetHz:0,breakPhase:null,rms:0};function Qe(e){if(!e.circadian_evening)return 0;let t=new Date,n=t.getHours()+t.getMinutes()/60,r=e.evening_start_hour;return n>=r?Math.min(1,(n-r)/2):+(n<5)}var $e=class{audio=new d;store=new De;catalog=[];prefs;sessions;breaks;parking;learner;resumeNote;blocksSinceLong;visitMeta;calendarText=null;calendarName=null;calendar;stage=`ready`;paused=!1;worldId;intention=``;firstStep=``;firstStepDone=!1;plannedMinutes=45;plannedSeconds=2700;workTargetMs=27e5;activeSessionId=null;sessionStartMs=0;workClock=new x;flowClock=new x;earLoadClock=new x;earRestClock=new x;earRestActive=!1;earRestTotalMs=18e4;breakClock=new x;breakTotalMs=3e5;breakPhase=`release`;breakReturnCued=!1;isLongBreak=!1;activeBreakRecordId=null;activeArm=null;tuningOverridden=!1;tooMuchFlag=!1;tabSwitches=0;lastHiddenAt=0;offerCounter=1;checkinEpoch=1;lastBreakOfferAtSec=0;lastEmittedElapsedSec=-1;lastEmittedRemainingSec=null;lastEmittedEarSec=-1;warnedMeetingIds=new Set;watchToken;watch={status:`off`,summary:null,error:null,fetchedAt:0};watchTimer=null;watchInFlight=null;watchEase=null;hrCalming=!1;lastHrReadingAt=0;lastHrEaseAt=0;lastFeedbackAt=0;liveHeart=new ze({onSample:e=>this.onLiveHeartSample(e,Date.now(),`bluetooth`),onStatus:(e,t,n)=>{this.live={...this.live,source:e===`off`?null:`bluetooth`,status:e,deviceName:t??this.live.deviceName,error:n??null},(e===`off`||e===`error`)&&(this.live={...this.live,bpm:null,deviceName:null}),e===`error`&&this.hrCalming&&this.restoreFromHeartRate(),this.emit()}});live={supported:Me(),source:null,status:`off`,deviceName:null,bpm:null,reference:null,error:null};liveSamples=[];livePollTimer=null;livePollInFlight=!1;liveSinceS=0;sessionFloorBpm=1/0;liveElevatedSince=0;liveCalmSince=0;previewWorldId=null;previewTimer=null;loadingWorldId=null;loadingPct=0;switchToken=0;telemetry={...Ze};breakOffer=null;pendingCheckin=null;meetingNudge=null;statusMessage=null;statusTimer=null;errorMessage=null;cachedStatsDate=``;cachedToday=null;cachedInsights=null;listeners=new Set;tickTimer=null;calInterval=null;constructor(){this.prefs=this.store.loadPreferences(),this.sessions=this.store.loadSessions(),this.breaks=this.store.loadBreaks(),this.parking=this.store.loadParking(),this.learner=this.store.loadLearner(this.prefs.asrs_answers),this.resumeNote=this.store.loadResumeNote(),this.blocksSinceLong=this.store.loadBlocksSinceLong(),this.visitMeta=this.store.recordVisit(),this.watchToken=this.store.loadWatchToken(),this.worldId=this.prefs.last_world||`warm_synth`,this.plannedMinutes=this.prefs.mode===`classic`?45:null,this.plannedSeconds=this.plannedMinutes===null?null:this.plannedMinutes*60,this.workTargetMs=this.plannedSeconds===null?null:this.plannedSeconds*1e3;let e=this.store.loadCalendar();this.calendarText=e.text,this.calendarName=e.name,this.calendar=b(this.calendarText,this.calendarName),this.audio.onTelemetry(e=>{let t=this.telemetry;this.telemetry=e,(t.onRampActive!==e.onRampActive||t.onRampRemainingSecs!==e.onRampRemainingSecs||Math.round(t.currentHz*10)!==Math.round(e.currentHz*10)||Math.round(t.targetHz*10)!==Math.round(e.targetHz*10)||t.breakPhase!==e.breakPhase)&&this.emit()}),this.audio.onLoadProgress((e,t)=>{this.loadingWorldId=e,this.loadingPct=t,this.emit()}),this.audio.onOutputStopped(()=>{this.stage!==`work`&&this.stage!==`break`||this.paused||this.togglePause()}),document.addEventListener(`visibilitychange`,()=>{if(document.hidden||this.stage!==`work`&&this.stage!==`break`||this.paused||(this.workClock.reconcileSleep(),this.flowClock.reconcileSleep(),this.earLoadClock.reconcileSleep(),this.earRestClock.reconcileSleep(),this.breakClock.reconcileSleep(),this.onTick()),!(this.stage!==`work`||this.paused)){if(document.hidden)this.lastHiddenAt=Date.now(),this.prefs.focus_anchor&&this.audio.setAnchorDistracted(!0);else{this.prefs.focus_anchor&&this.audio.setAnchorDistracted(!1);let e=Date.now()-this.lastHiddenAt;this.lastHiddenAt>0&&e>1500&&e<2e4&&(this.tabSwitches+=1,this.tabSwitches>2&&this.flowClock.pause())}}})}async init(){try{this.catalog=await this.audio.fetchCatalog(),this.invalidateStats(),this.catalog.some(e=>e.id===this.worldId&&e.category!==`break`)||(this.worldId=this.catalog.find(e=>e.category===`focus`)?.id??`warm_synth`),window.setTimeout(()=>this.audio.prefetchEngine(),350)}catch(e){this.errorMessage=e instanceof Error?e.message:`Could not load soundscape catalog.`}this.applyTheme(),this.startTimers(),this.connectFromSetupLink()||this.restartWatchPolling(),this.live.supported&&this.prefs.live_hr_device_id&&this.liveHeart.resume(this.prefs.live_hr_device_id),this.emit()}subscribe(e){return this.listeners.add(e),e(this.snapshot()),()=>this.listeners.delete(e)}invalidateStats(){this.cachedToday=null,this.cachedInsights=null}getMemoizedStats(){let e=O();return this.cachedToday&&this.cachedInsights&&this.cachedStatsDate===e||(this.cachedStatsDate=e,this.cachedToday=this.store.buildTodayStats(this.sessions,this.breaks),this.cachedInsights=this.store.buildInsights(this.sessions,this.breaks,this.learner,this.catalog)),{today:this.cachedToday,insights:this.cachedInsights}}workElapsedMs(){return this.workClock.elapsedMs()}workRemainingMs(){return this.stage!==`work`||this.prefs.mode!==`classic`||this.workTargetMs===null?null:Math.max(0,this.workTargetMs-this.workElapsedMs())}earRestRemainingMs(){return this.earRestActive?Math.max(0,this.earRestTotalMs-this.earRestClock.elapsedMs()):0}breakRemainingMs(){return Math.max(0,this.breakTotalMs-this.breakClock.elapsedMs())}snapshot(){let e=re(this.workElapsedMs()),t=this.workRemainingMs(),n=t===null?null:S(t),r=this.breakRemainingMs(),i=this.earRestRemainingMs(),{today:a,insights:o}=this.getMemoizedStats();return{catalog:this.catalog,prefs:this.prefs,stage:this.stage,paused:this.paused,worldId:this.worldId,intention:this.intention,firstStep:this.firstStep,firstStepDone:this.firstStepDone,plannedMinutes:this.plannedMinutes,plannedSeconds:this.plannedSeconds,elapsedSeconds:e,remainingSeconds:n,breakTotalSeconds:Math.max(1,Math.round(this.breakTotalMs/1e3)),breakRemainingSeconds:S(r),breakRemainingExact:r/1e3,breakPhase:this.breakPhase,isLongBreak:this.isLongBreak,earLoadMinutes:Math.floor(this.earLoadClock.elapsedMs()/6e4),earRestActive:this.earRestActive,earRestRemainingSeconds:S(i),telemetry:this.telemetry,previewWorldId:this.previewWorldId,loadingWorldId:this.loadingWorldId,loadingPct:this.loadingPct,blindedArm:this.activeArm,tuningOverridden:this.tuningOverridden,showAutoLearnBanner:!this.prefs.personal_tuning&&!this.visitMeta.autolearn_nudge_dismissed&&(this.visitMeta.visit_count>=3||Date.now()-this.visitMeta.first_visit_ms>=Be),visitMeta:this.visitMeta,breakOffer:this.breakOffer,pendingCheckin:this.pendingCheckin,meetingNudge:this.meetingNudge,statusMessage:this.statusMessage,errorMessage:this.errorMessage,resumeNote:this.resumeNote,parking:this.parking,calendar:this.calendar,watch:{...this.watch,configured:this.watchConfigured(),sessionEase:this.stage===`work`?this.watchEase:null,hrCalming:this.hrCalming,live:this.live},today:a,insights:o}}emit(){let e=this.snapshot();this.lastEmittedElapsedSec=e.elapsedSeconds,this.lastEmittedRemainingSec=e.remainingSeconds,this.lastEmittedEarSec=e.earRestRemainingSeconds;for(let t of this.listeners)t(e)}flashStatus(e,t=3600){this.statusMessage=e,this.statusTimer!==null&&window.clearTimeout(this.statusTimer),this.statusTimer=window.setTimeout(()=>{this.statusMessage=null,this.emit()},t),this.emit()}startTimers(){this.calInterval===null&&(this.calInterval=window.setInterval(()=>{let e=!1;this.calendarText&&(this.calendar=b(this.calendarText,this.calendarName),this.checkCalendarWrapUp(),e=!0),this.stage===`work`&&this.audio.setCircadianEvening(Qe(this.prefs)),e&&this.emit()},15e3))}clearTickTimer(){this.tickTimer!==null&&(window.clearTimeout(this.tickTimer),this.tickTimer=null)}scheduleNextTick(){if(this.clearTickTimer(),this.paused)return;let e=null;if(this.stage===`work`){let t=this.workRemainingMs(),n=t===null?ie(this.workElapsedMs()):ae(t),r=this.earRestActive?ae(this.earRestRemainingMs()):1/0;e=Math.min(n,r)+2}else if(this.stage===`break`){let t=ae(this.breakRemainingMs());e=Math.min(200,t+2)}e!==null&&(this.tickTimer=window.setTimeout(()=>{this.tickTimer=null,this.onTick()},Math.max(4,e)))}onTick(){if(this.stage===`work`&&!this.paused){let e=this.workElapsedMs(),t=e/1e3,n=!!this.breakOffer;this.earRestActive&&this.earRestRemainingMs()<=0&&(this.earRestActive=!1,this.earRestClock.reset(0,!1),this.earLoadClock.reset(0,!0),this.flashStatus(`Ear rest complete — returning gently to focus`));let r=this.workRemainingMs();if(r!==null&&r<=0){this.finishWorkBlock(!0,!0);return}if(this.prefs.mode!==`classic`){let e=t/60,n=t-this.lastBreakOfferAtSec,r=this.earLoadClock.elapsedMs()/1e3;e>=75&&n>=300&&!this.breakOffer?(this.lastBreakOfferAtSec=t,this.breakOffer={id:this.offerCounter++,reason:`hard_cap`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`75 minutes deep — time to recharge`,detail:`A short break locks in memory consolidation and keeps the next block crisp.`}):this.prefs.ear_rests&&!this.earRestActive&&r>=3e3&&n>=600&&!this.breakOffer&&(this.lastBreakOfferAtSec=t,this.breakOffer={id:this.offerCounter++,reason:`natural_boundary`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`50 minutes of listening — rest your ears?`,detail:`Take a 3-minute soft ear rest without stopping your timer, or step into a break.`})}let i=re(e),a=r===null?null:S(r),o=S(this.earRestRemainingMs());(i!==this.lastEmittedElapsedSec||a!==this.lastEmittedRemainingSec||o!==this.lastEmittedEarSec||!n&&this.breakOffer)&&this.emit(),this.scheduleNextTick()}else if(this.stage===`break`&&!this.paused){let e=this.breakRemainingMs(),t=1-e/Math.max(1e3,this.breakTotalMs),n=t<.2?`release`:t<.8?`deep_rest`:`reentry`;if(this.breakPhase=n,!this.prefs.silent_breaks&&!this.breakReturnCued&&e<=2e4&&e>0&&(this.breakReturnCued=!0,this.audio.cueReturn()),e<=0){this.completeBreak(!1);return}this.emit(),this.scheduleNextTick()}}checkCalendarWrapUp(){if(this.stage!==`work`||!this.calendar.next_event)return;let e=this.calendar.next_event;e.minutes_until<=5&&e.minutes_until>=1&&!this.warnedMeetingIds.has(e.id)&&(this.warnedMeetingIds.add(e.id),this.meetingNudge={id:e.id,summary:e.summary,minutes_until:e.minutes_until,start_label:e.start_label},this.notify(`Upcoming meeting`,`${e.summary} starts in ${e.minutes_until} min (${e.start_label}).`))}applyAudioParams(e){let t=this.prefs,n=e&&!this.tuningOverridden?e.arm.intensity:t.focus_intensity,r=e&&!this.tuningOverridden?e.arm.hz_override:null,i=e&&!this.tuningOverridden?e.arm.pink_shield:t.speech_shield,a=!(!e||this.tuningOverridden),o=this.watchEase===`low`&&!a?Xe[n]:n,s=this.watchEase===`low`?Math.max(t.on_ramp_minutes,6):this.watchEase===`fair`?Math.max(t.on_ramp_minutes,4):t.on_ramp_minutes;this.audio.setVolume(t.volume),this.audio.setMentalGoal(t.mental_goal),this.audio.setFocusIntensity(o),this.audio.setPulseHzOverride(r),this.audio.setOnRampMinutes(s),this.audio.setToneTilt(t.tone_warmth),this.audio.setUnderlay(t.underlay_style,t.underlay_level),this.audio.setSpeechShield(i?.55:0),this.audio.setCircadianEvening(Qe(t)),this.audio.setFocusAnchor(t.focus_anchor),this.audio.setAnchorDistracted(!1),this.audio.setFlowProtection(t.flow_protection)}async togglePreview(e){if(this.stage===`ready`){if(this.errorMessage=null,this.previewWorldId===e)this.stopPreview();else{this.stopPreview(!1),this.previewWorldId=e,this.emit();try{if(await this.audio.prepareWorld(e),this.previewWorldId!==e||this.stage!==`ready`)return;this.applyAudioParams(null),this.audio.setOnRampMinutes(0),this.audio.startAdaptiveWork(),this.audio.setTransport(`running`),this.previewTimer=window.setTimeout(()=>{this.previewWorldId===e&&this.stage===`ready`&&this.stopPreview()},14e3),this.emit()}catch(e){this.previewWorldId=null,this.errorMessage=e instanceof Error?e.message:`Preview failed to start.`,this.emit()}}}}stopPreview(e=!0){this.previewTimer!==null&&(window.clearTimeout(this.previewTimer),this.previewTimer=null),this.previewWorldId!==null&&(this.previewWorldId=null,this.stage===`ready`&&this.audio.stop(),e&&this.emit())}selectWorld(e){this.worldId=e,this.updatePreferences({last_world:e})}async playOrSwitchWorld(e){if(this.stage===`ready`)await this.startSession({worldId:e,seconds:this.prefs.mode===`classic`?this.plannedSeconds:null,intention:this.intention,firstStep:this.firstStep});else if(this.stage===`work`){if(this.worldId===e){this.paused&&this.togglePause();return}await this.switchWorldLive(e)}}setDurationPreset(e){if(e===null){this.plannedSeconds=null,this.plannedMinutes=null,this.workTargetMs=null,this.prefs.mode===`adaptive`?this.emit():this.updatePreferences({mode:`adaptive`}),this.scheduleNextTick();return}let t=Math.max(60,Math.round(e*60))*1e3,n=this.workElapsedMs();this.workTargetMs=this.stage===`work`&&n>=t?n+t:t,this.plannedSeconds=Math.round(this.workTargetMs/1e3),this.plannedMinutes=Math.max(1,Math.round(this.plannedSeconds/60)),this.prefs.mode===`classic`?this.emit():this.updatePreferences({mode:`classic`}),this.scheduleNextTick()}setCustomDurationSeconds(e){if(e===null||e<=0){this.plannedSeconds=null,this.plannedMinutes=null,this.workTargetMs=null,this.prefs.mode===`adaptive`?this.emit():this.updatePreferences({mode:`adaptive`}),this.scheduleNextTick();return}let t=Math.max(10,Math.min(43200,Math.round(e)));this.stage===`work`?(this.workTargetMs=this.workElapsedMs()+t*1e3,this.plannedSeconds=Math.round(this.workTargetMs/1e3),this.plannedMinutes=Math.max(1,Math.round(this.plannedSeconds/60))):(this.workTargetMs=t*1e3,this.plannedSeconds=t,this.plannedMinutes=Math.max(1,Math.round(t/60))),this.prefs.mode===`classic`?this.emit():this.updatePreferences({mode:`classic`}),this.scheduleNextTick()}setBreakRemainingSeconds(e){if(this.stage!==`break`)return;let t=Math.max(10,Math.min(7200,Math.round(e)));this.breakTotalMs=t*1e3,this.breakClock.reset(0,!this.paused),this.breakPhase=`release`,this.breakReturnCued=t<=20,this.emit(),this.scheduleNextTick()}setPlannedMinutes(e){this.plannedMinutes=e,this.plannedSeconds=e===null?null:Math.max(60,Math.round(e*60)),this.workTargetMs=this.plannedSeconds===null?null:this.plannedSeconds*1e3,this.emit()}setDraftInputs(e,t){this.intention=e,this.firstStep=t}toggleFirstStepDone(){this.firstStepDone=!this.firstStepDone,this.emit()}async startSession(e){this.errorMessage=null,this.stopPreview(!1),e?.worldId&&(this.worldId=e.worldId,this.prefs={...this.prefs,last_world:e.worldId},this.store.savePreferences(this.prefs)),e?.seconds===void 0?e?.minutes!==void 0&&(this.plannedMinutes=e.minutes,this.plannedSeconds=e.minutes===null?null:Math.max(60,Math.round(e.minutes*60))):(this.plannedSeconds=e.seconds,this.plannedMinutes=e.seconds===null?null:Math.max(1,Math.round(e.seconds/60))),this.workTargetMs=this.prefs.mode===`classic`&&this.plannedSeconds!==null?this.plannedSeconds*1e3:null,e?.intention!==void 0&&(this.intention=e.intention.trim()),e?.firstStep!==void 0&&(this.firstStep=e.firstStep.trim()),this.firstStepDone=!1,this.breakOffer=null,this.pendingCheckin=null,this.meetingNudge=null,this.tooMuchFlag=!1,this.tabSwitches=0,this.lastHiddenAt=0,this.earRestActive=!1,this.workClock.reset(0,!1),this.flowClock.reset(0,!1),this.earLoadClock.reset(0,!1),this.earRestClock.reset(0,!1),this.lastBreakOfferAtSec=0,this.tuningOverridden=!1,this.watchEase=null,this.hrCalming=!1,this.lastHrEaseAt=0,this.sessionFloorBpm=1/0,this.liveElevatedSince=0,this.liveCalmSince=0,this.emit();let t=++this.switchToken,n=this.worldId,r=this.watchConfigured()&&Date.now()-this.watch.fetchedAt>12e4?this.refreshWatch():Promise.resolve();try{if(await this.audio.prepareWorld(n),t!==this.switchToken||(await Promise.race([r,new Promise(e=>window.setTimeout(e,2500))]),t!==this.switchToken))return;let e=this.chooseWatchEase();this.activeArm=this.prefs.personal_tuning?ye(this.learner,this.prefs.speech_shield):null,this.applyAudioParams(this.activeArm),this.prefs.mode===`classic`&&this.plannedSeconds!==null?this.audio.startWork(this.plannedSeconds):this.audio.startAdaptiveWork(),this.audio.setTransport(`running`),this.prefs.start_ritual&&this.audio.triggerStartRitual(this.prefs.exhale_cue),this.stage=`work`,this.paused=!1,this.sessionStartMs=Date.now(),this.workClock.reset(0,!0),this.flowClock.reset(0,!0),this.earLoadClock.reset(0,!0),this.earRestClock.reset(0,!1),this.activeSessionId=this.sessionStartMs,this.updateMediaSession(),e&&this.flashStatus(e,6500),this.emit(),this.scheduleNextTick()}catch(e){this.errorMessage=e instanceof Error?e.message:`Unable to start audio engine.`,this.emit()}}togglePause(){this.stage!==`ready`&&(this.paused=!this.paused,this.stage===`work`?this.paused?(this.workClock.pause(),this.flowClock.pause(),this.earLoadClock.pause(),this.earRestClock.pause()):(this.workClock.start(),this.tabSwitches<=2&&this.flowClock.start(),this.earRestActive?this.earRestClock.start():this.earLoadClock.start()):this.stage===`break`&&(this.paused?this.breakClock.pause():this.breakClock.start()),this.audio.setTransport(this.paused?`paused`:`running`),this.updateMediaSession(),this.emit(),this.scheduleNextTick())}async switchWorldLive(e){if(e!==this.worldId&&(this.worldId=e,this.prefs={...this.prefs,last_world:e},this.store.savePreferences(this.prefs),this.emit(),this.stage===`work`)){let t=++this.switchToken;try{if(await this.audio.swapWork(e),t!==this.switchToken)return;this.applyAudioParams(this.activeArm),this.updateMediaSession();let n=this.catalog.find(t=>t.id===e)?.name??e;this.flashStatus(`Crossfading into ${n}`)}catch(e){this.errorMessage=e instanceof Error?e.message:`Failed to switch soundscape.`,this.emit()}}}setAutoLearn(e){this.prefs={...this.prefs,personal_tuning:e},this.store.savePreferences(this.prefs),this.tuningOverridden=!1,e?(this.visitMeta.autolearn_nudge_dismissed||(this.visitMeta={...this.visitMeta,autolearn_nudge_dismissed:!0},this.store.saveVisitMeta(this.visitMeta)),this.activeArm=this.stage===`work`?ye(this.learner,this.prefs.speech_shield):null,this.stage===`work`&&this.applyAudioParams(this.activeArm),this.flashStatus(`Auto-learn on — tuning oscillations over your upcoming blocks`)):(this.activeArm=null,(this.stage===`work`||this.previewWorldId!==null)&&this.applyAudioParams(null),this.flashStatus(`Auto-learn off — manual oscillation control active`)),this.emit()}selectManualOscillation(e){let t=this.prefs.personal_tuning;this.prefs={...this.prefs,focus_intensity:e,personal_tuning:!1},this.store.savePreferences(this.prefs),this.activeArm=null,this.tuningOverridden=!1,(this.stage===`work`||this.previewWorldId!==null)&&(this.applyAudioParams(null),this.previewWorldId!==null&&this.audio.setOnRampMinutes(0)),t?this.flashStatus(`Switched to manual oscillation level`):this.emit()}dismissAutoLearnBanner(){this.visitMeta={...this.visitMeta,autolearn_nudge_dismissed:!0},this.store.saveVisitMeta(this.visitMeta),this.emit()}overridePersonalTuning(){this.setAutoLearn(!1)}startEarRest(){this.stage===`work`&&(this.earRestActive=!0,this.earRestTotalMs=18e4,this.earRestClock.reset(0,!this.paused),this.earLoadClock.pause(),this.breakOffer=null,this.audio.startEarRest(this.prefs.ear_rest_bed),this.store.recordEarRest(),this.invalidateStats(),this.flashStatus(`Resting ears for 3 minutes — your timer stays running`),this.emit(),this.scheduleNextTick())}reportFeedback(e){if(this.stage===`work`)switch(this.lastFeedbackAt=Date.now(),this.hrCalming=!1,e){case`in_the_zone`:this.audio.setAdaptiveSound(1,2,`hold`,0),this.flashStatus(`Holding steady — keeping this exact balance`);break;case`drifting`:this.audio.triggerMrt(`pulse_boost`,180),this.flashStatus(`Gentle 3-minute focus pulse boost + scene refresh`);break;case`tired`:this.breakOffer={id:this.offerCounter++,reason:`fatigue`,break_minutes:this.nextBreakMinutes(),can_rest_audio:!0,headline:`Feeling low energy — take a quick reset?`,detail:`A 5-minute guided break restores alertness faster than pushing through.`},this.audio.setAdaptiveSound(.7,1,`slow`,-1.5),this.emit();break;case`too_much`:this.tooMuchFlag=!0,this.audio.setAdaptiveSound(.55,1,`deliberate_calm`,-2.5),this.prefs.focus_intensity===`strong`?this.updatePreferences({focus_intensity:`medium`}):this.prefs.focus_intensity===`medium`&&this.updatePreferences({focus_intensity:`weak`}),this.flashStatus(`Dialed back — softer energy and lighter texture`);break;case`too_little`:this.audio.triggerMrt(`energy_lift`,180),this.audio.setAdaptiveSound(1.35,3,`deliberate_pulse`,.8),this.flashStatus(`Lifting drive — fuller rhythm and forward momentum`)}}nextBreakMinutes(){return this.blocksSinceLong>=2?20:5}takeBreakNow(){this.stage===`work`&&this.finishWorkBlock(!0,!0)}endSessionNow(){this.stage===`break`?this.completeBreak(!0):this.stage===`work`&&this.finishWorkBlock(!1,!1)}finishWorkBlock(e,t){this.clearTickTimer(),this.workClock.pause(),this.flowClock.pause(),this.earLoadClock.pause(),this.earRestClock.pause(),this.watchEase=null,this.hrCalming=!1;let n=Math.round(this.workClock.elapsedExactMs()/1e3),r=Math.round(this.flowClock.elapsedExactMs()/1e3),i=this.plannedSeconds??(this.plannedMinutes?this.plannedMinutes*60:1500),a=t||n>=Math.min(720,i*.5),o=this.activeSessionId??Date.now();if(n>=60){let t={id:o,date:O(new Date(this.sessionStartMs||Date.now())),started_at:this.sessionStartMs||Date.now(),hour:new Date(this.sessionStartMs||Date.now()).getHours(),world:this.worldId,goal:this.prefs.mental_goal,mode:this.prefs.mode,planned_minutes:this.prefs.mode===`classic`?this.plannedMinutes:null,focused_seconds:n,completed:a,intention:this.intention,rating:null,arm_id:this.activeArm&&!this.tuningOverridden?this.activeArm.arm.id:null,score:null,too_much:this.tooMuchFlag,flow_seconds:r,tab_switches:this.tabSwitches};this.sessions=[...this.sessions,t],this.store.saveSessions(this.sessions),this.invalidateStats(),a&&(this.blocksSinceLong=(this.blocksSinceLong+1)%3,this.store.saveBlocksSinceLong(this.blocksSinceLong)),n>=180&&(this.pendingCheckin={epoch:this.checkinEpoch++,sessionId:o,focused_minutes:Math.max(1,Math.round(n/60)),going_to_break:e,blinded:!(!this.activeArm?.blinded||this.tuningOverridden),existing_next_step:this.resumeNote})}if(this.breakOffer=null,this.earRestActive=!1,this.workClock.reset(0,!1),this.flowClock.reset(0,!1),this.earLoadClock.reset(0,!1),this.earRestClock.reset(0,!1),e){let e=this.nextBreakMinutes();this.isLongBreak=e>=20,this.breakTotalMs=e*60*1e3,this.breakClock.reset(0,!0),this.breakPhase=`release`,this.breakReturnCued=!1,this.stage=`break`,this.paused=!1;let t={id:Date.now(),date:O(),started_at:Date.now(),planned_minutes:e,taken:!1,skipped:!1,extended_minutes:0};this.activeBreakRecordId=t.id,this.breaks=[...this.breaks,t],this.store.saveBreaks(this.breaks),this.invalidateStats(),this.audio.startBreak(this.prefs.mode===`adaptive`,this.prefs.silent_breaks,Math.round(this.breakTotalMs/1e3)),this.audio.setTransport(`running`),this.notify(this.isLongBreak?`Long recharge break`:`Time for a break`,`Step away for ${e} minutes — 4s inhale, 6s exhale.`)}else this.stage=`ready`,this.paused=!1,this.audio.stop();this.updateMediaSession(),this.emit(),this.scheduleNextTick()}extendBreak(e=5){this.stage===`break`&&(this.breakTotalMs+=e*60*1e3,this.breakReturnCued=!1,this.activeBreakRecordId!==null&&(this.breaks=this.breaks.map(t=>t.id===this.activeBreakRecordId?{...t,extended_minutes:t.extended_minutes+e}:t),this.store.saveBreaks(this.breaks),this.invalidateStats()),this.flashStatus(`Extended break by ${e} minutes`),this.emit(),this.scheduleNextTick())}skipBreak(){this.stage===`break`&&this.completeBreak(!0)}completeBreak(e){this.clearTickTimer(),this.breakClock.reset(0,!1),this.activeBreakRecordId!==null&&(this.breaks=this.breaks.map(t=>t.id===this.activeBreakRecordId?{...t,taken:!e,skipped:e}:t),this.store.saveBreaks(this.breaks),this.invalidateStats(),this.activeBreakRecordId=null),this.stage=`ready`,this.paused=!1,this.audio.stop(),e||(this.notify(`Break complete`,`Ready whenever you want to start your next focus block.`),this.flashStatus(`Break complete — ready for your next block`)),this.updateMediaSession(),this.emit()}submitCheckin(e,t){let n=this.pendingCheckin;if(this.pendingCheckin=null,t.trim()&&(this.resumeNote=t.trim(),this.store.saveResumeNote(this.resumeNote)),n){let t=this.sessions.findIndex(e=>e.id===n.sessionId);if(t>=0){let n=this.sessions[t],r=n.score;if(n.arm_id!==null&&e!==null){let t=Math.max(1,n.focused_seconds/60),{state:i,score:a}=xe(this.learner,n.arm_id,{rating:e,work_ratio:Math.min(1,n.flow_seconds/Math.max(1,n.focused_seconds)),diverting_switches_per_min:n.tab_switches/t,completed:n.completed,too_much:n.too_much,early_stop:!n.completed});this.learner=i,this.store.saveLearner(this.learner),r=a}let i={...n,rating:e,score:r};this.sessions=[...this.sessions.slice(0,t),i,...this.sessions.slice(t+1)],this.store.saveSessions(this.sessions),this.invalidateStats()}}this.emit()}dismissBreakOffer(){this.breakOffer=null,this.emit()}dismissMeetingNudge(){this.meetingNudge=null,this.emit()}clearResumeNote(){this.resumeNote=``,this.store.saveResumeNote(``),this.emit()}addParkingItem(e){let t=e.trim();if(!t)return;let n={id:Date.now(),created_at:new Date().toISOString(),text:t,done:!1};this.parking=[n,...this.parking],this.store.saveParking(this.parking),this.flashStatus(`Note saved — back to focus`),this.emit()}toggleParkingItem(e){this.parking=this.parking.map(t=>t.id===e?{...t,done:!t.done}:t),this.store.saveParking(this.parking),this.emit()}deleteParkingItem(e){this.parking=this.parking.filter(t=>t.id!==e),this.store.saveParking(this.parking),this.emit()}importIcsFile(e,t){this.calendarText=e,this.calendarName=t,this.store.saveCalendar(e,t),this.calendar=b(e,t),this.flashStatus(`Loaded ${this.calendar.today_events.length} event${this.calendar.today_events.length===1?``:`s`} for today`),this.emit()}clearCalendar(){this.calendarText=null,this.calendarName=null,this.store.saveCalendar(null,null),this.calendar=b(null,null),this.meetingNudge=null,this.emit()}saveAsrsAnswers(e){this.updatePreferences({asrs_answers:e}),this.learner=me(this.learner,e),this.store.saveLearner(this.learner),this.invalidateStats(),this.flashStatus(e?`Focus check saved — tuning prior updated`:`Focus check cleared`),this.emit()}resetLearner(){this.learner=pe(this.prefs.asrs_answers),this.store.saveLearner(this.learner),this.invalidateStats(),this.flashStatus(`Personal focus calibration reset`),this.emit()}async requestNotifications(){if(!(`Notification`in window)){this.flashStatus(`Browser notifications are not supported here`);return}let e=await Notification.requestPermission()===`granted`;this.updatePreferences({notifications_enabled:e}),this.flashStatus(e?`Gentle break notifications enabled`:`Notification permission declined`)}watchConfigured(){return this.prefs.watch_enabled&&!!this.prefs.watch_bridge_url&&!!this.watchToken}async connectWatch(e,t){let n=ke(e),r=t.trim()||this.watchToken;!n||!r?this.flashStatus(`Enter the bridge URL and token first`):(this.watchToken=r,this.store.saveWatchToken(r),this.updatePreferences({watch_enabled:!0,watch_bridge_url:n}),this.watch={status:`checking`,summary:null,error:null,fetchedAt:0},this.restartWatchPolling(),await this.watchInFlight,this.flashStatus(this.watch.status===`ok`?`Apple Watch bridge connected`:this.watch.error??`Could not reach the bridge`,5e3))}connectFromSetupLink(){let e=new URLSearchParams(window.location.hash.slice(1)),t=e.get(`bridge`),n=e.get(`token`);return!t||!n?!1:(window.history.replaceState(null,``,window.location.pathname+window.location.search),this.connectWatch(t,n),!0)}disconnectWatch(){this.hrCalming&&this.stage===`work`&&this.audio.setAdaptiveSound(1,0,`build`,0),this.hrCalming=!1,this.watchEase=null,this.watchToken=``,this.store.saveWatchToken(``),this.updatePreferences({watch_enabled:!1}),this.restartWatchPolling()}refreshWatch(){return this.watchConfigured()?(this.watchInFlight||=Ae(this.prefs.watch_bridge_url,this.watchToken).then(e=>{this.watch={status:`ok`,summary:e,error:null,fetchedAt:Date.now()},this.stage===`work`&&!this.paused&&this.respondToHeartRate()},e=>{this.watch={...this.watch,status:`error`,error:e instanceof Error?e.message:`Bridge request failed`}}).finally(()=>{this.watchInFlight=null,this.emit()}),this.watchInFlight):Promise.resolve()}restartWatchPolling(){this.watchTimer!==null&&window.clearInterval(this.watchTimer),this.livePollTimer!==null&&window.clearInterval(this.livePollTimer),this.watchTimer=null,this.livePollTimer=null,this.live.source===`iphone`&&(this.live={...this.live,source:null,status:`off`,bpm:null,deviceName:null}),this.watchConfigured()?(this.liveSinceS=Date.now()/1e3-60,this.livePollTimer=window.setInterval(()=>void this.pollIphoneHeart(),We),this.refreshWatch(),this.watchTimer=window.setInterval(()=>{document.hidden&&this.stage!==`work`||this.refreshWatch()},Ke)):this.watch={status:`off`,summary:null,error:null,fetchedAt:0}}chooseWatchEase(){this.watchEase=null;let e=this.watch.summary;if(!this.prefs.watch_adapt||!e||Date.now()-this.watch.fetchedAt>qe)return null;let t=e.readiness.level;if(t!==`low`&&t!==`fair`)return null;this.watchEase=t;let n=e.readiness.reasons[0]??`Low readiness`;return t===`low`?`Apple Watch: ${n}. Gentler intensity and a slower on-ramp this block`:`Apple Watch: ${n}. Easing in with a slower on-ramp`}canRespondToHeart(){return this.stage===`work`&&!this.paused&&this.prefs.watch_adapt&&this.prefs.mode!==`classic`}easeForHeartRate(e,t){let n=Date.now();this.hrCalming||n-this.sessionStartMs<12e4||n-this.lastFeedbackAt<Je||n-this.lastHrEaseAt<Ye||(this.hrCalming=!0,this.lastHrEaseAt=n,this.audio.setAdaptiveSound(1,0,`slow`,-1.5),this.flashStatus(`Heart rate ${Math.round(e)} bpm, ${Math.round(t)} over resting. Settling the sound; try one slow exhale`,6500))}restoreFromHeartRate(){this.hrCalming&&(this.hrCalming=!1,this.audio.setAdaptiveSound(1,0,`build`,0),this.flashStatus(`Heart rate back near resting. Sound returning to normal`))}respondToHeartRate(){let e=this.watch.summary,t=e?.heart_rate.latest;if(!e||!t||!this.canRespondToHeart()||this.live.status===`live`)return;let n=t.at*1e3;n<=this.lastHrReadingAt||n<this.sessionStartMs||(this.lastHrReadingAt=n,e.arousal.state===`elevated`?this.easeForHeartRate(t.bpm,e.arousal.delta_bpm??0):e.arousal.state===`calm`&&this.restoreFromHeartRate())}async connectLiveHeart(){if(!this.live.supported)this.flashStatus(`Live heart rate needs Chrome or Edge on a computer with Bluetooth`,5e3);else{this.live={...this.live,status:`connecting`,error:null},this.emit();try{await this.liveHeart.pick(),this.updatePreferences({live_hr_device_id:this.liveHeart.deviceId??``}),this.flashStatus(`Live heart rate connected: ${this.live.deviceName??`monitor`}`)}catch(e){let t=e instanceof DOMException&&e.name===`NotFoundError`;this.live={...this.live,status:t?`off`:`error`,error:t?null:e instanceof Error?e.message:`Could not connect`},this.emit()}}}disconnectLiveHeart(){this.liveHeart.stop(),this.liveSamples=[],this.restoreFromHeartRate(),this.updatePreferences({live_hr_device_id:``})}async pollIphoneHeart(){if(!(this.livePollInFlight||this.live.source===`bluetooth`)&&!(document.hidden&&this.stage!==`work`)){this.livePollInFlight=!0;try{let e=await je(this.prefs.watch_bridge_url,this.watchToken,this.liveSinceS);for(let[t,n]of e.samples)t<=this.liveSinceS||(this.liveSinceS=t,this.onLiveHeartSample(n,t*1e3,`iphone`));!(e.latest!==null&&e.latest.age_s<Ge)&&this.live.source===`iphone`&&(this.live={...this.live,source:null,status:`off`,bpm:null,deviceName:null},this.emit())}catch{}finally{this.livePollInFlight=!1}}}onLiveHeartSample(e,t,n){let r=Date.now();for(n===`iphone`&&(this.live={...this.live,source:`iphone`,status:`live`,deviceName:`Watch via iPhone`,error:null}),this.liveSamples.push([Math.min(t,r),e]);this.liveSamples.length&&this.liveSamples[0][0]<r-Ve;)this.liveSamples.shift();this.live={...this.live,status:`live`,bpm:e,reference:this.liveReference(r)},this.evaluateLiveHeart(r),this.emit()}medianSince(e){let t=this.liveSamples.filter(([t])=>t>=e).map(([,e])=>e).sort((e,t)=>e-t);if(t.length<3)return null;let n=t.length>>1;return t.length%2?t[n]:(t[n-1]+t[n])/2}liveReference(e){let t=this.watch.summary,n=t?.resting_hr.today??t?.resting_hr.baseline??null;if(n)return{bpm:n,source:`watch_resting`};if(this.stage===`work`&&e-this.sessionStartMs>=18e4){let t=this.medianSince(e-12e4);t!==null&&(this.sessionFloorBpm=Math.min(this.sessionFloorBpm,t))}return Number.isFinite(this.sessionFloorBpm)&&e-this.sessionStartMs>=3e5?{bpm:this.sessionFloorBpm,source:`session_floor`}:null}evaluateLiveHeart(e){let t=this.live.reference,n=this.medianSince(e-6e4);if(!this.canRespondToHeart()||!t||n===null){this.liveElevatedSince=0,this.liveCalmSince=0;return}let r=t.source===`watch_resting`,i=n-t.bpm;this.liveElevatedSince=i>=(r?25:20)?this.liveElevatedSince||e:0,this.liveCalmSince=i<(r?12:8)?this.liveCalmSince||e:0,this.liveElevatedSince&&e-this.liveElevatedSince>=He?this.easeForHeartRate(n,i):this.liveCalmSince&&e-this.liveCalmSince>=Ue&&this.restoreFromHeartRate()}updatePreferences(e){if(this.prefs={...this.prefs,...e},this.store.savePreferences(this.prefs),e.theme!==void 0&&this.applyTheme(),this.stage===`work`||this.previewWorldId!==null){let e=this.stage===`work`?this.activeArm:null;this.applyAudioParams(e),this.previewWorldId!==null&&this.audio.setOnRampMinutes(0)}else this.stage===`break`&&(this.audio.setVolume(this.prefs.volume),e.silent_breaks!==void 0&&(this.audio.setBreakSilent(this.prefs.silent_breaks),this.updateMediaSession()));this.emit()}applyTheme(){let e=document.documentElement;this.prefs.theme===`dark`?e.dataset.theme=`dark`:this.prefs.theme===`light`?e.dataset.theme=`light`:delete e.dataset.theme}notify(e,t){if(this.prefs.notifications_enabled&&`Notification`in window&&Notification.permission===`granted`)try{new Notification(e,{body:t,silent:!0})}catch{}}updateMediaSession(){if(!(`mediaSession`in navigator))return;let e=navigator.mediaSession;if(this.stage===`ready`){e.playbackState=`none`;return}let t=this.stage===`break`?this.prefs.silent_breaks?`Silent Break`:`Break Air`:this.catalog.find(e=>e.id===this.worldId)?.name??this.worldId;try{e.metadata=new MediaMetadata({title:this.intention||(this.stage===`break`?`Guided Recovery Break`:`Deep Focus Session`),artist:`Sonoscape · ${t}`,album:`Sonoscape Focus Audio`}),e.playbackState=this.paused?`paused`:`playing`,e.setActionHandler(`play`,()=>{this.paused?this.togglePause():this.audio.resumeOutput()}),e.setActionHandler(`pause`,()=>{this.paused||this.togglePause()}),e.setActionHandler(`stop`,()=>this.endSessionNow()),e.setActionHandler(`nexttrack`,()=>{if(this.stage!==`work`)return;let e=this.catalog.filter(e=>e.category!==`break`);if(e.length<2)return;let t=e[(e.findIndex(e=>e.id===this.worldId)+1)%e.length];this.switchWorldLive(t.id)})}catch{}}},et=[{id:`deep_focus`,label:`Focus`,band:`15–16 Hz Beta`,hint:`Steady rhythmic drive & beta phase-locking for deep analytical work.`},{id:`study`,label:`Study`,band:`11–12 Hz Alpha`,hint:`Calm alpha focus with melody pulled -16 dB & speech-band masking so reading stays clear.`},{id:`creative`,label:`Create`,band:`8–9 Hz Alpha-Theta`,hint:`Looser harmonic motion and melodic blooms for open ideation.`},{id:`wind_down`,label:`Unwind`,band:`5–6 Hz Theta`,hint:`Slower theta rhythm and warmer tilt for decompression.`}],tt=[{id:`off`,label:`Off`},{id:`weak`,label:`Light`},{id:`medium`,label:`Medium`},{id:`strong`,label:`Strong`}],nt=[0,3,5,8],rt=[{id:`off`,label:`None`},{id:`rain`,label:`Rain`},{id:`brown`,label:`Brown`},{id:`vinyl`,label:`Vinyl`}],it=[{id:`auto`,label:`Match`,swatch:`conic-gradient(from 40deg, #489ea8, #de8564, #8f5c9e, #489ea8)`},{id:`coast`,label:`Coast`,swatch:`linear-gradient(135deg, #2b8a96, #de8564)`},{id:`velvet`,label:`Velvet`,swatch:`linear-gradient(135deg, #9e3d5e, #cf9455)`},{id:`ember`,label:`Amber`,swatch:`linear-gradient(135deg, #d96236, #d8a35a)`},{id:`midnight`,label:`Indigo`,swatch:`linear-gradient(135deg, #4256a8, #7b5ba6)`},{id:`aurora`,label:`Aurora`,swatch:`linear-gradient(135deg, #278087, #6e70c4)`},{id:`forest`,label:`Forest`,swatch:`linear-gradient(135deg, #35756a, #b58746)`},{id:`mono`,label:`Mono`,swatch:`linear-gradient(135deg, #6b6b73, #a8a8b0)`}],k={dub_coast:{light:{base:`#f2f1ed`,colors:[`#78abb3`,`#c99582`,`#7a92b8`,`#83b0a7`],accent:`#2c7f8c`},dark:{base:`#0d0f12`,colors:[`#184a54`,`#5c3124`,`#1d3257`,`#1a4a44`],accent:`#58c4cf`}},velvet_house:{light:{base:`#f3f1ee`,colors:[`#b88393`,`#c7a47b`,`#8e84b3`,`#ad838e`],accent:`#a63d5c`},dark:{base:`#0f0d10`,colors:[`#521d30`,`#5c3c1b`,`#2c2452`,`#472130`],accent:`#e37897`}},micro_pulse:{light:{base:`#f1f2ef`,colors:[`#7eb3ab`,`#829ec4`,`#8eb89f`,`#7fa8ba`],accent:`#247d73`},dark:{base:`#0c0f11`,colors:[`#164c46`,`#1d3861`,`#214d38`,`#184052`],accent:`#56c9b8`}},warm_synth:{light:{base:`#f3f1ec`,colors:[`#cf9276`,`#ccb07e`,`#bf8987`,`#d1a382`],accent:`#d44d27`},dark:{base:`#110e0d`,colors:[`#5e2a17`,`#573c17`,`#4d222b`,`#572f1b`],accent:`#ea6a44`}},kinetic_flow:{light:{base:`#f0f1f3`,colors:[`#839dc7`,`#7fb1c2`,`#9b8ec7`,`#82a7c2`],accent:`#2c5eb8`},dark:{base:`#0c0e13`,colors:[`#1b3469`,`#164659`,`#312361`,`#1a3d59`],accent:`#6298f5`}},orbital_glass:{light:{base:`#f1f2f3`,colors:[`#82b0b8`,`#9999c7`,`#88b3aa`,`#a494c4`],accent:`#4a63b3`},dark:{base:`#0d0e13`,colors:[`#18464f`,`#2f2e61`,`#1c4a42`,`#3a285c`],accent:`#80a3eb`}},midnight_study:{light:{base:`#f1f1f3`,colors:[`#8e99c4`,`#a394c4`,`#c7ae8b`,`#849cb8`],accent:`#4a5cad`},dark:{base:`#0d0e12`,colors:[`#232e5c`,`#3b295c`,`#543c1e`,`#1c324f`],accent:`#7f94eb`}},tape_loft:{light:{base:`#f3f1ed`,colors:[`#cc9d82`,`#c7ad82`,`#bd8f99`,`#c99b89`],accent:`#bf5a3b`},dark:{base:`#110f0e`,colors:[`#59321f`,`#543e1b`,`#4d2630`,`#542e23`],accent:`#e38562`}},kyoto_felt:{light:{base:`#f3f1ef`,colors:[`#c29d99`,`#a3b09f`,`#9ba7ba`,`#bfa999`],accent:`#9c5957`},dark:{base:`#100e0f`,colors:[`#4d2f2d`,`#2e3d2d`,`#293447`,`#47372d`],accent:`#d1948f`}},ignition_pulse:{light:{base:`#f3f1ec`,colors:[`#d48d72`,`#cfa972`,`#c4867c`,`#d49a74`],accent:`#d94a1f`},dark:{base:`#120e0c`,colors:[`#612612`,`#5c3c11`,`#52211b`,`#5c3115`],accent:`#f07043`}},cedar_guitar:{light:{base:`#f2f1ec`,colors:[`#bfa07a`,`#9eb08d`,`#ba947b`,`#b3aa83`],accent:`#9e6024`},dark:{base:`#100f0c`,colors:[`#4f3417`,`#2f4020`,`#4a2b18`,`#423a1c`],accent:`#d6974b`}},calm_horizon:{light:{base:`#f0f2f0`,colors:[`#88b0a8`,`#90aac0`,`#a3b59f`,`#84abb5`],accent:`#327569`},dark:{base:`#0c1010`,colors:[`#19423b`,`#1e384d`,`#2d422b`,`#183b45`],accent:`#66b8a8`}},rain_room:{light:{base:`#f0f1f2`,colors:[`#8aa8b8`,`#90b3b0`,`#99a3b8`,`#86aebf`],accent:`#2f708a`},dark:{base:`#0c0f12`,colors:[`#1a3c4c`,`#1c4745`,`#26324a`,`#184152`],accent:`#62adc9`}},deep_brown:{light:{base:`#f2f0ec`,colors:[`#b59a84`,`#a89286`,`#bfa890`,`#a38f80`],accent:`#8c5936`},dark:{base:`#100e0d`,colors:[`#452d1c`,`#3b271f`,`#4f3a24`,`#36251a`],accent:`#cc8f5e`}},ember_cabin:{light:{base:`#f3f0ec`,colors:[`#c98c72`,`#bf9c72`,`#ad7b73`,`#c29078`],accent:`#c4421d`},dark:{base:`#120e0c`,colors:[`#592412`,`#4f3113`,`#451b17`,`#522816`],accent:`#eb6c3f`}},break_air:{light:{base:`#f0f2ef`,colors:[`#8eb3a5`,`#8daac2`,`#a8b597`,`#86aeb5`],accent:`#357d69`},dark:{base:`#0c1010`,colors:[`#1c453a`,`#1d3952`,`#354229`,`#183d45`],accent:`#72bfa5`}}},at={coast:k.dub_coast,velvet:k.velvet_house,ember:k.warm_synth,midnight:k.midnight_study,aurora:k.orbital_glass,forest:k.calm_horizon,mono:{light:{base:`#f2f1ee`,colors:[`#b8b8be`,`#c7c6c0`,`#a8a8b0`,`#bebdb7`],accent:`#3a3a40`},dark:{base:`#0e0e10`,colors:[`#2b2b31`,`#212126`,`#33333b`,`#26262c`],accent:`#c8c7c0`}}};function A(e){let t=e.replace(`#`,``).trim(),n=t.length===3?t.split(``).map(e=>e+e).join(``):t,r=parseInt(n,16);return Number.isFinite(r)?[(r>>16&255)/255,(r>>8&255)/255,(r&255)/255]:[.3,.47,.78]}function j([e,t,n]){let r=e=>Math.max(0,Math.min(255,Math.round(e*255))).toString(16).padStart(2,`0`);return`#${r(e)}${r(t)}${r(n)}`}function ot([e,t,n]){let r=Math.max(e,t,n),i=Math.min(e,t,n),a=(r+i)*.5;if(r===i)return[0,0,a];let o=r-i,s=a>.5?o/(2-r-i):o/(r+i),c=0;return c=r===e?(t-n)/o+(t<n?6:0):r===t?(n-e)/o+2:(e-t)/o+4,[c/6*360,s,a]}function M(e,t,n){let r=(e%360+360)%360/360,i=Math.max(0,Math.min(1,t)),a=Math.max(0,Math.min(1,n));if(i===0)return[a,a,a];let o=a<.5?a*(1+i):a+i-a*i,s=2*a-o,c=e=>{let t=e;return t<0&&(t+=1),t>1&&--t,t<1/6?s+(o-s)*6*t:t<1/2?o:t<2/3?s+(o-s)*(2/3-t)*6:s};return[c(r+1/3),c(r),c(r-1/3)]}function st(e,t){let[n,r]=ot(A(e)),i=Math.max(.18,Math.min(.58,r||.36));return t?{base:j(M(n,Math.min(.18,i*.35),.06)),colors:[j(M(n,i*.88,.21)),j(M(n+28,i*.8,.23)),j(M(n-32,i*.76,.19)),j(M(n+14,i*.82,.2))],accent:j(M(n,Math.min(.75,i*1.25),.64))}:{base:j(M(n,Math.min(.1,i*.22),.945)),colors:[j(M(n,i*.62,.66)),j(M(n+26,i*.56,.69)),j(M(n-30,i*.54,.67)),j(M(n+12,i*.58,.68))],accent:j(M(n,Math.min(.74,i*1.2),.42))}}function ct(e,t,n,r){if(e===`custom`)return st(t,r);if(e!==`auto`){let t=at[e]??k.warm_synth;return r?t.dark:t.light}let i=k[n]??k.warm_synth;return r?i.dark:i.light}var lt=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,ut=`
precision mediump float;
varying vec2 vUv;

uniform vec2 uOffsetA;
uniform vec2 uOffsetB;
uniform float uBlur;
uniform float uLightLift;
uniform float uDark;
uniform vec2 uRes;
uniform vec3 uBase;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uC4;

// Ashima / Gustavson fast 2D Simplex Noise (C2 continuous, zero grid alignment)
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187,  // (3.0 - sqrt(3.0)) / 6.0
    0.366025403784439,  // 0.5 * (sqrt(3.0) - 1.0)
   -0.577350269189626,  // -1.0 + 2.0 * C.x
    0.024390243902439   // 1.0 / 41.0
  );
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

// Blur-aware smooth fBm: as uBlur rises, higher-frequency detail dissolves into a single silky gradient
float fbm(vec2 p, float oct2) {
  float v = snoise(p);
  if (oct2 > 0.005) {
    v = mix(v, v * 0.68 + 0.32 * snoise(p * 1.92 + vec2(17.3, -11.7)), oct2);
  }
  return v * 0.5 + 0.5;
}

void main() {
  float aspect = uRes.x / max(1.0, uRes.y);
  float b = clamp(uBlur, 0.0, 1.0);

  // Higher blur zooms into softer, much broader spatial wavelengths & eliminates sharp cloud edges
  float spatialScale = mix(1.02, 0.32, b);
  float oct2 = clamp(1.0 - b * 1.32, 0.0, 1.0);
  float warpA = mix(1.32, 0.52, b);
  float warpB = mix(1.22, 0.48, b);

  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * spatialScale;

  // Stage 1: broad meandering velocity field (true constant-speed arbitrary-direction drift)
  vec2 q = vec2(
    fbm(p + uOffsetA, oct2),
    fbm(p + uOffsetB + vec2(4.7, 2.3), oct2)
  );

  // Stage 2: nested liquid domain warp
  vec2 r = vec2(
    fbm(p * 1.04 + warpA * (q - 0.5) + vec2(1.9, 6.4) + uOffsetB * 0.65, oct2),
    fbm(p * 1.04 + warpA * (q - 0.5) + vec2(8.1, 3.2) - uOffsetA * 0.65, oct2)
  );

  float f = fbm(p * 0.92 + warpB * (r - 0.5), oct2);

  // Wide, dreamy transition curves when blur is high
  float lo = mix(0.20, 0.02, b);
  float hi = mix(0.82, 0.98, b);

  float blendCap = uDark > 0.5 ? 0.78 : 0.50;
  vec3 col = uBase;
  col = mix(col, uC1, smoothstep(lo, hi, f) * blendCap);
  col = mix(col, uC2, smoothstep(lo + 0.04, hi, r.x) * (blendCap * 0.72));
  col = mix(col, uC3, smoothstep(lo + 0.05, hi, r.y) * (blendCap * 0.64));
  col = mix(col, uC4, smoothstep(lo + 0.08, hi, 0.55 * q.x + 0.45 * q.y) * (blendCap * 0.52));

  // Controllable low-end light reactivity (0 = zero brightness change, 1 = expressive luminous swell)
  float centerMask = exp(-dot((vUv - 0.5) * vec2(aspect, 1.0), (vUv - 0.5) * vec2(aspect, 1.0)) * 0.95);
  if (uDark > 0.5) {
    col += col * (uLightLift * 0.42) + (col - uBase) * centerMask * (uLightLift * 0.34);
  } else {
    col = mix(col, col * 1.04 + (uC1 + uC2) * 0.04, uLightLift * 0.65);
  }

  // Soft architectural edge falloff for effortless legibility
  float vig = smoothstep(1.55, 0.20, length((vUv - 0.5) * vec2(aspect, 1.0)));
  col = mix(uBase, col, 0.66 + 0.34 * vig);

  // Micro triangular dither to eliminate 8-bit banding
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += dither * (1.2 / 255.0);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;function dt(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(e.deleteShader(r),null)):null}var ft=class{canvas;gl=null;uniforms={};rafId=null;lastTs=0;clock=0;headingA=.6;headingB=2.7;offsetA=[0,0];offsetB=[0,0];flowVel=.06;subtleLift=0;blurTarget=.72;blurSmooth=.72;speedTarget=1;speedSmooth=1;lightReactTarget=.15;lightReactSmooth=.15;activeTarget=0;activeSmooth=0;darkTarget=1;darkSmooth=1;goalSpeed=1;curBase=[.06,.06,.07];curC=[[.37,.16,.09],[.34,.24,.09],[.3,.13,.17],[.34,.18,.11]];tgtBase=[...this.curBase];tgtC=[[...this.curC[0]],[...this.curC[1]],[...this.curC[2]],[...this.curC[3]]];snappedInitial=!1;reducedMotion=!1;viewW=1280;viewH=720;bands={bass:0,kick:0,mid:0,level:0};sampleAudio;constructor(e,t){this.canvas=e,this.sampleAudio=t,this.reducedMotion=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,this.viewW=window.innerWidth||1280,this.viewH=window.innerHeight||720,this.initWebGL(),window.addEventListener(`resize`,()=>{this.viewW=window.innerWidth||1280,this.viewH=window.innerHeight||720},{passive:!0}),document.addEventListener(`visibilitychange`,()=>{document.hidden?this.stop():(this.lastTs=performance.now(),this.start())})}isActive(){return this.gl!==null}initWebGL(){let e=this.canvas.getContext(`webgl`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:`low-power`,preserveDrawingBuffer:!1});if(!e)return;let t=dt(e,e.VERTEX_SHADER,lt),n=dt(e,e.FRAGMENT_SHADER,ut);if(!t||!n)return;let r=e.createProgram();if(!r)return;if(e.attachShader(r,t),e.attachShader(r,n),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS)){e.deleteProgram(r);return}e.useProgram(r);let i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);let a=e.getAttribLocation(r,`aPos`);e.enableVertexAttribArray(a),e.vertexAttribPointer(a,2,e.FLOAT,!1,0,0);for(let t of[`uOffsetA`,`uOffsetB`,`uBlur`,`uLightLift`,`uDark`,`uRes`,`uBase`,`uC1`,`uC2`,`uC3`,`uC4`])this.uniforms[t]=e.getUniformLocation(r,t);this.canvas.width=288,this.canvas.height=162,e.viewport(0,0,288,162),this.gl=e}setState(e){this.tgtBase=A(e.palette.base),this.tgtC=[A(e.palette.colors[0]),A(e.palette.colors[1]),A(e.palette.colors[2]),A(e.palette.colors[3])],this.darkTarget=+!!e.dark,this.activeTarget=+!!e.playing,this.blurTarget=Math.max(0,Math.min(1,e.blur)),this.speedTarget=Math.max(0,Math.min(2,e.speed)),this.lightReactTarget=Math.max(0,Math.min(1,e.lightReact)),this.goalSpeed=e.goal===`deep_focus`?1.05:e.goal===`creative`?1.15:e.goal===`wind_down`?.72:.92,this.snappedInitial||(this.snappedInitial=!0,this.curBase=[...this.tgtBase],this.curC=[[...this.tgtC[0]],[...this.tgtC[1]],[...this.tgtC[2]],[...this.tgtC[3]]],this.darkSmooth=this.darkTarget,this.activeSmooth=this.activeTarget,this.blurSmooth=this.blurTarget,this.speedSmooth=this.speedTarget,this.lightReactSmooth=this.lightReactTarget)}start(){if(!this.gl||this.rafId!==null||document.hidden)return;this.lastTs=performance.now();let e=t=>{this.rafId=window.requestAnimationFrame(e);let n=Math.min(.05,Math.max(.001,(t-this.lastTs)/1e3));this.lastTs=t,this.renderFrame(n)};this.rafId=window.requestAnimationFrame(e)}stop(){this.rafId!==null&&(window.cancelAnimationFrame(this.rafId),this.rafId=null)}renderFrame(e){let t=this.gl;if(!t)return;this.sampleAudio(this.bands,this.activeTarget>.5);let n=1-Math.exp(-e*1.35);for(let e=0;e<3;e+=1){this.curBase[e]+=(this.tgtBase[e]-this.curBase[e])*n;for(let t=0;t<4;t+=1)this.curC[t][e]+=(this.tgtC[t][e]-this.curC[t][e])*n}if(this.darkSmooth+=(this.darkTarget-this.darkSmooth)*(1-Math.exp(-e*2.8)),this.activeSmooth+=(this.activeTarget-this.activeSmooth)*(1-Math.exp(-e*2)),this.blurSmooth+=(this.blurTarget-this.blurSmooth)*(1-Math.exp(-e*5)),this.speedSmooth+=(this.speedTarget-this.speedSmooth)*(1-Math.exp(-e*5)),this.lightReactSmooth+=(this.lightReactTarget-this.lightReactSmooth)*(1-Math.exp(-e*5)),!this.reducedMotion){this.clock+=e;let t=(.028+.014*this.activeSmooth)*this.goalSpeed*this.speedSmooth*(1+this.bands.bass*.7+this.bands.kick*2.85),n=t>this.flowVel?1-Math.exp(-e*12):1-Math.exp(-e*3);this.flowVel+=(t-this.flowVel)*n,this.headingA+=e*(.085+.055*Math.sin(this.clock*.13)+.03*Math.cos(this.clock*.07)),this.headingB-=e*(.072+.048*Math.cos(this.clock*.11+1.4)+.025*Math.sin(this.clock*.06));let r=e*this.flowVel;this.offsetA[0]+=Math.cos(this.headingA)*r,this.offsetA[1]+=Math.sin(this.headingA)*r,this.offsetB[0]+=Math.cos(this.headingB)*r*.86,this.offsetB[1]+=Math.sin(this.headingB)*r*.86;let i=Math.min(1,this.bands.bass*.45+this.bands.kick*.75),a=i>this.subtleLift?1-Math.exp(-e*10):1-Math.exp(-e*3.5);this.subtleLift+=(i-this.subtleLift)*a}let r=this.uniforms;t.uniform2f(r.uOffsetA,this.offsetA[0],this.offsetA[1]),t.uniform2f(r.uOffsetB,this.offsetB[0],this.offsetB[1]),t.uniform1f(r.uBlur,this.blurSmooth),t.uniform1f(r.uLightLift,this.reducedMotion?0:this.subtleLift*this.lightReactSmooth),t.uniform1f(r.uDark,this.darkSmooth),t.uniform2f(r.uRes,this.viewW,this.viewH),t.uniform3f(r.uBase,this.curBase[0],this.curBase[1],this.curBase[2]),t.uniform3f(r.uC1,this.curC[0][0],this.curC[0][1],this.curC[0][2]),t.uniform3f(r.uC2,this.curC[1][0],this.curC[1][1],this.curC[1][2]),t.uniform3f(r.uC3,this.curC[2][0],this.curC[2][1],this.curC[2][2]),t.uniform3f(r.uC4,this.curC[3][0],this.curC[3][1],this.curC[3][2]),t.drawArrays(t.TRIANGLE_STRIP,0,4)}},pt=[{id:`all`,label:`All`},{id:`house`,label:`House`},{id:`synth`,label:`Synth`},{id:`keys`,label:`Keys`},{id:`acoustic`,label:`Acoustic`},{id:`ambient`,label:`Ambient`}],mt={dub_coast:`house`,velvet_house:`house`,micro_pulse:`house`,warm_synth:`synth`,kinetic_flow:`synth`,orbital_glass:`synth`,midnight_study:`keys`,tape_loft:`keys`,kyoto_felt:`keys`,ignition_pulse:`acoustic`,cedar_guitar:`acoustic`,calm_horizon:`acoustic`,rain_room:`ambient`,deep_brown:`ambient`,ember_cabin:`ambient`},ht={dub_coast:`Deep dub · 122 BPM`,velvet_house:`Rhodes house · 120 BPM`,micro_pulse:`Microhouse · 124 BPM`,warm_synth:`Analog pad · 70 BPM`,kinetic_flow:`Electronica · 112 BPM`,orbital_glass:`Glass & synth · 68 BPM`,midnight_study:`Felt Rhodes · 80 BPM`,tape_loft:`Lo-fi keys · 75 BPM`,kyoto_felt:`Felt piano · 72 BPM`,ignition_pulse:`Marimba · 80 BPM`,cedar_guitar:`Acoustic guitar · 78 BPM`,calm_horizon:`Bowed cello`,rain_room:`Window rain`,deep_brown:`Velvet noise`,ember_cabin:`Hearth fire`},gt={deep_focus:`15.5 Hz`,study:`11.2 Hz`,creative:`8.6 Hz`,wind_down:`6.2 Hz`},N={off:0,weak:35,medium:65,strong:100},_t=82,vt=2*Math.PI*_t;function yt(e){let t=Math.max(1,e.breakTotalSeconds);return vt*(1-Math.max(0,Math.min(1,e.breakRemainingExact/t)))}var P=new $e,F=null,I=`all`,L=!0,bt=`ready`,xt=!1,St=!1,R=``,Ct=[!1,!1,!1],z=null,B=!1,V=!1,wt=``,Tt=``,Et=0,Dt=``,Ot=``,kt=null,At=``,jt=``,Mt=``,H=document.getElementById(`deck-root`),U=document.getElementById(`drawer-root`),Nt=document.getElementById(`modal-root`),Pt=document.getElementById(`toast-root`),Ft=document.getElementById(`break-root`),It=document.getElementById(`status-led`),Lt=document.getElementById(`mix-active-dot`),Rt=document.getElementById(`parking-count`),W=document.getElementById(`ambient-bg`),zt=document.getElementById(`ambient-canvas`),Bt=window.matchMedia(`(prefers-color-scheme: dark)`),Vt=new ft(zt,(e,t)=>P.audio.sampleAudioBands(e,t));Vt.isActive()&&(W.dataset.webgl=`1`,Vt.start());function Ht(e){return e===`dark`||e===`system`&&Bt.matches}var Ut=``,Wt=``;function G(e,t){let n=e.stage===`break`?`break_air`:e.worldId||`warm_synth`,r=e.stage===`break`||Ht(e.prefs.theme),i=t?.customHex?`custom`:e.prefs.bg_palette,a=t?.customHex??e.prefs.bg_custom_color,o=t?.blur??e.prefs.bg_blur,s=t?.speed??e.prefs.bg_speed,c=t?.lightReact??e.prefs.bg_light_react,l=(e.stage===`work`||e.stage===`break`)&&!e.paused,u=`${n}|${r}|${i}|${a}|${o}|${s}|${c}|${l}|${e.prefs.mental_goal}`;if(u===Ut)return;Ut=u;let d=ct(i,a,n,r),f=`${d.accent}|${d.colors.join(`,`)}`;if(f!==Wt){Wt=f;let e=document.documentElement.style;e.setProperty(`--bg-1`,d.colors[0]),e.setProperty(`--bg-2`,d.colors[1]),e.setProperty(`--bg-3`,d.colors[2]),e.setProperty(`--bg-4`,d.colors[3]),e.setProperty(`--bg-accent`,d.accent)}Vt.setState({palette:d,dark:r,playing:l,goal:e.prefs.mental_goal,blur:o,speed:s,lightReact:c})}Bt.addEventListener(`change`,()=>{G(P.snapshot())});function K(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function q(e){let t=Math.max(0,Math.floor(e)),n=Math.floor(t/3600),r=Math.floor(t%3600/60),i=t%60;return n>0?`${n}:${String(r).padStart(2,`0`)}:${String(i).padStart(2,`0`)}`:`${String(r).padStart(2,`0`)}:${String(i).padStart(2,`0`)}`}function Gt(e){if(e<60)return`${e}m`;let t=Math.floor(e/60),n=e%60;return n===0?`${t}h`:`${t}h ${n}m`}function Kt(e){let t=Math.max(0,Math.round(e));return t%60==0?Gt(Math.round(t/60)):q(t)}function qt(e){let t=e.trim().toLowerCase();if(!t||t===`0`||t===`0:00`||t===`00:00`||t===`flow`||t===`off`||t===`none`||t===`inf`||t===`∞`)return{kind:`flow`};if(/^\d{1,3}:\d{1,2}(:\d{1,2})?$/.test(t)){let e=t.split(`:`).map(e=>Number(e));if(e.some(e=>!Number.isFinite(e)))return null;let n=e.length===3?e[0]*3600+e[1]*60+e[2]:e[0]*60+e[1];return n<=0?{kind:`flow`}:{kind:`seconds`,seconds:n}}if(/[hms]/.test(t)){let e=/(\d+(?:\.\d+)?)\s*([hms])/g,n=0,r=!1,i=t;for(let a of t.matchAll(e)){r=!0;let e=Number(a[1]),t=a[2];if(!Number.isFinite(e))return null;n+=t===`h`?e*3600:t===`m`?e*60:e,i=i.replace(a[0],``)}return r&&i.replace(/[\s,]+/g,``)===``?n<=0?{kind:`flow`}:{kind:`seconds`,seconds:Math.round(n)}:null}if(/^\d+(?:\.\d+)?$/.test(t)){let e=Number(t);return Number.isFinite(e)?e<=0?{kind:`flow`}:{kind:`seconds`,seconds:Math.round(e*60)}:null}return null}function Jt(e,t,n,r){let i=qt(e),a=i&&i.kind===`seconds`?i.seconds:n,o=Math.max(r?0:60,Math.min(43200,a+t));return o===0?`00:00`:q(o)}function J(e,t){return e.catalog.find(e=>e.id===t)?.name??t}function Yt(e){let t=J(e,e.worldId).toUpperCase();if(e.loadingWorldId)return`LOADING · ${J(e,e.loadingWorldId).toUpperCase()} · ${e.loadingPct}%`;if(e.stage===`ready`){let n=gt[e.prefs.mental_goal];return`STANDBY · ${t} · ${e.prefs.focus_intensity===`off`?`STEADY`:`${n} ${e.prefs.mental_goal===`deep_focus`?`BETA`:e.prefs.mental_goal===`study`?`ALPHA`:e.prefs.mental_goal===`creative`?`ALPHA-THETA`:`THETA`}`}`}if(e.paused)return`PAUSED · ${t}`;if(e.earRestActive)return`EAR REST · ${q(e.earRestRemainingSeconds)} LEFT`;if(e.blindedArm?.blinded&&!e.tuningOverridden)return`A/B CALIBRATION · ${t}`;let n=e.telemetry;if(n.onRampActive&&n.targetHz>0)return`RAMPING ${n.currentHz.toFixed(1)} → ${n.targetHz.toFixed(1)} HZ · ${q(n.onRampRemainingSecs)}`;if(n.currentHz>.2){let e=n.currentHz>=13?`BETA`:n.currentHz>=9.5?`ALPHA`:n.currentHz>=7.5?`ALPHA-THETA`:`THETA`;return`${n.currentHz.toFixed(1)} HZ ${e} · ${t}`}return`STEADY BED · ${t}`}function Xt(e){let t=e.insights.proof;if(e.prefs.personal_tuning)return e.blindedArm?.blinded&&!e.tuningOverridden?`AUTO · LEARNING ${t.scored_blocks}/${t.abba_target}`:t.scored_blocks<t.abba_target?`AUTO · ${t.scored_blocks}/${t.abba_target} BLOCKS`:t.best_arm_label?`AUTO · ${t.best_arm_label.toUpperCase()}`:`AUTO · ACTIVE`;let n=N[e.prefs.focus_intensity];if(n===0)return`0% · OFF`;let r=e.telemetry;if(e.stage===`work`&&!e.paused){if(r.onRampActive&&r.targetHz>0)return`${n}% · ${r.currentHz.toFixed(1)} → ${r.targetHz.toFixed(1)} HZ`;if(r.currentHz>.2)return`${n}% · ${r.currentHz.toFixed(1)} HZ`}return`${n}% · ${gt[e.prefs.mental_goal].toUpperCase()}`}function Zt(e){return e.prefs.personal_tuning?58:N[e.prefs.focus_intensity]}function Y(e){return e.stage===`work`?e.remainingSeconds===null?e.elapsedSeconds:e.remainingSeconds:e.prefs.mode===`classic`&&e.plannedSeconds!==null?e.plannedSeconds:0}function Qt(e,t){return e?ht[e.id]??(e.bpm>0?`${Math.round(e.bpm)} BPM`:`Ambient`):ht[t]??`Ambient`}function $t(e){return e.stage===`work`||e.loadingWorldId!==null||!L}function en(e,t,n,r,i){return n?`<span class="cell-pct num" data-cell-pct="${K(r)}">${i}%</span>`:t?`<span class="eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>`:e?`<span class="cell-dot" aria-hidden="true"></span>`:``}function tn(e,t){let n=Qt(t,e.worldId);return e.loadingWorldId===e.worldId?`Loading · ${n}`:e.stage===`work`?`${e.paused?`Paused`:`Playing`} · ${n}`:n}function nn(e){return e.loadingWorldId===e.worldId?`<span class="cell-pct num" id="world-now-pct">${e.loadingPct}%</span>`:e.stage===`work`&&!e.paused?`<span class="eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>`:`<span class="cell-dot" aria-hidden="true"></span>`}function rn(e){let t=e.catalog.filter(e=>e.category!==`break`),n=t.find(t=>t.id===e.worldId)??e.catalog.find(t=>t.id===e.worldId),r=n?.name??J(e,e.worldId),i=$t(e),a=e.prefs.mode===`classic`?e.plannedSeconds:null,o=a===null||a===1500||a===2700||a===3600,s=e.stage===`work`&&!e.paused,c=e.loadingWorldId!==null,l=e.calendar,u=l.suggested_fit_minutes,d=s?`<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="3.5" height="12" rx="0.5"/><rect x="10.5" y="3" width="3.5" height="12" rx="0.5"/></svg>`:`<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M5 3.2v11.6L14.6 9 5 3.2z"/></svg>`;return`
    <section class="deck" aria-label="Focus audio player">
      <div class="deck-head">
        <div class="readout">
          <div class="clock-slot">
            ${B?`<input
                    type="text"
                    class="clock clock-input num"
                    id="deck-clock-input"
                    value="${K(wt)}"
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
                    aria-label="Session timer ${q(Y(e))} — click to edit"
                  ><span id="deck-clock-text">${q(Y(e))}</span><span class="clock-edit-cue" aria-hidden="true">edit</span></button>`}
          </div>
          <div class="telemetry-line" id="deck-telemetry">${K(B?`ENTER TO SET · ↑↓ ±1M · E.G. 35, 12:30, 1H30M, FLOW`:Yt(e))}</div>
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
            aria-label="${s?`Pause focus audio`:`Play focus audio`}"
            title="${s?`Pause (Space)`:`Start focus audio`}"
            ${c?`disabled`:``}
          >
            ${d}
          </button>
        </div>
      </div>

      <div class="meta-strip">
        <input
          type="text"
          class="ghost-input"
          id="deck-intention"
          placeholder="Working on..."
          value="${K(R)}"
          maxlength="120"
          aria-label="Current focus intention"
        />

        <div class="duration-tabs" role="group" aria-label="Session length">
          <button type="button" class="dur-tab" data-dur="flow" aria-pressed="${a===null}">Flow</button>
          <button type="button" class="dur-tab num" data-dur="25" aria-pressed="${a===1500}">25m</button>
          <button type="button" class="dur-tab num" data-dur="45" aria-pressed="${a===2700}">45m</button>
          <button type="button" class="dur-tab num" data-dur="60" aria-pressed="${a===3600}">60m</button>
          ${!o&&a!==null?`<button type="button" class="dur-tab num" id="dur-custom-btn" aria-pressed="true" title="Click to edit custom duration">${K(Kt(a))}</button>`:``}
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

      ${l.enabled&&(l.in_event_now||l.next_event)?`<div class="context-line">
              <span>${l.in_event_now?`Now: ${K(l.in_event_now)}`:`Next: ${K(l.next_event.summary)} at ${K(l.next_event.start_label)} (${l.next_event.minutes_until}m)`}</span>
              ${u?`<button type="button" class="text-action" id="fit-cal-btn">Fit ${u}m</button>`:``}
            </div>`:e.resumeNote&&e.stage===`ready`?`<div class="context-line">
                <span>Next step: ${K(e.resumeNote)}</span>
                <div style="display:flex;gap:10px">
                  <button type="button" class="text-action" id="use-resume-btn">Use</button>
                  <button type="button" class="text-action" id="clear-resume-btn">Clear</button>
                </div>
              </div>`:``}

      <div class="world-picker ${i?`has-now-bar`:``} ${L?`is-expanded`:`is-collapsed`}" id="world-picker">
        <button
          type="button"
          class="world-now-bar ${s?`is-playing`:``} ${e.stage===`work`&&e.paused?`is-paused`:``} ${L?`is-expanded`:``}"
          id="world-now-bar"
          ${i?``:`hidden`}
          aria-expanded="${L}"
          aria-controls="world-picker-panel"
          aria-label="${K(r)} — ${L?`hide soundscapes`:`switch soundscape`}"
        >
          <span class="world-now-main">
            <span class="world-now-ind" id="world-now-ind">${nn(e)}</span>
            <span class="world-now-copy">
              <span class="world-now-title-row">
                <span class="world-now-name" id="world-now-name">${K(r)}</span>
                <span class="cell-tag" id="world-now-tag" ${n?.category===`house`?``:`hidden`}>HOUSE</span>
              </span>
              <span class="world-now-sub" id="world-now-sub">${K(tn(e,n))}</span>
            </span>
          </span>
          <span class="world-now-action">
            <span id="world-now-action-label">${L?`Hide`:`Switch`}</span>
            <svg class="world-now-chevron" width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3 5.25L7 9.25L11 5.25" stroke="currentColor" stroke-width="1.45" stroke-linecap="square" />
            </svg>
          </span>
        </button>

        <div
          class="world-picker-panel"
          id="world-picker-panel"
          aria-hidden="${!L}"
          ${L?``:`inert`}
        >
          <div class="world-picker-inner">
            <div class="filter-strip" role="tablist" aria-label="Soundscape category">
              ${pt.map(e=>{let n=e.id===`all`?t.length:t.filter(t=>(t.category===`house`?`house`:mt[t.id]??`synth`)===e.id).length;return`<button type="button" class="filter-tab" role="tab" data-filter="${e.id}" aria-selected="${I===e.id}"><span>${e.label}</span><span class="filter-count num">${n}</span></button>`}).join(``)}
            </div>

            <div class="matrix" role="radiogroup" aria-label="Soundscapes">
              ${t.filter(e=>I===`all`||(e.category===`house`?`house`:mt[e.id]??`synth`)===I).map(t=>an(t,e)).join(``)}
            </div>
          </div>
        </div>
      </div>

      <div class="console-strip">
        <div class="mode-tabs" role="group" aria-label="Focus mode">
          ${et.map(t=>`
              <button type="button" class="mode-tab" data-goal="${t.id}" aria-pressed="${e.prefs.mental_goal===t.id}">
                <strong>${t.label}</strong>
                <span>${gt[t.id]}</span>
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
          <span class="osc-bar" aria-hidden="true"><i id="deck-osc-fill" class="${e.prefs.personal_tuning?`is-auto`:``}" style="width:${Zt(e)}%"></i></span>
          <span class="osc-readout num" id="deck-osc-val">${K(Xt(e))}</span>
        </div>

        <div class="osc-controls">
          <div class="osc-levels ${e.prefs.personal_tuning?`is-auto-managed`:``}" role="group" aria-label="Oscillation amount">
            ${tt.map(t=>`<button type="button" class="osc-lvl" data-deck-pulse="${t.id}" aria-pressed="${!e.prefs.personal_tuning&&e.prefs.focus_intensity===t.id}" title="${e.prefs.personal_tuning?`Switch to manual ${t.label} (${N[t.id]}%)`:`${t.label} (${N[t.id]}%)`}">${t.label}</button>`).join(``)}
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
              <label><input type="checkbox" data-pf="0" ${Ct[0]?`checked`:``} /> Phone away</label>
              <label><input type="checkbox" data-pf="1" ${Ct[1]?`checked`:``} /> Muted</label>
              <label><input type="checkbox" data-pf="2" ${Ct[2]?`checked`:``} /> Water</label>
            </div>`:``}
    </section>
  `}function an(e,t){let n=t.worldId===e.id,r=n&&t.stage===`work`&&!t.paused,i=t.loadingWorldId===e.id,a=Qt(e,e.id);return`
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
          ${en(n,r,i,e.id,t.loadingPct)}
        </span>
      </div>
      <div class="cell-foot">
        <span class="cell-sub">${K(a)}</span>
        ${e.category===`house`?`<span class="cell-tag">HOUSE</span>`:``}
      </div>
    </button>
  `}function on(e){let t=e.prefs,n=!(!e.blindedArm?.blinded||e.tuningOverridden),r=Math.min(100,Math.round(e.earLoadMinutes/50*100));return`
    <div>
      <div class="sec-head">
        <span class="sec-label">Neural Pulse</span>
        <span class="subtle mono" style="font-size:10.5px">${K((et.find(e=>e.id===t.mental_goal)??et[0]).band)}</span>
      </div>
      ${t.personal_tuning?`<div class="srow" style="padding-top:0">
              <div class="srow-text">
                <strong>${n?`Auto-Learn calibrating`:`Auto-Learn active`}</strong>
                <span>${n?`Oscillation depth hidden during this block to measure objective focus lift.`:`Sonoscape adapts focus oscillations automatically across sessions.`}</span>
              </div>
              <button type="button" class="flat-btn" id="override-ab-btn">Undo Auto</button>
            </div>`:`<div class="hseg">
              ${tt.map(e=>`<button type="button" data-pulse="${e.id}" aria-pressed="${t.focus_intensity===e.id}">${e.label}</button>`).join(``)}
            </div>`}
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">ISO Warm-Up Ramp</span>
        <span class="subtle" style="font-size:11.5px">Alpha → target band</span>
      </div>
      <div class="hseg">
        ${nt.map(e=>`<button type="button" data-warmup="${e}" aria-pressed="${t.on_ramp_minutes===e}">${e===0?`Instant`:`${e}m`}</button>`).join(``)}
      </div>
    </div>

    <div>
      <div class="sec-head">
        <span class="sec-label">Background Layer</span>
        <span class="subtle num" id="mix-underlay-val" style="font-size:11.5px">${t.underlay_style===`off`?`Off`:`${Math.round(t.underlay_level*100)}%`}</span>
      </div>
      <div class="hseg">
        ${rt.map(e=>`<button type="button" data-underlay="${e.id}" aria-pressed="${t.underlay_style===e.id}">${e.label}</button>`).join(``)}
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
  `}function sn(e){let{today:t,insights:n}=e,r=Math.max(30,...n.days.map(e=>e.focused_minutes)),i=n.proof,a=n.rhythm;return`
    <div class="stat-strip">
      <div class="stat-cell"><span class="stat-num num">${Gt(t.focusedMinutes)}</span><span class="stat-lbl">Today</span></div>
      <div class="stat-cell"><span class="stat-num num">${t.completedBlocks}</span><span class="stat-lbl">Blocks</span></div>
      <div class="stat-cell"><span class="stat-num num">${t.breaksTaken}</span><span class="stat-lbl">Breaks</span></div>
      <div class="stat-cell"><span class="stat-num num">${Gt(n.week_focused_minutes)}</span><span class="stat-lbl">7-day</span></div>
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
                      <strong>${K(t.intention||J(e,t.world))}</strong>
                      <div class="subtle" style="font-size:11.5px">${n} · ${K(J(e,t.world))}${t.rating?` · ${t.rating}`:``}</div>
                    </div>
                    <span class="num">${Gt(Math.max(1,Math.round(t.focused_seconds/60)))}</span>
                  </div>
                `}).join(``)}
          </div>`:``}

    <div style="border-top:1px solid var(--rule);padding-top:14px;display:grid;gap:10px">
      <span class="sec-label">Export Local Data</span>
      <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-2);cursor:pointer">
        <input type="checkbox" id="exp-int-cb" ${St?`checked`:``} />
        <span>Include intention text in JSON</span>
      </label>
      <div style="display:flex;gap:8px">
        <button type="button" class="flat-btn" id="exp-json-btn">Export JSON</button>
        <button type="button" class="flat-btn" id="exp-csv-btn">Export CSV</button>
      </div>
    </div>
  `}function cn(e){return`
    <form id="parking-form" style="display:flex;gap:8px">
      <input type="text" class="flat-input" id="parking-input" placeholder="Jot a quick note (Enter)..." maxlength="160" autofocus />
      <button type="submit" class="flat-btn is-solid">Add</button>
    </form>

    <div>
      ${e.parking.length===0?`<p class="muted" style="font-size:12.5px">Press <span class="mono">J</span> anytime while focusing to jot quick notes here and keep working.</p>`:e.parking.map(e=>`
                  <div class="mini-list-row">
                    <label style="display:flex;align-items:center;gap:9px;flex:1;min-width:0;cursor:pointer;${e.done?`text-decoration:line-through;opacity:0.5`:``}">
                      <input type="checkbox" data-toggle-park="${e.id}" ${e.done?`checked`:``} />
                      <span style="overflow:hidden;text-overflow:ellipsis">${K(e.text)}</span>
                    </label>
                    <button type="button" class="text-action" data-del-park="${e.id}" aria-label="Delete">×</button>
                  </div>
                `).join(``)}
    </div>
  `}var ln={unknown:`No data yet`,calibrating:`Learning your baseline`,low:`Low: easing sessions`,fair:`Fair: slower on-ramp`,steady:`Steady`,good:`Good`};function un(e){let t=Math.max(0,Math.round((Date.now()-e)/6e4));if(t<1)return`just now`;if(t<90)return`${t} min ago`;let n=t/60;return n<36?`${Math.round(n)} h ago`:`${Math.round(n/24)} d ago`}function dn(e){let t=e.watch,n=t.summary,r=n?.last_ingest_at?` · iPhone last synced ${un(n.last_ingest_at*1e3)}`:` · waiting for the first iPhone sync`;return`Bridge checked ${un(t.fetchedAt)}${r}`}function fn(e){let t=e.watch.summary?.heart_rate.latest;return t?`${Math.round(t.age_min)}m`:``}function pn(e){let t=e.watch.summary;if(!t)return null;let n=t.heart_rate.latest;return[t.readiness.level,t.readiness.reasons,t.sleep.last_night_h,t.hrv.today===null?null:Math.round(t.hrv.today),t.resting_hr.today===null?null:Math.round(t.resting_hr.today),n?Math.round(n.bpm):null]}function mn(e){let t=e.watch.live,n=e.watch;if(t.status===`live`||t.status===`reconnecting`){let e=t.reference,n=e?`vs resting ${Math.round(e.bpm)}${e.source===`session_floor`?` (this session)`:``}`:`learning your resting rate`;return`
      <div class="srow" style="padding-top:0">
        <div class="srow-text">
          <strong>${t.status===`reconnecting`?`Reconnecting to`:`Live from`} ${K(t.deviceName??`heart-rate monitor`)}</strong>
          <span><span class="num" id="live-hr-bpm">${t.bpm===null?`-`:Math.round(t.bpm)}</span> bpm · ${n}</span>
        </div>
        ${t.source===`bluetooth`?`<button type="button" class="text-action" id="live-hr-disconnect-btn">Disconnect</button>`:``}
      </div>`}let r=t.supported?`<button type="button" class="${n.configured?`text-action`:`flat-btn`}" id="live-hr-connect-btn" ${t.status===`connecting`?`disabled`:``}>${t.status===`connecting`?`Connecting...`:`Bluetooth instead`}</button>`:``;return`
    <div class="srow" style="padding-top:0">
      <div class="srow-text"><strong>Live heart rate</strong>${t.error?`<span style="color:var(--danger)">${K(t.error)}</span>`:n.configured?`<span>Waiting for your iPhone: start a recording in Sensor Logger with Heart Rate on</span>`:`<span>Connect your iPhone bridge below, then start a recording in Sensor Logger</span>`}</div>
      ${r}
    </div>`}function hn(e){let t=e.watch,n=e.prefs,r=`<div class="sec-head"><span class="sec-label">Apple Watch</span></div>${mn(e)}`,i=`
      <div class="srow">
        <div class="srow-text"><strong>Adapt sessions to watch data</strong><span>Low readiness eases intensity; a clearly raised heart rate settles Flow sound</span></div>
        <label class="toggle"><input type="checkbox" data-pbool="watch_adapt" ${n.watch_adapt?`checked`:``} /><span></span></label>
      </div>`;if(!t.configured)return`
      <div>
        ${r}
        ${t.live.status===`live`||t.live.status===`reconnecting`?i:``}
        <div class="srow is-stacked">
          <div class="srow-text">
            <strong>Connect your iPhone bridge</strong>
            <span>Live heart rate, sleep and HRV from your iPhone over your own Tailscale network</span>
          </div>
          <input type="url" class="flat-input" id="watch-url" placeholder="https://your-pc.your-tailnet.ts.net:8443" value="${K(n.watch_bridge_url)}" autocomplete="off" spellcheck="false" />
          <input type="password" class="flat-input" id="watch-token" placeholder="Bridge token" autocomplete="off" spellcheck="false" />
          <div style="display:flex;justify-content:flex-end">
            <button type="button" class="flat-btn is-solid" id="watch-connect-btn">Connect</button>
          </div>
        </div>
      </div>`;let a=t.summary,o=t.status===`error`?`<span style="color:var(--danger, #d0605e)">${K(t.error??`Bridge error`)}</span>`:t.status===`checking`&&!a?`<span>Checking the bridge...</span>`:`<span id="watch-checked">${K(dn(e))}</span>`,s=a?.heart_rate.latest,c=(e,t)=>`<div style="display:grid;gap:2px"><span class="subtle" style="font-size:11px">${e}</span><strong class="num" style="font-size:13px;font-weight:520">${t}</strong></div>`,l=a?`
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding-top:4px">
        ${c(`Sleep`,a.sleep.last_night_h===null?`-`:`${a.sleep.last_night_h.toFixed(1)} h`)}
        ${c(`HRV`,a.hrv.today===null?`-`:`${Math.round(a.hrv.today)} ms`)}
        ${c(`Resting HR`,a.resting_hr.today===null?`-`:`${Math.round(a.resting_hr.today)}`)}
        ${c(`Heart rate`,s?`${Math.round(s.bpm)} <span class="subtle" id="watch-hr-age" style="font-size:11px">${fn(e)}</span>`:`-`)}
      </div>`:``,u=a?.readiness.reasons.length?`<span>${a.readiness.reasons.map(K).join(` · `)}</span>`:``;return`
    <div>
      ${r}
      <div class="srow" style="padding-top:0">
        <div class="srow-text">
          <strong>Readiness: ${K(ln[a?.readiness.level??`unknown`]??`Unknown`)}</strong>
          ${u}
          ${o}
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <button type="button" class="flat-btn" id="watch-refresh-btn">Refresh</button>
          <button type="button" class="text-action" id="watch-disconnect-btn">Disconnect</button>
        </div>
      </div>
      ${l}
      ${i}
    </div>`}function gn(e){let t=e.prefs,n=e.calendar,r=t.asrs_answers??[-1,-1,-1,-1,-1,-1];return`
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
      <details class="flat-details" id="asrs-details" ${xt?`open`:``}>
        <summary>
          <span>WHO ASRS-6 focus profile</span>
          <span class="subtle" style="font-size:11.5px">${t.asrs_answers?`Saved`:`Optional`}</span>
        </summary>
        <div style="display:grid;gap:12px;padding-top:12px">
          ${se.map((e,t)=>`
              <div style="display:grid;gap:6px">
                <span style="font-size:12px;color:var(--ink-2)">${t+1}. ${K(e)}</span>
                <div class="hseg">
                  ${ce.map((e,n)=>`<button type="button" style="font-size:10.5px;padding:0 3px" data-asrs-q="${t}" data-asrs-v="${n}" aria-pressed="${r[t]===n}">${e.split(` `)[0]}</button>`).join(``)}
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

    ${hn(e)}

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
          <span>${t.bg_palette===`auto`?`Matches the active soundscape and reacts to low-end playback`:t.bg_palette===`custom`?`Custom tint (${t.bg_custom_color.toUpperCase()}) · low-end reactive`:`${it.find(e=>e.id===t.bg_palette)?.label??t.bg_palette} palette · low-end reactive`}</span>
        </div>
        <div class="palette-grid" role="radiogroup" aria-label="Background color palette">
          ${it.map(e=>`
              <button type="button" class="palette-chip" data-bg-palette="${e.id}" role="radio" aria-checked="${t.bg_palette===e.id}">
                <span class="palette-swatch" style="background:${e.swatch}"></span>
                <span>${e.label}</span>
              </button>
            `).join(``)}
          <label class="palette-chip palette-custom ${t.bg_palette===`custom`?`is-checked`:``}" title="Pick any custom background color">
            <span class="palette-swatch" id="bg-custom-swatch" style="background:${K(t.bg_custom_color)}"></span>
            <span>Custom</span>
            <input type="color" id="bg-custom-input" value="${K(t.bg_custom_color)}" aria-label="Custom background color" />
          </label>
        </div>
      </div>
      <div class="srow is-stacked">
        <div class="sec-head" style="margin:0">
          <strong style="font-size:13px;font-weight:520">Background blur</strong>
          <span class="subtle num" id="bg-blur-val" style="font-size:11.5px">${Math.round(t.bg_blur*100)}%</span>
        </div>
        <input
          type="range"
          class="fader"
          id="bg-blur-slider"
          min="0"
          max="1"
          step="0.02"
          value="${t.bg_blur}"
          style="--p:${Math.round(t.bg_blur*100)}%"
          aria-label="Background blur softness"
        />
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3)">
          <span>Defined</span><span>Soft</span><span>Melted</span>
        </div>
      </div>
      <div class="srow is-stacked">
        <div class="sec-head" style="margin:0">
          <strong style="font-size:13px;font-weight:520">Flow speed</strong>
          <span class="subtle num" id="bg-speed-val" style="font-size:11.5px">${t.bg_speed===0?`Still`:`${t.bg_speed.toFixed(1)}×`}</span>
        </div>
        <input
          type="range"
          class="fader"
          id="bg-speed-slider"
          min="0"
          max="2"
          step="0.05"
          value="${t.bg_speed}"
          style="--p:${Math.round(t.bg_speed/2*100)}%"
          aria-label="Background flow speed"
        />
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3)">
          <span>Still</span><span>1.0×</span><span>2.0×</span>
        </div>
      </div>
      <div class="srow is-stacked">
        <div class="sec-head" style="margin:0">
          <strong style="font-size:13px;font-weight:520">Light reactivity</strong>
          <span class="subtle num" id="bg-light-val" style="font-size:11.5px">${t.bg_light_react===0?`Off`:`${Math.round(t.bg_light_react*100)}%`}</span>
        </div>
        <input
          type="range"
          class="fader"
          id="bg-light-slider"
          min="0"
          max="1"
          step="0.02"
          value="${t.bg_light_react}"
          style="--p:${Math.round(t.bg_light_react*100)}%"
          aria-label="Low-end light reactivity"
        />
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3)">
          <span>Steady light</span><span>Subtle</span><span>Reactive</span>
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
      <div class="mini-list-row"><span>Notes</span><span class="mono subtle">J</span></div>
      <div class="mini-list-row"><span>Mix Drawer</span><span class="mono subtle">M</span></div>
      <div class="mini-list-row"><span>3-min Ear Rest</span><span class="mono subtle">R</span></div>
      <div class="mini-list-row"><span>Skip Break</span><span class="mono subtle">S</span></div>
    </div>
  `}function _n(e){if(!F)return``;let t={mix:`Acoustic Mix`,today:`Today & Rhythm`,parking:`Notes`,settings:`Settings`},n=F===`mix`?on(e):F===`today`?sn(e):F===`parking`?cn(e):gn(e);return`
    <div class="sheet-backdrop" id="sheet-backdrop">
      <aside class="sheet" role="dialog" aria-modal="true" aria-label="${t[F]}">
        <header class="sheet-head">
          <span class="sheet-title">${t[F]}</span>
          <button type="button" class="text-action mono" id="close-sheet-btn">ESC</button>
        </header>
        <div class="sheet-body">${n}</div>
      </aside>
    </div>
  `}function vn(e){let t=e.pendingCheckin;return t?`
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
  `:``}function yn(e){if(e.stage!==`break`)return``;let t=e.breakPhase,n=t===`release`?`Inhale 4 seconds, exhale 6 seconds.`:t===`deep_rest`?`Eyes off the screen. Let your mind wander.`:e.resumeNote?`Returning soon. Next: ${e.resumeNote}`:`Returning gently in a moment.`;return`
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
          <div class="breath-ring ${t===`release`?``:`is-calm`} ${e.paused?`is-paused`:``}">
            <svg class="breath-svg" viewBox="0 0 180 180" aria-hidden="true">
              <circle class="breath-track" cx="90" cy="90" r="${_t}" />
              <circle
                class="breath-progress"
                id="break-ring-arc"
                cx="90"
                cy="90"
                r="${_t}"
                stroke-dasharray="${vt.toFixed(2)}"
                style="stroke-dashoffset:${yt(e).toFixed(2)}"
              />
            </svg>
          </div>
          ${V?`<input
                  type="text"
                  class="break-time break-clock-input num"
                  id="break-clock-input"
                  value="${K(Tt)}"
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

        <p style="font-size:14.5px;color:rgba(238,237,232,0.78)">${K(V?`Enter minutes or MM:SS — press Enter to update.`:n)}</p>

        <div class="break-actions">
          <button type="button" class="flat-btn" id="brk-ext">+5m</button>
          <button type="button" class="flat-btn" id="brk-pause">${e.paused?`Resume`:`Pause`}</button>
          <button type="button" class="flat-btn ${e.prefs.silent_breaks?`is-active`:``}" id="brk-silent" aria-pressed="${e.prefs.silent_breaks}" title="${e.prefs.silent_breaks?`Silent break active — click to enable Break Air`:`Break Air active — click for silent break`}">${e.prefs.silent_breaks?`Silent`:`Break Air`}</button>
          <button type="button" class="text-action" style="color:rgba(238,237,232,0.68)" id="brk-skip">Skip (S)</button>
        </div>
      </div>
    </div>
  `}function bn(e){let t=[];if(e.errorMessage&&t.push(`<div class="toast-item is-error" role="alert"><strong>Audio error</strong><span class="muted">${K(e.errorMessage)}</span></div>`),e.meetingNudge){let n=e.meetingNudge;t.push(`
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
    `)}return e.statusMessage&&t.push(`<div class="toast-item"><span>${K(e.statusMessage)}</span></div>`),t.join(``)}var xn=Array.from(document.querySelectorAll(`[data-drawer]`));function X(e,t){e&&e.textContent!==t&&(e.textContent=t)}function Z(e){let t=document.getElementById(`world-picker`);if(!t)return;let n=$t(e),r=e.stage===`work`&&!e.paused,i=e.stage===`work`&&e.paused,a=e.catalog.find(t=>t.id===e.worldId),o=a?.name??J(e,e.worldId);t.classList.toggle(`has-now-bar`,n),t.classList.toggle(`is-collapsed`,!L),t.classList.toggle(`is-expanded`,L);let s=document.getElementById(`world-now-bar`);if(s){s.hidden=!n,s.classList.toggle(`is-playing`,r),s.classList.toggle(`is-paused`,i),s.classList.toggle(`is-expanded`,L);let e=String(L);s.getAttribute(`aria-expanded`)!==e&&s.setAttribute(`aria-expanded`,e);let t=`${o} — ${L?`hide soundscapes`:`switch soundscape`}`;s.getAttribute(`aria-label`)!==t&&s.setAttribute(`aria-label`,t)}X(document.getElementById(`world-now-name`),o),X(document.getElementById(`world-now-sub`),tn(e,a)),X(document.getElementById(`world-now-action-label`),L?`Hide`:`Switch`);let c=document.getElementById(`world-now-tag`);c&&(c.hidden=a?.category!==`house`);let l=document.getElementById(`world-now-ind`);if(l){let t=e.loadingWorldId===e.worldId?`load:${e.loadingPct}`:r?`eq`:`dot`;l.dataset.mode!==t&&(e.loadingWorldId===e.worldId&&l.dataset.mode?.startsWith(`load:`)?X(document.getElementById(`world-now-pct`),`${e.loadingPct}%`):l.innerHTML=nn(e),l.dataset.mode=t)}let u=document.getElementById(`world-picker-panel`);if(u){let e=String(!L);u.getAttribute(`aria-hidden`)!==e&&u.setAttribute(`aria-hidden`,e),u.inert=!L}let d=document.getElementById(`deck-play-btn`);d&&(d.disabled=e.loadingWorldId!==null),H.querySelectorAll(`.world-cell[data-world]`).forEach(t=>{let n=t.dataset.world,i=e.worldId===n,a=i&&r,o=e.loadingWorldId===n;t.classList.toggle(`is-selected`,i),t.classList.toggle(`is-playing`,a);let s=String(i);t.getAttribute(`aria-checked`)!==s&&t.setAttribute(`aria-checked`,s);let c=t.querySelector(`.cell-ind`);if(c){let t=o?`load:${e.loadingPct}`:a?`eq`:i?`dot`:`none`;c.dataset.mode!==t&&(o&&c.dataset.mode?.startsWith(`load:`)?X(c.querySelector(`[data-cell-pct]`),`${e.loadingPct}%`):c.innerHTML=en(i,a,o,n,e.loadingPct),c.dataset.mode=t)}})}function Sn(e){let t=e.stage===`break`||e.earRestActive?`rest`:e.stage===`work`?e.paused?`paused`:`live`:`idle`;It.dataset.state!==t&&(It.dataset.state=t),e.watch.status!==`error`&&X(document.getElementById(`watch-checked`),dn(e)),X(document.getElementById(`watch-hr-age`),fn(e));let n=document.getElementById(`live-hr-bpm`);if(n&&e.watch.live.bpm!==null){let t=String(Math.round(e.watch.live.bpm));n.textContent!==t&&(n.textContent=t)}let r=e.stage===`break`?`break_air`:e.worldId||`warm_synth`;if(document.documentElement.dataset.world!==r&&(document.documentElement.dataset.world=r),W.dataset.world!==r&&(W.dataset.world=r),W.dataset.goal!==e.prefs.mental_goal&&(W.dataset.goal=e.prefs.mental_goal),W.dataset.state!==t&&(W.dataset.state=t),G(e),!Vt.isActive()){let n=t===`live`?Math.min(1,e.telemetry.rms*7.5):0;Et=Et*.72+n*.28,W.style.setProperty(`--audio-energy`,Et.toFixed(3))}Lt.hidden=!(e.prefs.speech_shield||e.prefs.underlay_style!==`off`);let i=e.parking.filter(e=>!e.done).length;Rt.hidden=i===0,X(Rt,String(i));for(let e of xn){let t=String(e.dataset.drawer===F);e.getAttribute(`aria-expanded`)!==t&&e.setAttribute(`aria-expanded`,t)}if(B||(X(document.getElementById(`deck-clock-text`),q(Y(e))),X(document.getElementById(`deck-telemetry`),Yt(e))),Z(e),e.stage===`break`){V||X(document.getElementById(`break-clock-text`),q(e.breakRemainingSeconds));let t=document.getElementById(`break-ring-arc`);if(t){let n=yt(e).toFixed(2);t.style.strokeDashoffset!==n&&(t.style.strokeDashoffset=n)}}X(document.getElementById(`deck-osc-val`),Xt(e));let a=document.getElementById(`deck-osc-fill`);if(a){let t=`${Zt(e)}%`;a.style.width!==t&&(a.style.width=t),a.classList.toggle(`is-auto`,e.prefs.personal_tuning)}X(document.getElementById(`mix-ear-label`),`${e.earLoadMinutes} / 50 min`);let o=document.getElementById(`mix-ear-bar`);if(o){let t=`${Math.min(100,Math.round(e.earLoadMinutes/50*100))}%`;o.style.width!==t&&(o.style.width=t)}}function Q(e){e.stage!==`break`&&V&&(V=!1),e.stage===`ready`&&bt!==`ready`&&(L=!0),e.stage===`ready`&&e.loadingWorldId===null&&e.errorMessage&&!L&&(L=!0),bt=e.stage;let t=JSON.stringify([e.stage,e.paused,e.plannedSeconds,B,I,e.earRestActive,e.prefs.mode,e.prefs.mental_goal,e.prefs.focus_intensity,e.prefs.personal_tuning,e.showAutoLearnBanner,e.insights.proof.scored_blocks,!!e.blindedArm?.blinded,e.prefs.preflight_check,e.resumeNote,e.catalog.length,e.calendar.next_event?.id??null,e.calendar.suggested_fit_minutes]);t!==Dt&&(Dt=t,H.innerHTML=rn(e),kn(e));let n=JSON.stringify([F,e.stage,e.prefs,e.tuningOverridden,!!e.blindedArm?.blinded,e.parking,e.today.todaySessions.length,e.insights.proof.scored_blocks,e.calendar.source_name,e.watch.configured,e.watch.status,pn(e),e.watch.error,e.watch.live.status,e.watch.live.source,e.watch.live.deviceName,e.watch.live.error,e.watch.live.reference?.source??null,e.watch.live.reference?Math.round(e.watch.live.reference.bpm):null,xt,St]);if(n!==Ot){Ot=n;let t=U.querySelector(`.sheet-body`),r=t&&kt===F?t.scrollTop:0;if(U.innerHTML=_n(e),kt=F,r>0){let e=U.querySelector(`.sheet-body`);e&&(e.scrollTop=r)}An(e)}let r=String(e.pendingCheckin?.epoch??`none`);r!==At&&(At=r,Nt.innerHTML=vn(e),jn());let i=`${e.stage}:${e.breakPhase}:${e.paused}:${e.prefs.silent_breaks}:${e.resumeNote}:${V}`;i!==jt&&(jt=i,Ft.innerHTML=yn(e),Mn());let a=JSON.stringify([e.errorMessage,e.meetingNudge?.id,e.breakOffer?.id,e.statusMessage]);a!==Mt&&(Mt=a,Pt.innerHTML=bn(e),Nn()),Sn(e)}function Cn(){let e=P.snapshot(),t=Y(e);wt=t>0?q(t):`25:00`,B=!0,Q(e);let n=document.getElementById(`deck-clock-input`);n&&(n.focus(),n.select())}function wn(e){B=!1;let t=qt(e);t&&(t.kind===`flow`?P.setCustomDurationSeconds(null):P.setCustomDurationSeconds(t.seconds)),Q(P.snapshot())}function Tn(){B&&(B=!1,Q(P.snapshot()))}function En(){let e=P.snapshot();if(e.stage!==`break`)return;Tt=q(e.breakRemainingSeconds),V=!0,Q(e);let t=document.getElementById(`break-clock-input`);t&&(t.focus(),t.select())}function Dn(e){V=!1;let t=qt(e);t&&t.kind===`seconds`&&P.setBreakRemainingSeconds(t.seconds),Q(P.snapshot())}function On(){V&&(V=!1,Q(P.snapshot()))}function kn(e){document.getElementById(`deck-clock`)?.addEventListener(`click`,()=>Cn()),document.getElementById(`dur-custom-btn`)?.addEventListener(`click`,()=>Cn());let t=document.getElementById(`deck-clock-input`);if(t){let e=!1;t.addEventListener(`keydown`,n=>{if(n.key===`Enter`)n.preventDefault(),e=!0,wn(t.value);else if(n.key===`Escape`)n.preventDefault(),n.stopPropagation(),e=!0,Tn();else if(n.key===`ArrowUp`||n.key===`ArrowDown`){n.preventDefault();let e=(n.shiftKey?5:1)*60*(n.key===`ArrowUp`?1:-1);t.value=Jt(t.value,e,Y(P.snapshot())||1500,!0),t.select()}}),t.addEventListener(`blur`,()=>{!e&&B&&(e=!0,wn(t.value))})}document.getElementById(`deck-play-btn`)?.addEventListener(`click`,()=>{let e=P.snapshot();e.stage===`ready`?(L=!1,Z(e),P.startSession({worldId:e.worldId,seconds:e.prefs.mode===`classic`?e.plannedSeconds:null,intention:R})):P.togglePause()}),document.getElementById(`deck-break-btn`)?.addEventListener(`click`,()=>P.takeBreakNow()),document.getElementById(`deck-ear-btn`)?.addEventListener(`click`,()=>P.startEarRest()),document.getElementById(`deck-stop-btn`)?.addEventListener(`click`,()=>P.endSessionNow());let n=document.getElementById(`deck-intention`);n?.addEventListener(`input`,()=>{R=n.value,P.setDraftInputs(R,``)}),H.querySelectorAll(`[data-dur]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.dur;P.setDurationPreset(t===`flow`?null:Number(t))})}),document.getElementById(`fit-cal-btn`)?.addEventListener(`click`,()=>{let t=e.calendar.suggested_fit_minutes;t&&P.setDurationPreset(t)}),document.getElementById(`use-resume-btn`)?.addEventListener(`click`,()=>{R=e.resumeNote,P.setDraftInputs(R,``),Dt=``,Q(P.snapshot())}),document.getElementById(`clear-resume-btn`)?.addEventListener(`click`,()=>P.clearResumeNote()),document.getElementById(`world-now-bar`)?.addEventListener(`click`,()=>{L=!L,Z(P.snapshot())}),H.querySelectorAll(`[data-filter]`).forEach(e=>{e.addEventListener(`click`,()=>{I=e.dataset.filter||`all`,Q(P.snapshot())})}),H.querySelectorAll(`[data-world]`).forEach(e=>{e.addEventListener(`click`,()=>{L=!1,P.playOrSwitchWorld(e.dataset.world),Z(P.snapshot())})}),H.querySelectorAll(`[data-goal]`).forEach(e=>{e.addEventListener(`click`,()=>P.updatePreferences({mental_goal:e.dataset.goal}))}),document.getElementById(`banner-auto-on`)?.addEventListener(`click`,()=>P.setAutoLearn(!0)),document.getElementById(`banner-auto-dismiss`)?.addEventListener(`click`,()=>P.dismissAutoLearnBanner()),H.querySelectorAll(`[data-deck-pulse]`).forEach(e=>{e.addEventListener(`click`,()=>P.selectManualOscillation(e.dataset.deckPulse))}),document.getElementById(`deck-auto-btn`)?.addEventListener(`click`,()=>{P.setAutoLearn(!P.snapshot().prefs.personal_tuning)});let r=document.getElementById(`deck-volume`);r?.addEventListener(`input`,()=>{let e=Number(r.value);r.style.setProperty(`--p`,`${Math.round(e*100)}%`);let t=document.getElementById(`deck-vol-val`);t&&(t.textContent=`${Math.round(e*100)}%`),P.audio.setVolume(e)}),r?.addEventListener(`change`,()=>P.updatePreferences({volume:Number(r.value)})),H.querySelectorAll(`[data-pf]`).forEach(e=>{e.addEventListener(`change`,()=>{Ct[Number(e.dataset.pf)]=e.checked})})}function An(e){document.getElementById(`close-sheet-btn`)?.addEventListener(`click`,()=>$(null)),document.getElementById(`sheet-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&$(null)}),document.getElementById(`override-ab-btn`)?.addEventListener(`click`,()=>P.overridePersonalTuning()),U.querySelectorAll(`[data-pulse]`).forEach(e=>e.addEventListener(`click`,()=>P.selectManualOscillation(e.dataset.pulse))),U.querySelectorAll(`[data-warmup]`).forEach(e=>e.addEventListener(`click`,()=>P.updatePreferences({on_ramp_minutes:Number(e.dataset.warmup)}))),U.querySelectorAll(`[data-underlay]`).forEach(e=>e.addEventListener(`click`,()=>P.updatePreferences({underlay_style:e.dataset.underlay})));let t=document.getElementById(`mix-underlay-lvl`);t?.addEventListener(`input`,()=>{let n=Number(t.value);t.style.setProperty(`--p`,`${Math.round((n-.05)/.8*100)}%`);let r=document.getElementById(`mix-underlay-val`);r&&(r.textContent=`${Math.round(n*100)}%`),P.audio.setUnderlay(e.prefs.underlay_style,n)}),t?.addEventListener(`change`,()=>P.updatePreferences({underlay_level:Number(t.value)}));let n=document.getElementById(`mix-tone`);n?.addEventListener(`input`,()=>{let e=Number(n.value),t=document.getElementById(`mix-tone-val`);t&&(t.textContent=e<-.15?`Warm`:e>.15?`Crisp`:`Neutral`),P.audio.setToneTilt(e)}),n?.addEventListener(`change`,()=>P.updatePreferences({tone_warmth:Number(n.value)}));let r=document.getElementById(`mix-shield`);r?.addEventListener(`change`,()=>P.updatePreferences({speech_shield:r.checked})),U.querySelectorAll(`[data-fb]`).forEach(e=>e.addEventListener(`click`,()=>P.reportFeedback(e.dataset.fb))),document.getElementById(`reset-learner-btn`)?.addEventListener(`click`,()=>P.resetLearner());let i=document.getElementById(`exp-int-cb`);i?.addEventListener(`change`,()=>{St=i.checked}),document.getElementById(`exp-json-btn`)?.addEventListener(`click`,()=>P.store.downloadJsonExport(St,P.snapshot().catalog)),document.getElementById(`exp-csv-btn`)?.addEventListener(`click`,()=>P.store.downloadSessionsCsv()),document.getElementById(`parking-form`)?.addEventListener(`submit`,e=>{e.preventDefault();let t=document.getElementById(`parking-input`);t?.value.trim()&&(P.addParkingItem(t.value),t.value=``)}),U.querySelectorAll(`[data-toggle-park]`).forEach(e=>e.addEventListener(`change`,()=>P.toggleParkingItem(Number(e.dataset.togglePark)))),U.querySelectorAll(`[data-del-park]`).forEach(e=>e.addEventListener(`click`,()=>P.deleteParkingItem(Number(e.dataset.delPark)))),U.querySelectorAll(`[data-pbool]`).forEach(e=>e.addEventListener(`change`,()=>{e.dataset.pbool===`personal_tuning`?P.setAutoLearn(e.checked):P.updatePreferences({[e.dataset.pbool]:e.checked})}));let a=document.getElementById(`asrs-details`);a?.addEventListener(`toggle`,()=>{xt=a.open}),U.querySelectorAll(`[data-asrs-q]`).forEach(t=>t.addEventListener(`click`,()=>{let n=Number(t.dataset.asrsQ),r=Number(t.dataset.asrsV);z||=e.prefs.asrs_answers?[...e.prefs.asrs_answers]:[0,0,0,0,0,0],z[n]=r,U.querySelectorAll(`[data-asrs-q="${n}"]`).forEach(e=>{e.setAttribute(`aria-pressed`,String(Number(e.dataset.asrsV)===r))})})),document.getElementById(`save-asrs-btn`)?.addEventListener(`click`,()=>{P.saveAsrsAnswers(z??e.prefs.asrs_answers??[0,0,0,0,0,0]),z=null}),document.getElementById(`clear-asrs-btn`)?.addEventListener(`click`,()=>{z=null,P.saveAsrsAnswers(null)});let o=document.getElementById(`ics-input`);o?.addEventListener(`change`,async()=>{let e=o.files?.[0];e&&P.importIcsFile(await e.text(),e.name)}),document.getElementById(`clear-ics-btn`)?.addEventListener(`click`,()=>P.clearCalendar()),document.getElementById(`watch-connect-btn`)?.addEventListener(`click`,()=>{let e=document.getElementById(`watch-url`)?.value??``,t=document.getElementById(`watch-token`)?.value??``;P.connectWatch(e,t)}),document.getElementById(`watch-refresh-btn`)?.addEventListener(`click`,()=>void P.refreshWatch()),document.getElementById(`watch-disconnect-btn`)?.addEventListener(`click`,()=>P.disconnectWatch()),document.getElementById(`live-hr-connect-btn`)?.addEventListener(`click`,()=>void P.connectLiveHeart()),document.getElementById(`live-hr-disconnect-btn`)?.addEventListener(`click`,()=>P.disconnectLiveHeart()),U.querySelectorAll(`[data-theme-set]`).forEach(e=>e.addEventListener(`click`,()=>P.updatePreferences({theme:e.dataset.themeSet}))),U.querySelectorAll(`[data-bg-palette]`).forEach(e=>e.addEventListener(`click`,()=>P.updatePreferences({bg_palette:e.dataset.bgPalette})));let s=document.getElementById(`bg-custom-input`);s?.addEventListener(`input`,()=>{let e=s.value,t=document.getElementById(`bg-custom-swatch`);t&&(t.style.background=e),G(P.snapshot(),{customHex:e})}),s?.addEventListener(`change`,()=>{P.updatePreferences({bg_palette:`custom`,bg_custom_color:s.value})});let c=document.getElementById(`bg-blur-slider`);c?.addEventListener(`input`,()=>{let e=Number(c.value);c.style.setProperty(`--p`,`${Math.round(e*100)}%`);let t=document.getElementById(`bg-blur-val`);t&&(t.textContent=`${Math.round(e*100)}%`),G(P.snapshot(),{blur:e})}),c?.addEventListener(`change`,()=>P.updatePreferences({bg_blur:Number(c.value)}));let l=document.getElementById(`bg-speed-slider`);l?.addEventListener(`input`,()=>{let e=Number(l.value);l.style.setProperty(`--p`,`${Math.round(e/2*100)}%`);let t=document.getElementById(`bg-speed-val`);t&&(t.textContent=e===0?`Still`:`${e.toFixed(1)}×`),G(P.snapshot(),{speed:e})}),l?.addEventListener(`change`,()=>P.updatePreferences({bg_speed:Number(l.value)}));let u=document.getElementById(`bg-light-slider`);u?.addEventListener(`input`,()=>{let e=Number(u.value);u.style.setProperty(`--p`,`${Math.round(e*100)}%`);let t=document.getElementById(`bg-light-val`);t&&(t.textContent=e===0?`Off`:`${Math.round(e*100)}%`),G(P.snapshot(),{lightReact:e})}),u?.addEventListener(`change`,()=>P.updatePreferences({bg_light_react:Number(u.value)})),document.getElementById(`notif-btn`)?.addEventListener(`click`,()=>void P.requestNotifications())}function jn(){let e=document.getElementById(`checkin-next`);Nt.querySelectorAll(`[data-rate]`).forEach(t=>t.addEventListener(`click`,()=>P.submitCheckin(t.dataset.rate,e?.value??``))),document.getElementById(`skip-checkin-btn`)?.addEventListener(`click`,()=>P.submitCheckin(null,e?.value??``))}function Mn(){document.getElementById(`break-clock`)?.addEventListener(`click`,()=>En());let e=document.getElementById(`break-clock-input`);if(e){let t=!1;e.addEventListener(`keydown`,n=>{if(n.key===`Enter`)n.preventDefault(),t=!0,Dn(e.value);else if(n.key===`Escape`)n.preventDefault(),n.stopPropagation(),t=!0,On();else if(n.key===`ArrowUp`||n.key===`ArrowDown`){n.preventDefault();let t=(n.shiftKey?5:1)*60*(n.key===`ArrowUp`?1:-1);e.value=Jt(e.value,t,P.snapshot().breakRemainingSeconds||300,!1),e.select()}}),e.addEventListener(`blur`,()=>{!t&&V&&(t=!0,Dn(e.value))})}document.getElementById(`brk-ext`)?.addEventListener(`click`,()=>P.extendBreak(5)),document.getElementById(`brk-pause`)?.addEventListener(`click`,()=>P.togglePause()),document.getElementById(`brk-silent`)?.addEventListener(`click`,()=>P.updatePreferences({silent_breaks:!P.snapshot().prefs.silent_breaks})),document.getElementById(`brk-skip`)?.addEventListener(`click`,()=>P.skipBreak())}function Nn(){document.getElementById(`t-brk-go`)?.addEventListener(`click`,()=>P.takeBreakNow()),document.getElementById(`t-brk-ear`)?.addEventListener(`click`,()=>P.startEarRest()),document.getElementById(`t-brk-dis`)?.addEventListener(`click`,()=>P.dismissBreakOffer()),document.getElementById(`t-meet-end`)?.addEventListener(`click`,()=>{P.dismissMeetingNudge(),P.endSessionNow()}),document.getElementById(`t-meet-dis`)?.addEventListener(`click`,()=>P.dismissMeetingNudge())}function $(e){F=F===e?null:e,Q(P.snapshot()),F===`parking`&&setTimeout(()=>document.getElementById(`parking-input`)?.focus(),20)}document.querySelectorAll(`[data-drawer]`).forEach(e=>{e.addEventListener(`click`,()=>$(e.dataset.drawer))}),document.getElementById(`theme-btn`)?.addEventListener(`click`,()=>{let e=P.snapshot().prefs.theme,t=e===`dark`||e===`system`&&window.matchMedia(`(prefers-color-scheme: dark)`).matches;P.updatePreferences({theme:t?`light`:`dark`})}),document.addEventListener(`keydown`,e=>{let t=e.target?.tagName,n=t===`INPUT`||t===`TEXTAREA`;if(e.key===`Escape`){if(B){Tn();return}if(V){On();return}if(F){$(null);return}if(P.snapshot().pendingCheckin){P.submitCheckin(null,``);return}if(L&&P.snapshot().stage===`work`){L=!1,Z(P.snapshot());return}return}if(n||e.metaKey||e.ctrlKey||e.altKey)return;let r=P.snapshot(),i=e.key.toLowerCase();e.code===`Space`?(e.preventDefault(),r.stage===`ready`?(L=!1,Z(r),P.startSession({worldId:r.worldId,seconds:r.prefs.mode===`classic`?r.plannedSeconds:null,intention:R})):P.togglePause()):i===`j`?(e.preventDefault(),$(`parking`)):i===`m`?(e.preventDefault(),$(`mix`)):i===`r`&&r.stage===`work`&&!r.earRestActive?(e.preventDefault(),P.startEarRest()):i===`s`&&r.stage===`break`&&(e.preventDefault(),P.skipBreak())}),P.subscribe(Q),P.init();