import{d as Je,a as b,g as R,u as A,r as Qr,s as Ot,b as be,q as Pe,w as we,c as Se,e as Zr,f as Xr,i as en,h as tn,j as an,G as rn,o as nn,k as on,l as sn,m as cn,n as dn}from"./firebase-CZUzj_sQ.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const n of document.querySelectorAll('link[rel="modulepreload"]'))a(n);new MutationObserver(n=>{for(const o of n)if(o.type==="childList")for(const s of o.addedNodes)s.tagName==="LINK"&&s.rel==="modulepreload"&&a(s)}).observe(document,{childList:!0,subtree:!0});function r(n){const o={};return n.integrity&&(o.integrity=n.integrity),n.referrerPolicy&&(o.referrerPolicy=n.referrerPolicy),n.crossOrigin==="use-credentials"?o.credentials="include":n.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function a(n){if(n.ep)return;n.ep=!0;const o=r(n);fetch(n.href,o)}})();const ln="modulepreload",un=function(t){return"/ulunavir-tales/"+t},Ha={},tr=function(e,r,a){let n=Promise.resolve();if(r&&r.length>0){let l=function(d){return Promise.all(d.map(u=>Promise.resolve(u).then(p=>({status:"fulfilled",value:p}),p=>({status:"rejected",reason:p}))))};document.getElementsByTagName("link");const s=document.querySelector("meta[property=csp-nonce]"),i=s?.nonce||s?.getAttribute("nonce");n=l(r.map(d=>{if(d=un(d),d in Ha)return;Ha[d]=!0;const u=d.endsWith(".css"),p=u?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${d}"]${p}`))return;const f=document.createElement("link");if(f.rel=u?"stylesheet":ln,u||(f.as="script"),f.crossOrigin="",f.href=d,i&&f.setAttribute("nonce",i),document.head.appendChild(f),u)return new Promise((h,w)=>{f.addEventListener("load",h),f.addEventListener("error",()=>w(new Error(`Unable to preload CSS for ${d}`)))})}))}function o(s){const i=new Event("vite:preloadError",{cancelable:!0});if(i.payload=s,window.dispatchEvent(i),!i.defaultPrevented)throw s}return n.then(s=>{for(const i of s||[])i.status==="rejected"&&o(i.reason);return e().catch(o)})},Dt="storyforge-state-v1",ca="story-demo",Nt="arc-demo",qt="chapter-demo",vt="Chapters";function j(t){return String(t??"").trim().toLowerCase()}function jt(t,e){const r=j(e);return!r||t?.pendingTransferStatus!=="pending"?!1:[t.pendingTransferEmailLower,j(t.pendingTransfer?.targetEmail)].includes(r)}const Ut={users:{"demo-user":{id:"demo-user",name:"Demo Creator",email:"demo@storyforge.local",emailLower:"demo@storyforge.local",penName:""}},stories:{[ca]:{id:ca,title:"The Clockwork Harbor",coverImageUrl:"",coverImageMode:"fill",tags:["fantasy","mystery","serial"],visibility:"public",creatorId:"demo-user",creatorName:"Demo Creator",editorEmails:[],pendingTransfer:null,pendingTransferEmailLower:"",pendingTransferStatus:"",arcIds:[Nt],createdAt:new Date("2026-08-18T10:00:00Z").toISOString(),updatedAt:new Date("2026-08-18T10:00:00Z").toISOString()}},arcs:{[Nt]:{id:Nt,storyId:ca,title:"Tide One",coverImageUrl:"",coverImageMode:"fill",chapterIds:[qt],soundtracks:[],phases:[{id:"phase-demo",title:vt,chapterIds:[qt]}],createdAt:new Date("2026-08-18T10:00:00Z").toISOString(),updatedAt:new Date("2026-08-18T10:00:00Z").toISOString()}},chapters:{[qt]:{id:qt,arcId:Nt,title:"Lanterns on the Pier",body:`# Opening scene

A storm hangs over the harbor while the first lanterns come alive.`,published:!0,dmNotes:"",comments:[],reactions:{},renderMode:"markdown",htmlBackground:"",assets:[],soundtracks:[],videos:[],createdAt:new Date("2026-08-18T10:00:00Z").toISOString(),updatedAt:new Date("2026-08-18T10:00:00Z").toISOString()}}};function pe(t){return`${t}-${crypto.randomUUID().slice(0,8)}`}function za(t){return JSON.parse(JSON.stringify(t))}function yt(t){return["fit","stretch"].includes(t)?t:"fill"}function Q(t){return t.flatMap(e=>e.chapterIds??[])}function _t(t,e,r){const a=[...t];return[a[e],a[r]]=[a[r],a[e]],a}function ba(t=[]){return{id:pe("phase"),title:vt,chapterIds:[...t]}}function ar(t,e,r){const a=ee(t),n=t.chapterImportIdsByChapter??{},o=Object.fromEntries(a.chapterIds.filter(p=>Object.hasOwn(n,p)).map(p=>[p,n[p]])),s=new Set(Object.values(n)),i=a.chapterIds.length?(t.chapterImportIds??[]).filter(p=>!s.has(p)):[],l=new Set([...i,...Object.values(o)]),d=[];for(const p of e){if(p.importId&&l.has(p.importId))continue;const f=pe("chapter");p.importId&&(l.add(p.importId),o[f]=p.importId),d.push({id:f,arcId:t.id,title:p.title,body:p.body??"",coverImageUrl:"",coverImageMode:"fill",published:!1,hasEverBeenPublished:!1,dmNotes:"",comments:[],reactions:{},renderMode:"markdown",htmlBackground:"",assets:p.assets??[],characters:p.characters??[],soundtracks:p.soundtracks??[],audioSettings:{masterVolume:100,soundtrackVolume:70,ambienceVolume:70,soundEffectVolume:85},videos:[],createdAt:r,updatedAt:r})}const u=d.map(p=>p.id);return a.phases.at(-1).chapterIds.push(...u),{chapters:d,arcPatch:{chapterIds:[...a.chapterIds,...u],phases:a.phases,...l.size||t.chapterImportIds?{chapterImportIds:[...l]}:{},...l.size||t.chapterImportIdsByChapter?{chapterImportIdsByChapter:o}:{},updatedAt:r}}}function Ie(t){const e=yt(t.coverImageMode),r=t.hasEverBeenPublished??t.published===!0,a=t.audioSettings??{},n=(s,i)=>{const l=Number(s);return Number.isFinite(l)?Math.max(0,Math.min(100,l)):i},o=s=>{if(s==null||s==="")return 100;const i=Number(s);return Number.isFinite(i)?Math.max(0,Math.min(200,i)):100};return{...t,body:t.body??"",coverImageUrl:t.coverImageUrl??"",coverImageMode:e,published:t.published??!0,hasEverBeenPublished:r,dmNotes:t.dmNotes??"",comments:t.comments??[],reactions:t.reactions??{},assets:t.assets??[],characters:(t.characters??[]).map(s=>{const i=s.name?.trim()||"character";return{id:s.id??pe("character"),dialogId:s.dialogId?.trim()||i,displayName:s.displayName?.trim()||i,portraitUrl:s.portraitUrl??"",mainColor:/^#[0-9a-f]{6}$/i.test(s.mainColor??"")?s.mainColor:"#8f5f35",secondaryColor:/^#[0-9a-f]{6}$/i.test(s.secondaryColor??"")?s.secondaryColor:"#d7b56d"}}),soundtracks:(t.soundtracks??[]).map(s=>({...s,trackType:["soundtrack","ambience","sound-effect"].includes(s.trackType)?s.trackType:"soundtrack",volumeMultiplier:o(s.volumeMultiplier)})),audioSettings:{masterVolume:n(a.masterVolume,100),soundtrackVolume:n(a.soundtrackVolume,70),ambienceVolume:n(a.ambienceVolume,70),soundEffectVolume:n(a.soundEffectVolume,85)},videos:t.videos??[],renderMode:t.renderMode??"markdown",htmlBackground:t.htmlBackground??""}}function ee(t){const e=[...t.chapterIds??[]],r=Array.isArray(t.phases)&&t.phases.length?t.phases.map(s=>({id:s.id??pe("phase"),title:s.title?.trim()||vt,chapterIds:[...s.chapterIds??[]]})):[ba(e)],a=new Set;for(const s of r)s.chapterIds=s.chapterIds.filter(i=>!i||a.has(i)?!1:(a.add(i),!0));const n=e.filter(s=>!a.has(s));n.length&&r[0].chapterIds.push(...n);const o=Q(r);return{...t,coverImageUrl:t.coverImageUrl??"",coverImageMode:yt(t.coverImageMode),chapterIds:o,soundtracks:t.soundtracks??[],phases:r}}function P(){const t=localStorage.getItem(Dt);if(!t)return localStorage.setItem(Dt,JSON.stringify(Ut)),za(Ut);try{return JSON.parse(t)}catch{return localStorage.setItem(Dt,JSON.stringify(Ut)),za(Ut)}}function q(t){localStorage.setItem(Dt,JSON.stringify(t))}function le(t,e){const r=(t.arcIds??[]).map(a=>e.arcs[a]).filter(Boolean).map(a=>Bt(a,e));return{...t,coverImageUrl:t.coverImageUrl??"",coverImageMode:yt(t.coverImageMode),pendingTransfer:t.pendingTransfer??null,pendingTransferEmailLower:t.pendingTransferEmailLower??"",pendingTransferStatus:t.pendingTransferStatus??"",arcIds:t.arcIds??[],arcs:r}}function Bt(t,e){const r=ee(t),a=r.chapterIds.map(n=>e.chapters[n]).filter(Boolean).map(Ie);return{...r,chapterIds:r.chapterIds??[],chapters:a,phases:r.phases.map(n=>({...n,chapters:n.chapterIds.map(o=>e.chapters[o]).filter(Boolean).map(Ie)}))}}function ve(t,e){const r=t.arcs[e];if(!r)return!1;const a=ee(r),n=JSON.stringify({chapterIds:r.chapterIds??[],phases:r.phases??[]})!==JSON.stringify({chapterIds:a.chapterIds,phases:a.phases});return n&&(t.arcs[e]={...t.arcs[e],chapterIds:a.chapterIds,phases:a.phases}),n}function pn(){return{mode:"local",async getUserProfile(t){return t?P().users[t]??null:null},async updateUserProfile(t,e){const r=P(),a=r.users[t]??{id:t,name:e.name??"Creator",email:e.email??"",emailLower:j(e.email),penName:""};r.users[t]={...a,...e,emailLower:j(e.email??a.email)};const n=r.users[t].penName?.trim()||r.users[t].name||"Creator";for(const o of Object.values(r.stories))o.creatorId===t&&(o.creatorName=n);return q(r),r.users[t]},async listIncomingStoryTransfers(t){const e=P(),r=j(t);return r?Object.values(e.stories).filter(a=>a.pendingTransferStatus==="pending"&&a.pendingTransferEmailLower===r).sort((a,n)=>String(n.updatedAt).localeCompare(String(a.updatedAt))).map(a=>le(a,e)):[]},async listCreatorStories(t){if(!t)return[];const e=P();return Object.values(e.stories).filter(r=>r.creatorId===t).sort((r,a)=>a.updatedAt.localeCompare(r.updatedAt)).map(r=>({...re(r),arcs:(r.arcIds??[]).map(a=>({id:a}))}))},async listEditorStories(t){const e=j(t);if(!e)return[];const r=P();return Object.values(r.stories).filter(a=>(a.editorEmails??[]).includes(e)).sort((a,n)=>String(n.updatedAt).localeCompare(String(a.updatedAt))).map(a=>re(a))},async listAllStories(){const t=P();return Object.values(t.stories).map(e=>re(e)).sort((e,r)=>String(r.updatedAt).localeCompare(String(e.updatedAt)))},async listBrowserStories(){const t=P();return Object.values(t.stories).filter(e=>e.visibility==="public").sort((e,r)=>e.creatorName.localeCompare(r.creatorName)||e.title.localeCompare(r.title)).map(e=>({...re(e),arcs:(e.arcIds??[]).map(r=>({id:r}))}))},async getStory(t){const e=P();let r=!1;for(const n of e.stories[t]?.arcIds??[])r=ve(e,n)||r;r&&q(e);const a=e.stories[t];return a?le(a,e):null},async getArc(t){const e=P();ve(e,t)&&q(e);const a=e.arcs[t];return a?Bt(a,e):null},async getChapter(t){const r=P().chapters[t]??null;return r?Ie(r):null},async createStory({creatorId:t,creatorName:e,title:r,tags:a,visibility:n}){const o=P(),s=pe("story"),i=new Date().toISOString();return o.stories[s]={id:s,title:r,coverImageUrl:"",coverImageMode:"fill",tags:a,visibility:n,creatorId:t,creatorName:e,editorEmails:[],arcIds:[],createdAt:i,updatedAt:i},q(o),le(o.stories[s],o)},async updateStory(t,e){const r=P();if(!r.stories[t])throw new Error("Story not found.");return r.stories[t]={...r.stories[t],...e,updatedAt:new Date().toISOString()},q(r),le(r.stories[t],r)},async addStoryEditor(t,e){const r=j(e);if(!r)throw new Error("Enter a valid editor email.");const a=P(),n=a.stories[t];if(!n)throw new Error("Story not found.");return n.editorEmails=[...new Set([...n.editorEmails??[],r])],n.updatedAt=new Date().toISOString(),q(a),le(n,a)},async removeStoryEditor(t,e){const r=j(e);if(!r)throw new Error("Choose an editor to remove.");const a=P(),n=a.stories[t];if(!n)throw new Error("Story not found.");return n.editorEmails=(n.editorEmails??[]).filter(o=>j(o)!==r),n.updatedAt=new Date().toISOString(),q(a),le(n,a)},async requestStoryTransfer(t,e,r){const a=P(),n=a.stories[t];if(!n)throw new Error("Story not found.");const o=j(e);if(!o)throw new Error("Enter a valid Gmail address.");return n.pendingTransfer={targetEmail:String(e).trim(),targetEmailLower:o,requestedBy:r?.id??n.creatorId,requestedByName:r?.name??n.creatorName,requestedAt:new Date().toISOString(),status:"pending"},n.pendingTransferEmailLower=o,n.pendingTransferStatus="pending",n.updatedAt=new Date().toISOString(),q(a),le(n,a)},async cancelStoryTransfer(t){const e=P(),r=e.stories[t];if(!r)throw new Error("Story not found.");return r.pendingTransfer=null,r.pendingTransferEmailLower="",r.pendingTransferStatus="",r.updatedAt=new Date().toISOString(),q(e),le(r,e)},async acceptStoryTransfer(t,e){const r=P(),a=r.stories[t];if(!a)throw new Error("Story not found.");if(!jt(a,e?.email))throw new Error("This transfer request is no longer available.");const n=j(e?.email),o=r.users[e.id]??{id:e.id,name:e.name??"Creator",email:e.email??"",emailLower:n,penName:e.penName??""};return r.users[e.id]=o,a.creatorId=e.id,a.creatorName=o.penName?.trim()||o.name||e.name||"Creator",a.pendingTransfer=null,a.pendingTransferEmailLower="",a.pendingTransferStatus="",a.updatedAt=new Date().toISOString(),q(r),le(a,r)},async declineStoryTransfer(t,e){const r=P(),a=r.stories[t];if(!a)throw new Error("Story not found.");if(!jt(a,e))throw new Error("This transfer request is no longer available.");return a.pendingTransfer=null,a.pendingTransferEmailLower="",a.pendingTransferStatus="",a.updatedAt=new Date().toISOString(),q(r),le(a,r)},async createArc(t,e){const r=P(),a=r.stories[t];if(!a)throw new Error("Story not found.");const n=pe("arc"),o=new Date().toISOString();return r.arcs[n]={id:n,storyId:t,title:e,coverImageUrl:"",coverImageMode:"fill",chapterIds:[],soundtracks:[],phases:[ba()],createdAt:o,updatedAt:o},a.arcIds.push(n),a.updatedAt=o,q(r),Bt(r.arcs[n],r)},async updateArc(t,e){const r=P(),a=r.arcs[t];if(!a)throw new Error("Arc not found.");return a.title=e.title??a.title,a.coverImageUrl=e.coverImageUrl??a.coverImageUrl??"",a.coverImageMode=yt(e.coverImageMode??a.coverImageMode),a.phases=e.phases??a.phases,a.chapterIds=e.chapterIds??a.chapterIds,a.soundtracks=e.soundtracks??a.soundtracks??[],a.updatedAt=new Date().toISOString(),r.stories[a.storyId].updatedAt=a.updatedAt,q(r),Bt(a,r)},async reorderArcs(t,e){const r=P();r.stories[t].arcIds=[...e],r.stories[t].updatedAt=new Date().toISOString(),q(r)},async createChapter(t,e){const[r]=await this.createChapters(t,[{title:e}]);return r},async createChapters(t,e,r){const a=P(),n=a.arcs[t];if(!n||r&&n.storyId!==r)throw new Error("Arc not found.");const o=new Date().toISOString(),{chapters:s,arcPatch:i}=ar(n,e,o);if(s.length){for(const l of s)a.chapters[l.id]=l;Object.assign(n,i),a.stories[n.storyId].updatedAt=o,q(a)}return s.map(Ie)},async updateChapter(t,e){const r=P();if(!r.chapters[t])throw new Error("Chapter not found.");r.chapters[t]={...r.chapters[t],...e,updatedAt:new Date().toISOString()};const a=r.arcs[r.chapters[t].arcId];return a&&(a.updatedAt=r.chapters[t].updatedAt,r.stories[a.storyId].updatedAt=a.updatedAt),q(r),r.chapters[t]},async updateChapterEngagement(t,e){const r=P();if(!r.chapters[t])throw new Error("Chapter not found.");return r.chapters[t]={...r.chapters[t],...e,updatedAt:new Date().toISOString()},q(r),Ie(r.chapters[t])},async updateChapterOrder(t,e){const r=P();r.arcs[t].chapterIds=[...e],r.arcs[t].updatedAt=new Date().toISOString(),r.stories[r.arcs[t].storyId].updatedAt=r.arcs[t].updatedAt,q(r)},async createPhase(t,e){const r=P();ve(r,t);const a=r.arcs[t],n={id:pe("phase"),title:e?.trim()||"New Phase",chapterIds:[]};return a.phases.push(n),a.updatedAt=new Date().toISOString(),r.stories[a.storyId].updatedAt=a.updatedAt,q(r),n},async renamePhase(t,e,r){const a=P();ve(a,t);const n=a.arcs[t],o=n.phases.find(i=>i.id===e);if(!o)throw new Error("Phase not found.");const s=r?.trim()??"";if(s)o.title=s;else if(n.phases.length<=1)o.title=vt;else{const i=n.phases.findIndex(u=>u.id===e),l=i<n.phases.length-1?i+1:i-1,d=n.phases[l];d.chapterIds=[...o.chapterIds??[],...d.chapterIds??[]],n.phases=n.phases.filter(u=>u.id!==e),n.chapterIds=Q(n.phases)}return n.updatedAt=new Date().toISOString(),a.stories[n.storyId].updatedAt=n.updatedAt,q(a),n.phases.find(i=>i.id===e)??null},async moveChapterToPhase(t,e,r){const a=P();ve(a,t);const n=a.arcs[t];for(const s of n.phases)s.chapterIds=s.chapterIds.filter(i=>i!==e);const o=n.phases.find(s=>s.id===r);if(!o)throw new Error("Phase not found.");o.chapterIds.push(e),n.chapterIds=Q(n.phases),n.updatedAt=new Date().toISOString(),a.stories[n.storyId].updatedAt=n.updatedAt,q(a)},async moveChapter(t,e,r){const a=P();ve(a,t);const n=a.arcs[t];if(!n)throw new Error("Arc not found.");const o=n.phases.map(d=>({...d,chapterIds:[...d.chapterIds??[]]})),s=o.findIndex(d=>d.chapterIds.includes(e));if(s<0)throw new Error("Chapter phase not found.");const i=o[s].chapterIds.indexOf(e);if(r==="up")if(i>0)o[s].chapterIds=_t(o[s].chapterIds,i,i-1);else if(s>0)o[s].chapterIds.shift(),o[s-1].chapterIds.push(e);else return;else if(r==="down")if(i<o[s].chapterIds.length-1)o[s].chapterIds=_t(o[s].chapterIds,i,i+1);else if(s<o.length-1)o[s].chapterIds.pop(),o[s+1].chapterIds.unshift(e);else return;else throw new Error("Unknown chapter move direction.");const l=new Date().toISOString();n.phases=o,n.chapterIds=Q(o),n.updatedAt=l,a.stories[n.storyId].updatedAt=l,q(a)},async transferChapter(t,e,r){const a=P(),n=a.chapters[t],o=a.arcs[e];if(!n)throw new Error("Chapter not found.");if(!o)throw new Error("Target arc not found.");ve(a,n.arcId),ve(a,e);const s=a.arcs[n.arcId],i=a.arcs[e];if(!(i.phases??[]).find(u=>u.id===r))throw new Error("Target phase not found.");const d=new Date().toISOString();return s&&(s.chapterIds=(s.chapterIds??[]).filter(u=>u!==t),s.phases=(s.phases??[]).map(u=>({...u,chapterIds:(u.chapterIds??[]).filter(p=>p!==t)})),s.updatedAt=d,a.stories[s.storyId]&&(a.stories[s.storyId].updatedAt=d)),i.phases=(i.phases??[]).map(u=>u.id===r?{...u,chapterIds:[...u.chapterIds??[],t]}:u),i.chapterIds=Q(i.phases),i.updatedAt=d,a.stories[i.storyId]&&(a.stories[i.storyId].updatedAt=d),a.chapters[t]={...n,arcId:e,updatedAt:d},q(a),a.chapters[t]},async reorderPhaseChapters(t,e,r){const a=P();ve(a,t);const n=a.arcs[t],o=n.phases.find(s=>s.id===e);if(!o)throw new Error("Phase not found.");o.chapterIds=[...r],n.chapterIds=Q(n.phases),n.updatedAt=new Date().toISOString(),a.stories[n.storyId].updatedAt=n.updatedAt,q(a)},async deleteChapter(t){const e=P(),r=e.chapters[t];if(!r)return;const a=e.arcs[r.arcId];if(a){a.chapterIds=(a.chapterIds??[]).filter(o=>o!==t),a.phases=(a.phases??[]).map(o=>({...o,chapterIds:(o.chapterIds??[]).filter(s=>s!==t)})),a.updatedAt=new Date().toISOString();const n=e.stories[a.storyId];n&&(n.updatedAt=a.updatedAt)}delete e.chapters[t],q(e)},async deleteArc(t){const e=P(),r=e.arcs[t];if(!r)return;for(const n of r.chapterIds??[])delete e.chapters[n];const a=e.stories[r.storyId];a&&(a.arcIds=(a.arcIds??[]).filter(n=>n!==t),a.updatedAt=new Date().toISOString()),delete e.arcs[t],q(e)},async deleteStory(t){const e=P(),r=e.stories[t];if(r){for(const a of r.arcIds??[]){const n=e.arcs[a];for(const o of n?.chapterIds??[])delete e.chapters[o];delete e.arcs[a]}delete e.stories[t],q(e)}}}}function re(t){return{...t,coverImageUrl:t.coverImageUrl??"",coverImageMode:yt(t.coverImageMode),pendingTransfer:t.pendingTransfer??null,pendingTransferEmailLower:t.pendingTransferEmailLower??"",pendingTransferStatus:t.pendingTransferStatus??"",arcIds:t.arcIds??[],tags:t.tags??[],editorEmails:t.editorEmails??[],arcs:(t.arcIds??[]).map(e=>({id:e}))}}function O(t){return t.exists()?{id:t.id,...t.data()}:null}function Ft(t,e){const r=new Map(e.map((a,n)=>[a,n]));return[...t].sort((a,n)=>(r.get(a.id)??0)-(r.get(n.id)??0))}async function K(t,e){const r=await R(b(t,"stories",e)),a=O(r);if(!a)return null;const n=await be(Pe(Se(t,"arcs"),we("storyId","==",e))),o=[];for(const l of Ft(n.docs.map(d=>({id:d.id,...d.data(),chapterIds:d.data().chapterIds??[]})),a.arcIds??[])){const d=ee(l);o.push(d)}const s=await Promise.all(o.map(async l=>{const d=await be(Pe(Se(t,"chapters"),we("arcId","==",l.id)));return[l.id,Ft(d.docs.map(u=>Ie({id:u.id,...u.data()})),l.chapterIds??[])]})),i=Object.fromEntries(s);return{...re(a),tags:a.tags??[],arcIds:a.arcIds??[],arcs:o.map(l=>({...l,chapterIds:l.chapterIds??[],phases:l.phases.map(d=>({...d,chapters:(i[l.id]??[]).filter(u=>(d.chapterIds??[]).includes(u.id))})),chapters:i[l.id]??[]}))}}async function Wa(t,e){if(!e?.id)return;const r=b(t,"users",e.id),a=await R(r),n=a.exists()?a.data():{},o=e.email??n.email??"",s={id:e.id,name:e.name??n.name??"Creator",email:o,emailLower:j(o),penName:e.penName??n.penName??"",structureView:e.structureView??n.structureView??"list",updatedAt:new Date().toISOString()};if(a.exists()){await A(r,s);return}await Ot(r,{...s,createdAt:new Date().toISOString()})}function mn(t){const e=t.db;return{mode:"firebase",async getUserProfile(r){if(!r)return null;const a=await R(b(e,"users",r));return O(a)},async updateUserProfile(r,a){const n=b(e,"users",r),o=await R(n),s={id:r,updatedAt:new Date().toISOString(),...a,emailLower:j(a.email??(o.exists()?o.data().email:""))};o.exists()?await A(n,s):await Ot(n,{createdAt:new Date().toISOString(),...s});const i=await R(n),l=O(i),d=l?.penName?.trim()||l?.name||"Creator",u=await be(Pe(Se(e,"stories"),we("creatorId","==",r)));return await Promise.all(u.docs.map(p=>A(b(e,"stories",p.id),{creatorName:d}))),l},async listIncomingStoryTransfers(r){const a=j(r);return a?(await be(Pe(Se(e,"stories"),we("pendingTransferStatus","==","pending"),we("pendingTransferEmailLower","==",a)))).docs.map(o=>re({id:o.id,...o.data()})).sort((o,s)=>String(s.updatedAt).localeCompare(String(o.updatedAt))):[]},async listCreatorStories(r){return r?(await be(Pe(Se(e,"stories"),we("creatorId","==",r)))).docs.map(n=>re({id:n.id,...n.data()})).sort((n,o)=>String(o.updatedAt).localeCompare(String(n.updatedAt))):[]},async listEditorStories(r){const a=j(r);return a?(await be(Pe(Se(e,"stories"),we("editorEmails","array-contains",a)))).docs.map(o=>re({id:o.id,...o.data()})).sort((o,s)=>String(s.updatedAt).localeCompare(String(o.updatedAt))):[]},async listBrowserStories(){return(await be(Pe(Se(e,"stories"),we("visibility","==","public")))).docs.map(a=>re({id:a.id,...a.data()})).sort((a,n)=>a.creatorName.localeCompare(n.creatorName)||a.title.localeCompare(n.title))},async listAllStories(){return(await be(Se(e,"stories"))).docs.map(a=>re({id:a.id,...a.data()})).sort((a,n)=>String(n.updatedAt).localeCompare(String(a.updatedAt)))},async getStory(r){return K(e,r)},async getArc(r){const a=await R(b(e,"arcs",r)),n=O(a),o=n?ee(n):null;if(!o)return null;const s=await be(Pe(Se(e,"chapters"),we("arcId","==",r)));return{...o,chapterIds:o.chapterIds??[],phases:o.phases.map(i=>({...i,chapters:Ft(s.docs.map(l=>Ie({id:l.id,...l.data()})).filter(l=>(i.chapterIds??[]).includes(l.id)),i.chapterIds??[])})),chapters:Ft(s.docs.map(i=>Ie({id:i.id,...i.data()})),o.chapterIds??[])}},async getChapter(r){const a=await R(b(e,"chapters",r)),n=O(a);return n?Ie(n):null},async createStory({creatorId:r,creatorName:a,title:n,tags:o,visibility:s}){const i=pe("story"),l=new Date().toISOString(),d={id:i,title:n,coverImageUrl:"",coverImageMode:"fill",tags:o,visibility:s,creatorId:r,creatorName:a,editorEmails:[],arcIds:[],createdAt:l,updatedAt:l};return await Ot(b(e,"stories",i),d),await Wa(e,{id:r,name:a}),re(d)},async updateStory(r,a){return await A(b(e,"stories",r),{...a,updatedAt:new Date().toISOString()}),K(e,r)},async addStoryEditor(r,a){const n=j(a);if(!n)throw new Error("Enter a valid editor email.");const o=await K(e,r);if(!o)throw new Error("Story not found.");const s=[...new Set([...o.editorEmails??[],n])];return await A(b(e,"stories",r),{editorEmails:s,updatedAt:new Date().toISOString()}),K(e,r)},async removeStoryEditor(r,a){const n=j(a);if(!n)throw new Error("Choose an editor to remove.");const o=await K(e,r);if(!o)throw new Error("Story not found.");const s=(o.editorEmails??[]).filter(i=>j(i)!==n);return await A(b(e,"stories",r),{editorEmails:s,updatedAt:new Date().toISOString()}),K(e,r)},async requestStoryTransfer(r,a,n){const o=j(a);if(!o)throw new Error("Enter a valid Gmail address.");return await A(b(e,"stories",r),{pendingTransfer:{targetEmail:String(a).trim(),targetEmailLower:o,requestedBy:n?.id??"",requestedByName:n?.name??"Creator",requestedAt:new Date().toISOString(),status:"pending"},pendingTransferEmailLower:o,pendingTransferStatus:"pending",updatedAt:new Date().toISOString()}),K(e,r)},async cancelStoryTransfer(r){return await A(b(e,"stories",r),{pendingTransfer:null,pendingTransferEmailLower:"",pendingTransferStatus:"",updatedAt:new Date().toISOString()}),K(e,r)},async acceptStoryTransfer(r,a){const n=await K(e,r);if(!n)throw new Error("Story not found.");if(!jt(n,a?.email))throw new Error("This transfer request is no longer available.");j(a?.email),await Wa(e,a);const o=await R(b(e,"users",a.id)),s=O(o)??a,i=s.penName?.trim()||s.name||a.name||"Creator",l=new Date().toISOString();return await A(b(e,"stories",r),{creatorId:a.id,creatorName:i,pendingTransfer:null,pendingTransferEmailLower:"",pendingTransferStatus:"",updatedAt:l}),K(e,r)},async declineStoryTransfer(r,a){const n=await K(e,r);if(!n)throw new Error("Story not found.");if(!jt(n,a))throw new Error("This transfer request is no longer available.");return await A(b(e,"stories",r),{pendingTransfer:null,pendingTransferEmailLower:"",pendingTransferStatus:"",updatedAt:new Date().toISOString()}),K(e,r)},async createArc(r,a){const n=b(e,"stories",r),o=await R(n),s=O(o);if(!s)throw new Error("Story not found.");const i=pe("arc"),l=new Date().toISOString(),d={id:i,storyId:r,title:a,coverImageUrl:"",coverImageMode:"fill",chapterIds:[],soundtracks:[],phases:[ba()],createdAt:l,updatedAt:l};return await Ot(b(e,"arcs",i),d),await A(n,{arcIds:[...s.arcIds??[],i],updatedAt:l}),d},async updateArc(r,a){const n=b(e,"arcs",r),o=new Date().toISOString();await A(n,{...a,updatedAt:o});const s=await R(n),i=O(s);return i?.storyId&&await A(b(e,"stories",i.storyId),{updatedAt:o}),this.getArc(r)},async reorderArcs(r,a){await A(b(e,"stories",r),{arcIds:a,updatedAt:new Date().toISOString()})},async createChapter(r,a){const[n]=await this.createChapters(r,[{title:a}]);return n},async createChapters(r,a,n){const o=b(e,"arcs",r);return Qr(e,async s=>{const i=O(await s.get(o));if(!i||n&&i.storyId!==n)throw new Error("Arc not found.");const l=new Date().toISOString(),{chapters:d,arcPatch:u}=ar(i,a,l);if(d.length){for(const p of d)s.set(b(e,"chapters",p.id),p);s.update(o,u),s.update(b(e,"stories",i.storyId),{updatedAt:l})}return d})},async updateChapter(r,a){const n=b(e,"chapters",r),o=new Date().toISOString();await A(n,{...a,updatedAt:o});const s=await R(n),i=O(s);if(i?.arcId){const l=await R(b(e,"arcs",i.arcId)),d=O(l);d&&(await A(b(e,"arcs",d.id),{updatedAt:o}),await A(b(e,"stories",d.storyId),{updatedAt:o}))}return this.getChapter(r)},async updateChapterEngagement(r,a){const n=b(e,"chapters",r);return await A(n,{...a,updatedAt:new Date().toISOString()}),this.getChapter(r)},async updateChapterOrder(r,a){const n=b(e,"arcs",r),o=new Date().toISOString();await A(n,{chapterIds:a,updatedAt:o});const s=await R(n),i=O(s);i?.storyId&&await A(b(e,"stories",i.storyId),{updatedAt:o})},async createPhase(r,a){const n=b(e,"arcs",r),o=await R(n),s=O(o),i=s?ee(s):null;if(!i)throw new Error("Arc not found.");const l={id:pe("phase"),title:a?.trim()||"New Phase",chapterIds:[]},d=[...i.phases,l],u=new Date().toISOString();return await A(n,{phases:d,chapterIds:Q(d),updatedAt:u}),await A(b(e,"stories",i.storyId),{updatedAt:u}),l},async renamePhase(r,a,n){const o=b(e,"arcs",r),s=await R(o),i=O(s),l=i?ee(i):null;if(!l)throw new Error("Arc not found.");const d=l.phases.find(h=>h.id===a);if(!d)throw new Error("Phase not found.");const u=n?.trim()??"";let p;if(u)p=l.phases.map(h=>h.id===a?{...h,title:u}:h);else if(l.phases.length<=1)p=l.phases.map(h=>h.id===a?{...h,title:vt}:h);else{const h=l.phases.findIndex($=>$.id===a),w=h<l.phases.length-1?h+1:h-1;p=l.phases.map(($,I)=>I===w?{...$,chapterIds:[...d.chapterIds??[],...$.chapterIds??[]]}:$).filter($=>$.id!==a)}const f=new Date().toISOString();return await A(o,{phases:p,chapterIds:Q(p),updatedAt:f}),await A(b(e,"stories",l.storyId),{updatedAt:f}),p.find(h=>h.id===a)},async moveChapterToPhase(r,a,n){const o=b(e,"arcs",r),s=await R(o),i=O(s),l=i?ee(i):null;if(!l)throw new Error("Arc not found.");const d=l.phases.map(f=>({...f,chapterIds:(f.chapterIds??[]).filter(h=>h!==a)})),u=d.find(f=>f.id===n);if(!u)throw new Error("Phase not found.");u.chapterIds.push(a);const p=new Date().toISOString();await A(o,{phases:d,chapterIds:Q(d),updatedAt:p}),await A(b(e,"stories",l.storyId),{updatedAt:p})},async moveChapter(r,a,n){const o=b(e,"arcs",r),s=await R(o),i=O(s),l=i?ee(i):null;if(!l)throw new Error("Arc not found.");const d=l.phases.map(h=>({...h,chapterIds:[...h.chapterIds??[]]})),u=d.findIndex(h=>h.chapterIds.includes(a));if(u<0)throw new Error("Chapter phase not found.");const p=d[u].chapterIds.indexOf(a);if(n==="up")if(p>0)d[u].chapterIds=_t(d[u].chapterIds,p,p-1);else if(u>0)d[u].chapterIds.shift(),d[u-1].chapterIds.push(a);else return;else if(n==="down")if(p<d[u].chapterIds.length-1)d[u].chapterIds=_t(d[u].chapterIds,p,p+1);else if(u<d.length-1)d[u].chapterIds.pop(),d[u+1].chapterIds.unshift(a);else return;else throw new Error("Unknown chapter move direction.");const f=new Date().toISOString();await A(o,{phases:d,chapterIds:Q(d),updatedAt:f}),await A(b(e,"stories",l.storyId),{updatedAt:f})},async transferChapter(r,a,n){const o=b(e,"chapters",r),s=await R(o),i=O(s);if(!i)throw new Error("Chapter not found.");const l=b(e,"arcs",i.arcId),d=b(e,"arcs",a),[u,p]=await Promise.all([R(l),R(d)]),f=O(u),h=O(p),w=f?ee(f):null,$=h?ee(h):null;if(!w)throw new Error("Source arc not found.");if(!$)throw new Error("Target arc not found.");if(!($.phases??[]).find(T=>T.id===n))throw new Error("Target phase not found.");const g=w.phases.map(T=>({...T,chapterIds:(T.chapterIds??[]).filter(y=>y!==r)})),k=$.phases.map(T=>T.id===n?{...T,chapterIds:[...T.chapterIds??[],r]}:T),S=new Date().toISOString();return await Promise.all([A(l,{phases:g,chapterIds:Q(g),updatedAt:S}),A(d,{phases:k,chapterIds:Q(k),updatedAt:S}),A(o,{arcId:a,updatedAt:S})]),await Promise.all([A(b(e,"stories",w.storyId),{updatedAt:S}),A(b(e,"stories",$.storyId),{updatedAt:S})]),this.getChapter(r)},async reorderPhaseChapters(r,a,n){const o=b(e,"arcs",r),s=await R(o),i=O(s),l=i?ee(i):null;if(!l)throw new Error("Arc not found.");const d=l.phases.map(p=>p.id===a?{...p,chapterIds:[...n]}:p),u=new Date().toISOString();await A(o,{phases:d,chapterIds:Q(d),updatedAt:u}),await A(b(e,"stories",l.storyId),{updatedAt:u})},async deleteChapter(r){const a=await R(b(e,"chapters",r)),n=O(a);if(!n)return;const o=b(e,"arcs",n.arcId),s=await R(o),i=O(s),l=new Date().toISOString();i&&(await A(o,{chapterIds:(i.chapterIds??[]).filter(d=>d!==r),phases:(i.phases??[]).map(d=>({...d,chapterIds:(d.chapterIds??[]).filter(u=>u!==r)})),updatedAt:l}),await A(b(e,"stories",i.storyId),{updatedAt:l})),await Je(b(e,"chapters",r))},async deleteArc(r){const a=await R(b(e,"arcs",r)),n=O(a);if(!n)return;for(const l of n.chapterIds??[])await Je(b(e,"chapters",l));const o=b(e,"stories",n.storyId),s=await R(o),i=O(s);i&&await A(o,{arcIds:(i.arcIds??[]).filter(l=>l!==r),updatedAt:new Date().toISOString()}),await Je(b(e,"arcs",r))},async deleteStory(r){const a=await K(e,r);if(a){for(const n of a.arcs??[]){for(const o of n.chapters??[])await Je(b(e,"chapters",o.id));await Je(b(e,"arcs",n.id))}await Je(b(e,"stories",r))}}}}async function hn(t){return t?.mode==="firebase"&&t.db?mn(t):pn()}let Le,Qe,Ht="",_e,zt=!1;const Me=new Map;function je(t){return/\.(gif|webp)(?:$|[?#])/i.test(String(t??""))}function ye(t){return t?.dataset.readerAnimation||t?.currentSrc||t?.src||""}function rr(t,e){const r=`<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${e}"/>`;return`data:image/svg+xml,${encodeURIComponent(r)}`}const Ya=rr(640,480);function fn(t){for(const e of Me.keys())e.isConnected||(_e?.unobserve(e),Me.delete(e));for(const e of t.querySelectorAll("img[data-reader-animation]"))Me.has(e)||(Me.set(e,Ya),e.loading="eager",e.src=Ya,e.addEventListener("load",()=>{e.currentSrc!==e.dataset.readerAnimation||!e.naturalWidth||Me.set(e,rr(e.naturalWidth,e.naturalHeight))}),_e??=new IntersectionObserver(r=>{if(!zt)for(const{target:a,isIntersecting:n}of r){if(!a.isConnected)continue;const o=n?a.dataset.readerAnimation:Me.get(a);o&&a.getAttribute("src")!==o&&(a.src=o)}},{rootMargin:"160px 0px"}),zt||_e.observe(e))}function Ka(t){zt=t,t&&_e?.disconnect();for(const[e,r]of Me)t?e.src=r:_e?.observe(e)}function gn(){const t=Ht===window.location.hash;return Ht="",t}function nr(t,e,r,a=document.body){const n=document.createElement("dialog");return n.className=t,n.setAttribute("aria-label",e),n.innerHTML=r,a.append(n),n.showModal(),n}function or(t){document.fullscreenElement===t&&document.exitFullscreen().catch(()=>{})}function sr(t){return t.requestFullscreen?t.requestFullscreen({navigationUI:"hide"}):Promise.reject(new Error("Fullscreen is unavailable"))}function ma(t,e=t){const r=ye(t);if(!r||Qe)return;const a=Le&&document.fullscreenElement===document.documentElement?document.documentElement:void 0,n=!!Le,o=nr(`reader-overlay image-viewer${n?" cinematic-image-viewer":""}`,"Chapter image",`
    <div class="image-viewer-screen">
      <img alt="" />
      <div class="image-viewer-controls">
        <a class="image-original" target="_blank" rel="noopener noreferrer" hidden>Open original</a>
        <button type="button" class="overlay-button" autofocus>${n?'<span aria-hidden="true">×</span> ':""}Close image</button>
      </div>
      <p class="image-viewer-message" role="status" hidden></p>
    </div>`,a?Le.screen:void 0),s=o.firstElementChild,i=s.querySelector("img"),l=s.querySelector(".image-original"),d=s.querySelector(".image-viewer-message");let u=!!a;const p=(h=!0)=>{document.removeEventListener("fullscreenchange",f),document.fullscreenElement||Le?.preserveOnImageClose(),or(s),o.close(),o.remove(),Qe=void 0,h&&e.isConnected&&e.focus({preventScroll:!0})},f=()=>{document.fullscreenElement===s||a&&document.fullscreenElement===a?u=!0:u&&p()};Qe={close:p},s.querySelector("button").addEventListener("click",()=>p()),o.addEventListener("cancel",h=>{h.preventDefault(),p()}),document.addEventListener("fullscreenchange",f),i.alt=t.alt||"",l.href=r,i.addEventListener("error",()=>{l.hidden=!1,d.hidden=!1,d.textContent="This image could not be loaded."},{once:!0}),i.src=r,a||sr(s).catch(()=>{o.isConnected&&(l.hidden=!1,d.hidden=!1,d.textContent="Native fullscreen is unavailable in this browser view.")})}function Ga(t){t.preventDefault(),ma(t.currentTarget)}function ir(t=document){fn(t);for(const e of t.querySelectorAll(".chapter-image-frame > img, .reader-assets .asset-item > img"))e.dataset.fullscreenImage||(e.dataset.fullscreenImage="true",e.tabIndex=0,e.setAttribute("role","button"),e.setAttribute("aria-label",e.alt?`View fullscreen: ${e.alt}`:"View image fullscreen"),e.addEventListener("click",Ga),e.addEventListener("keydown",r=>{(r.key==="Enter"||r.key===" ")&&Ga(r)}))}function vn(t,e){const r=new Set(e),a=new Set(t.querySelectorAll(".chapter-image-frame, .music-cue, .music-end-cue, .chapter-video, button, iframe, video, audio, script, style")),n=new Set,o=[],s=[];let i=-1;for(const d of[...r,...a])for(let u=d.parentElement;u&&u!==t;u=u.parentElement)n.add(u);const l=d=>{if(r.has(d))i+=1;else{if(a.has(d))return;if(n.has(d))[...d.childNodes].forEach(l);else if(d instanceof HTMLElement&&d.textContent.trim())o.push({node:d,scene:i});else if(d.nodeType===Node.TEXT_NODE&&d.textContent.trim()){const u=document.createElement("span");d.before(u),u.append(d),o.push({node:u,scene:i}),s.push(u)}}};return[...t.childNodes].forEach(l),{focus(d){for(const u of o)u.node.classList.toggle("cinematic-inactive-text",u.scene!==d),u.node.classList.toggle("cinematic-future-text",u.scene>d)},restore(){for(const{node:d}of o)d.classList.remove("cinematic-inactive-text","cinematic-future-text");for(const d of s)d.replaceWith(...d.childNodes)}}}function yn(t,e){const r=t.closest(".chapter-reader"),a=r?.querySelector(".folio-prose");if(!a||Le)return;const n=r.querySelector(".chapter-masthead"),o=n.querySelector(".archive-cover"),s=[...a.querySelectorAll(".chapter-image-frame")].filter(C=>ye(C.querySelector("img"))),i=s.map(C=>C.querySelector("img")),l=o||i[0],d=getComputedStyle(a),u=["--reader-font-size","--reader-line-height","--reader-width"].map(C=>[C,d.getPropertyValue(C)]),p=document.createComment("chapter prose"),f=window.scrollY,h=window.innerHeight*.36,w=h>=a.getBoundingClientRect().top,$=[...a.querySelectorAll("p, h2, h3, h4, .dialog-block, .chapter-image-frame")],I=$.find(C=>C.getBoundingClientRect().bottom>h),g=nr("reader-overlay cinematic-reader","Cinematic Mode",`
    <div class="cinematic-screen">
      <header class="cinematic-bar">
        <strong class="cinematic-identity"></strong>
        <div class="cinematic-actions">
          <button type="button" class="cinematic-focus-toggle" aria-pressed="false" title="Keep all scene text in focus">Clear text</button>
          <details class="cinematic-scenes" hidden>
            <summary>Scenes</summary>
            <ol aria-label="Jump to a scene"></ol>
          </details>
          <div class="cinematic-audio-slot"></div>
          <button type="button" class="cinematic-exit" aria-label="Exit cinematic mode" autofocus>
            <span class="cinematic-exit-icon" aria-hidden="true">×</span> Exit<span class="cinematic-exit-long"> cinematic mode</span>
          </button>
        </div>
        <progress max="100" value="0" aria-label="Cinematic reading progress"></progress>
      </header>
      <div class="cinematic-scroll" tabindex="0" aria-label="Chapter text">
        <header class="cinematic-overture">
          <img class="cinematic-opening-art" alt="" />
          <div class="cinematic-opening-copy">
            <button class="cinematic-start" type="button">Start reading <span aria-hidden="true"></span></button>
          </div>
        </header>
        <div class="cinematic-grid">
          <div class="cinematic-atmosphere" aria-hidden="true"></div>
          <figure class="cinematic-art">
            <button class="cinematic-photo" type="button" aria-label="View artwork fullscreen" title="View artwork fullscreen">
              <img alt="" />
              <span class="cinematic-expand" aria-hidden="true">⛶</span>
            </button>
            <figcaption>
              <span class="cinematic-caption"></span>
            </figcaption>
          </figure>
          <article class="cinematic-column" tabindex="-1" aria-label="Chapter text">
            <p class="cinematic-scene-status" role="status" hidden></p>
            <div class="cinematic-text"></div>
            <div class="cinematic-tail" aria-hidden="true"></div>
          </article>
        </div>
      </div>
    </div>`),k=g.firstElementChild;for(const[C,M]of u)k.style.setProperty(C,M);const S=g.querySelector(".cinematic-scroll"),T=g.querySelector(".cinematic-grid"),y=g.querySelector(".cinematic-column"),E=g.querySelector(".cinematic-overture"),B=E.querySelector("img"),z=E.querySelector("button"),U=g.querySelector(".cinematic-art"),Z=U.querySelector("button"),ae=Z.querySelector("img"),De=U.querySelector(".cinematic-caption"),ta=g.querySelector(".cinematic-atmosphere"),wt=g.querySelector(".cinematic-scenes"),aa=g.querySelector(".cinematic-focus-toggle"),Aa=wt.querySelector("summary"),Fr=wt.querySelector("ol"),ot=y.querySelector(".cinematic-scene-status"),Hr=g.querySelector("progress"),zr=g.querySelector(".cinematic-exit"),Ta=r.querySelectorAll(".breadcrumbs a")[1]?.textContent||"Ulunavir Tales",St=g.querySelector(".cinematic-identity"),$t=n.querySelector("h1").cloneNode(!0);$t.id="cinematic-chapter-title",St.textContent=Ta,g.setAttribute("aria-labelledby",$t.id),z.before(n.querySelector(".folio-kicker").cloneNode(!0),$t,n.querySelector(".archive-hero-content > p").cloneNode(!0)),E.classList.toggle("has-opening-art",!!l),l&&(B.addEventListener("error",()=>E.classList.remove("has-opening-art"),{once:!0}),B.src=ye(l));const xa=r.querySelector(".folio-pager").cloneNode(!0);xa.addEventListener("click",C=>{const M=C.target.closest(".folio-neighbor");M&&C.button===0&&!C.ctrlKey&&!C.metaKey&&!C.shiftKey&&!C.altKey&&(Ht=M.hash)});const It=y.querySelector(".cinematic-tail");It.before(xa),a.before(p),g.querySelector(".cinematic-text").append(a);const st=r.querySelector(".reader-audio"),Pa=document.createComment("chapter audio");if(st){st.before(Pa);const C=document.createElement("details");C.className="cinematic-audio";const M=document.createElement("summary");M.textContent="Audio",C.append(M,st),g.querySelector(".cinematic-audio-slot").append(C)}const Wr=o&&ye(o)!==ye(i[0])?o:null,Ma=[...a.querySelectorAll(".chapter-image-frame, .music-cue[data-music-trigger], .music-end-cue[data-music-end]")].at(-1);for(const C of s)C.classList.add("cinematic-image-marker");Ka(!0);const La=s.length?vn(a,s):null;s.length||(aa.hidden=!0);let Ye=!1;try{Ye=localStorage.getItem("ulunavir-cinema-clear-text")==="true"}catch{}const Na=()=>{k.classList.toggle("cinematic-text-clear",Ye),aa.setAttribute("aria-pressed",String(Ye))};Na(),aa.addEventListener("click",()=>{Ye=!Ye,Na();try{localStorage.setItem("ulunavir-cinema-clear-text",String(Ye))}catch{}}),!o&&!i.length&&(U.hidden=!0);const kt=s.filter(C=>C.parentElement===a),Yr=kt[Math.min(4,Math.floor(kt.length/2))],fe=kt.length>=3?[Yr,...kt.slice(1)].find(C=>!je(ye(C.querySelector("img")))):null;let X,ra,na;if(fe){const C=fe.querySelector("img");fe.classList.add("cinematic-featured-marker"),X=document.createElement("button"),X.type="button",X.className="cinematic-featured-image",X.setAttribute("aria-label",C.alt?`View scene artwork: ${C.alt}`:"View featured artwork");const M=document.createElement("img");M.className="cinematic-featured-artwork",M.alt="",M.decoding="async",M.loading="lazy";const Y=document.createElement("span");Y.className="cinematic-featured-label",Y.textContent=`Scene ${s.indexOf(fe)+1}`;const V=document.createElement("span");V.className="cinematic-expand",V.setAttribute("aria-hidden","true"),V.textContent="⛶",X.append(M,Y,V),fe.append(X),X.addEventListener("click",()=>ma(C,X)),M.addEventListener("error",()=>{Y.textContent="View original artwork",X.classList.add("has-no-art")}),M.src=ye(C)}let Ct,ge;const Et=document.documentElement;let At=document.fullscreenElement===Et,Tt=0,qa=0,it,Ua,Ra,Oa;const xt=window.matchMedia("(prefers-reduced-motion: reduce)"),Pt=window.matchMedia("(max-width: 760px)"),oa=(C,M=0,Y="instant")=>{const V=S.scrollTop+C.getBoundingClientRect().top-S.getBoundingClientRect().top-M;S.scrollTo({top:V,behavior:Y})},Da=()=>{Tt=0;const C=S.clientHeight,M=S.getBoundingClientRect().top,Y=k.getBoundingClientRect().bottom,V=Math.max(0,Math.round(Y-k.clientHeight*.33-M)),Be=Pt.matches&&!U.hidden?Math.min(U.offsetHeight,Math.max(0,V-1)):0;if(Ma){const F=parseFloat(getComputedStyle(y).paddingBottom),de=It.getBoundingClientRect().top+F-Ma.getBoundingClientRect().top,Ge=`${Math.max(0,Math.ceil(C-V+4-de))}px`;It.style.height!==Ge&&(It.style.height=Ge)}const ie=`-${Be}px 0px -${Math.max(0,C-V)}px 0px`;ie!==Oa&&(Oa=ie,e(S,ie));const H=T.getBoundingClientRect();if(fe){const F=fe.getBoundingClientRect(),de=U.getBoundingClientRect(),Ae=(de.top+de.bottom)/2,Ge=F.top<=Ae&&F.bottom>=Ae,Lt=H.left-F.left;ra!==Lt&&(ra=Lt,X.style.setProperty("--cinematic-cut-left",`${ra}px`)),na!==H.width&&(na=H.width,X.style.setProperty("--cinematic-cut-width",`${na}px`)),Z.toggleAttribute("inert",Ge),U.classList.toggle("cinematic-art-obscured",Ge)}const _a=H.top,sa=_a<=M+S.clientHeight*.24?$t.textContent:Ta;St.textContent!==sa&&(St.textContent=sa),St.title=sa;const Kr=M+V;let Ve=-1;for(let F=0;F<s.length&&!(s[F].getBoundingClientRect().top>Kr);F++)Ve=F;it&&Math.abs(S.scrollTop-it.scrollTop)<20?Ve=it.index:it=void 0;const ce=i[Ve]||Wr||i[0];if(ce&&ce!==Ct){Ct=ce;const F=ye(ce),de=new Image;de.src=F,de.decode().then(()=>{if(!g.isConnected||Ct!==ce)return;const Ae=ge;if(ge=null,je(F)||(ge=de.cloneNode(),ge.alt="",ge.draggable=!1,ta.append(ge),xt.matches||ge.animate([{opacity:0},{opacity:.38}],{duration:640,easing:"ease-out"})),Ae&&(xt.matches?Ae.remove():Ae.animate([{opacity:.38},{opacity:0}],{duration:640,easing:"ease-out",fill:"forwards"}).onfinish=()=>Ae.remove()),U.querySelector(".cinematic-dissolve")?.remove(),ae.naturalWidth&&!xt.matches&&!je(ae.src)&&!je(F)){const dt=ae.cloneNode();dt.className="cinematic-dissolve",dt.setAttribute("aria-hidden","true"),ae.after(dt);const Jr=dt.animate([{opacity:1},{opacity:0}],{duration:350,easing:"ease-out",fill:"forwards"});Jr.onfinish=()=>dt.remove()}U.hidden=!1,ot.hidden=!0,Z.disabled=!1,ae.src=F,ae.alt=ce.alt||"";const Lt=ce===o;De.textContent=Lt?"Cover artwork":ce.alt||"Chapter artwork"}).catch(()=>{!g.isConnected||Ct!==ce||(ge?.remove(),ge=void 0,ae.removeAttribute("src"),Z.disabled=!0,De.textContent="Artwork unavailable",i.length<2&&(U.hidden=!0,ot.hidden=!1,ot.textContent="The illustration for this scene could not be loaded."))})}const ct=ce===o?-1:Math.max(Ve,0);Ua!==Ve&&(Ua=Ve,La?.focus(Ve)),i.length>1&&Ra!==ct&&(Ra=ct,Aa.textContent=ct<0?"Scenes":`Scene ${ct+1}/${i.length}`,Va.forEach((F,de)=>{de===ct?F.setAttribute("aria-current","true"):F.removeAttribute("aria-current")}));const ia=S.scrollTop+_a-M,Fa=S.scrollHeight-S.clientHeight-ia,Gr=Fa>1?(S.scrollTop-ia)/Fa:+(S.scrollTop>=ia-2);Hr.value=Math.round(100*Math.max(0,Gr))},Ke=()=>{Tt||(Tt=requestAnimationFrame(Da))},Ba=new ResizeObserver(Ke);for(const C of[S,U,a])Ba.observe(C);const Va=i.length>1?i.map((C,M)=>{const Y=document.createElement("li"),V=document.createElement("button");V.type="button";const Be=ye(C);if(je(Be)){const H=document.createElement("span");H.className="cinematic-scene-motion",H.setAttribute("aria-hidden","true"),H.textContent="▶",V.append(H)}else{const H=document.createElement("img");H.alt="",H.loading="lazy",H.decoding="async",H.src=Be,H.addEventListener("error",()=>{H.style.visibility="hidden"},{once:!0}),V.append(H)}const ie=document.createElement("span");return ie.textContent=C.alt||`Scene ${M+1}`,V.append(ie),V.addEventListener("click",()=>{wt.open=!1,oa(s[M],s[M]===fe?0:Pt.matches?U.offsetHeight+16:28),it={index:M,scrollTop:S.scrollTop},Aa.focus({preventScroll:!0}),Ke()}),Fr.append(Y),Y.append(V),V}):[];wt.hidden=Va.length===0;const Mt=(C=!0,M=!1)=>{Qe?.close(!1);const Y=Math.abs(S.scrollTop-qa)>16,V=S.getBoundingClientRect().top+(Pt.matches?U.offsetHeight:0),Be=Y&&T.getBoundingClientRect().top<=V?$.find(ie=>ie.getBoundingClientRect().bottom>V+30):null;cancelAnimationFrame(Tt),Ba.disconnect(),window.removeEventListener("resize",Ke),document.removeEventListener("fullscreenchange",ja),M||or(Et),p.replaceWith(a),La?.restore(),st&&Pa.replaceWith(st),X?.remove(),fe?.classList.remove("cinematic-featured-marker");for(const ie of s)ie.classList.remove("cinematic-image-marker");g.close(),g.remove(),Le=void 0,C&&t.isConnected&&(t.focus({preventScroll:!0}),Be?Be.scrollIntoView({block:"center"}):window.scrollTo(0,f),Ka(!1),e())},ja=()=>{document.fullscreenElement===Et?At=!0:At&&!Qe&&!document.fullscreenElement&&Mt()};Le={screen:k,close:Mt,preserveOnImageClose:()=>{At=!1}},zr.addEventListener("click",()=>Mt()),z.addEventListener("click",()=>{y.focus({preventScroll:!0}),oa(T,0,xt.matches?"instant":"smooth")}),Z.addEventListener("click",()=>ma(ae,Z)),ae.addEventListener("error",()=>{Z.disabled=!0,De.textContent="Artwork unavailable",i.length<2&&(U.hidden=!0,ot.hidden=!1,ot.textContent="The illustration for this scene could not be loaded.")}),g.addEventListener("cancel",C=>{C.preventDefault(),Mt()}),S.addEventListener("scroll",Ke,{passive:!0}),document.addEventListener("fullscreenchange",ja),window.addEventListener("resize",Ke),w&&I&&oa(I,Pt.matches?U.offsetHeight+18:30),S.focus({preventScroll:!0}),qa=S.scrollTop,Da(),At||sr(Et).then(()=>Ke()).catch(()=>{})}function bn(t=!1){Qe?.close(!1),Le?.close(!1,t),_e?.disconnect(),_e=void 0,Me.clear(),zt=!1,t||(Ht="")}const wn=20,cr=75e4,da=/^[a-z0-9][a-z0-9_-]{0,63}$/,Sn=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;function $n(t){if(typeof t!="string"||/[\s\[\]"<>\\]/.test(t))throw new Error("An image URL is missing or contains invalid characters.");const e=new URL(t);if(e.protocol!=="https:"||e.username||e.password||e.port||!/\.(?:jpe?g|png|gif|webp|avif)$/i.test(e.pathname))throw new Error("Use a direct HTTPS image URL.");return e.href.replace(/[()*]/g,r=>`%${r.charCodeAt(0).toString(16)}`)}function In(t,e,r){const a=JSON.parse(t.replace(/^\uFEFF/,""));if(a?.format!=="ulunavir-chapter"||a.version!==1)throw new Error("Expected an Ulunavir chapter file (version 1).");if(typeof a.importId!="string"||!Sn.test(a.importId))throw new Error("The chapter needs a valid importId UUID.");const n=typeof a.title=="string"?a.title.trim():"";if(!n||n.length>200||/[\r\n]/.test(n))throw new Error("Use a chapter title on one line, up to 200 characters.");if(typeof a.body!="string"||!a.body.trim()||!Array.isArray(a.images)||!Array.isArray(a.characters))throw new Error("A chapter needs Markdown text, a characters array, and an images array.");const o=e(a.characters),s=[],i=new Set,l=new Set;if(a.soundtracks!==void 0){if(!Array.isArray(a.soundtracks))throw new Error("Soundtracks must be an array.");for(const g of a.soundtracks){if(typeof g?.id!="string"||!da.test(g.id)||i.has(g.id)||typeof g.url!="string"||typeof g.label!="string"||!["soundtrack","ambience","sound-effect"].includes(g.trackType))throw new Error("Each soundtrack needs a unique ID, a URL, a label and a valid track type.");const k=r?.(g);if(!k)throw new Error(`Invalid soundtrack URL for ${g.id}.`);i.add(g.id),k.source==="mp3"&&l.add(g.id);const{id:S,url:T,label:y,trackType:E,volumeMultiplier:B}=k,z={};for(const[U,Z]of[["startSeconds",Number.isFinite(g.startSeconds)&&g.startSeconds>=0],["nextTrackId",typeof g.nextTrackId=="string"&&da.test(g.nextTrackId)],["resumeOnReturn",typeof g.resumeOnReturn=="boolean"]])if(g[U]!==void 0){if(!Z||k.source!=="mp3"||E==="sound-effect")throw new Error(`Invalid MP3 playback option ${U} for ${g.id}.`);z[U]=g[U]}s.push({id:S,url:T,label:y,trackType:E,volumeMultiplier:B,...z})}for(const g of s)if(g.nextTrackId&&!s.some(k=>k.id===g.nextTrackId&&k.id!==g.id&&k.trackType===g.trackType&&l.has(k.id)))throw new Error(`Invalid next MP3 track for ${g.id}.`)}const d=g=>g.trim().replace(/\s+/g," ").toLowerCase(),u=new Set(o.map(g=>d(g.dialogId))),p=new Map;for(const g of a.images){if(typeof g?.id!="string"||!da.test(g.id)||p.has(g.id)||typeof g.name!="string"||!g.name.trim())throw new Error("Every image needs a unique lowercase ID and a name.");try{p.set(g.id,{name:g.name.trim(),url:$n(g.url)})}catch(k){throw new Error(`Image ${g.id}: ${k.message}`)}}const f=new Set;let h=!1;const w=a.body.replace(/\r\n?/g,`
`).split(`
`),$=w.map((g,k)=>{if(/^\s*```/.test(g))return h=!h,g;if(h)return g;if(a.soundtracks!==void 0){for(const y of g.matchAll(/\[music:\s*([^\]]+)\]/gi))if(!i.has(y[1].trim()))throw new Error(`Line ${k+1}: unknown soundtrack ID.`)}const S=/^\s*\[dialog:\s*([^:\]\r\n]+?)(?:\s*:\s*([^\]\r\n]+?))?\][ \t]*(.*)$/i.exec(g);if(/^\s*\[dialog:/i.test(g)&&(!S||!u.has(d(S[1]))||!S[3].trim()))throw new Error(`Line ${k+1}: dialogue needs a known character ID and speech on the same line.`);const T=/^[ \t]*!\[([^\]]*)\]\(@image:([a-z0-9_-]+)\)[ \t]*$/.exec(g);if(T){const y=p.get(T[2]);if(!y)throw new Error(`Line ${k+1}: unknown image ID ${T[2]}.`);f.add(T[2]);const E=w[k-1]?.trim()?`
`:"",B=w[k+1]?.trim()?`
`:"";return`${E}![${T[1]}](${y.url})${B}`}if(/!\[|\]\(@image:/i.test(g))throw new Error(`Line ${k+1}: place chapter images on their own line with an @image reference.`);return g}).join(`
`);if(h)throw new Error("Close the Markdown code block before importing.");for(const g of p.keys())if(!f.has(g))throw new Error(`Image ${g} has no position in the chapter text.`);const I={importId:a.importId.toLowerCase(),title:n,body:$,characters:o,assets:[...p.values()],soundtracks:s};if(new TextEncoder().encode(JSON.stringify(I)).length>cr)throw new Error("The expanded chapter is too large. Split it into smaller chapters.");return I}const kn={VITE_APP_MODE:"firebase",VITE_FIREBASE_API_KEY:"AIzaSyC8-b4_lzrCk2RhsqSEMkcxNKgMzVx_WJ4",VITE_FIREBASE_APP_ID:"1:309677315541:web:ef90a15da4ee29c03fd95c",VITE_FIREBASE_AUTH_DOMAIN:"ulunavir-tales.firebaseapp.com",VITE_FIREBASE_MESSAGING_SENDER_ID:"309677315541",VITE_FIREBASE_PROJECT_ID:"ulunavir-tales",VITE_FIREBASE_STORAGE_BUCKET:"ulunavir-tales.firebasestorage.app"},ha={mode:"local",announcementApiUrl:"",publicAppUrl:"",firebase:{apiKey:"",authDomain:"",projectId:"",appId:"",storageBucket:"",messagingSenderId:""}};function Cn(){const t=kn??{};return{mode:t.VITE_APP_MODE??ha.mode,announcementApiUrl:t.VITE_ANNOUNCEMENT_API_URL??"",publicAppUrl:t.VITE_PUBLIC_APP_URL??"",firebase:{apiKey:t.VITE_FIREBASE_API_KEY??"",authDomain:t.VITE_FIREBASE_AUTH_DOMAIN??"",projectId:t.VITE_FIREBASE_PROJECT_ID??"",appId:t.VITE_FIREBASE_APP_ID??"",storageBucket:t.VITE_FIREBASE_STORAGE_BUCKET??"",messagingSenderId:t.VITE_FIREBASE_MESSAGING_SENDER_ID??""}}}function dr(){const t=globalThis.STORYFORGE_CONFIG??{},e=Cn();return{...ha,...e,...t,firebase:{...ha.firebase,...e.firebase,...t.firebase??{}}}}function En(t){return t.mode==="firebase"&&!!(t.firebase.projectId&&t.firebase.apiKey&&t.firebase.appId)}function An(){const t=dr();if(!En(t))return{mode:"local",auth:null,db:null,signIn:async()=>null,signOut:async()=>null,watchAuth:o=>(o(null),()=>{})};const e=Zr().length?Xr():en(t.firebase),r=tn(e),a=an(e),n=new rn;return n.addScope("email"),n.addScope("profile"),n.setCustomParameters({prompt:"select_account"}),{mode:"firebase",auth:r,db:a,signIn:async()=>(await dn(r,n)).user,signInWithRedirect:async()=>{await cn(r,n)},getRedirectUser:async()=>(await sn(r))?.user??null,signOut:async()=>on(r),watchAuth:o=>nn(r,o)}}function Yt(){return dr()}const Tn="yaslantr123@gmail.com";function xn(t){return String(t??"").trim().toLowerCase()===Tn}const _=document.querySelector("#app");let fa,lr;const x={soundtrack:{label:"Soundtrack",shortLabel:"Music",loop:!0,autoCue:!0},ambience:{label:"Ambience",shortLabel:"Ambience",loop:!0,autoCue:!0},"sound-effect":{label:"Sound Effect",shortLabel:"Effect",loop:!1,autoCue:!1}};function la(t){return{type:t,currentIndex:0,paused:!0,volume:t==="sound-effect"?85:70,mode:"idle",ready:!1,activeKey:"",nativeAudio:null,nativePositions:new Map,youtubePlayer:null,youtubePlayerHost:"",standbyPlayer:null,standbyPlayerHost:"",standbyTrackId:"",standbyStartSeconds:0,standbyReady:!1,standbyWarming:!1,standbyToken:0,standbyPauseTimer:null,currentCueIndex:-1,syncToken:0,manualPause:!1,recoveryTimer:null,recoveryAttempts:0,cueMode:!1}}const c={adapter:null,authClient:null,currentUser:JSON.parse(localStorage.getItem("storyforge-session")??"null"),route:{name:"home",params:{}},dragActive:!1,saveStatus:"",authError:"",authErrorCode:"",loadError:"",editorCharacters:[],soundtrack:{chapterId:"",queues:{soundtrack:[],ambience:[],"sound-effect":[]},cueTimelines:{soundtrack:[],ambience:[]},channels:{soundtrack:la("soundtrack"),ambience:la("ambience"),"sound-effect":la("sound-effect")},masterVolume:100,volumeOpen:"",cueObserver:null,editorMode:!1}},Pn="storyforge-soundtrack-state";function ur(){const t=Object.fromEntries(Object.entries(c.soundtrack.channels).map(([e,r])=>[e,{currentIndex:r.currentIndex,paused:r.paused,volume:r.volume}]));localStorage.setItem(Pn,JSON.stringify({chapterId:c.soundtrack.chapterId,masterVolume:c.soundtrack.masterVolume,channels:t}))}function Vt(t=D()){return t?t.penName?.trim()||t.name||"Creator":"Guest"}function Mn(t,e,r){const a=Yt().publicAppUrl?.trim(),n=`${window.location.origin}${window.location.pathname}`;return`${(a||n).replace(/#.*$/,"").replace(/\/?$/,"/")}#/stories/${encodeURIComponent(t)}/arcs/${encodeURIComponent(e)}/chapters/${encodeURIComponent(r)}?view=browser`}async function Ln({storyId:t,arcId:e,chapterId:r}){const a=Yt().announcementApiUrl?.trim();if(!a)return{skipped:!0,reason:"Announcement API is not configured."};const n=c.authClient?.auth?.currentUser;if(!n?.getIdToken)throw new Error("A Firebase sign-in is required for Discord announcements.");const o=await n.getIdToken(),s=await fetch(a,{method:"POST",headers:{Authorization:`Bearer ${o}`,"Content-Type":"application/json"},body:JSON.stringify({storyId:t,arcId:e,chapterId:r,chapterUrl:Mn(t,e,r)})}),i=await s.json().catch(()=>({}));if(!s.ok)throw new Error(i.error||`Announcement request failed (${s.status}).`);return i}function Nn(t){const e=Yt().announcementApiUrl?.trim();if(!e)return"";const r=new URL(e,window.location.href);return r.pathname=`/api/${t}`,r.search="",r.hash="",r.toString()}async function ua(t,e){const r=Nn("chapter-engagement");if(!r)throw new Error("Chapter engagement API is not configured.");const a=c.authClient?.auth?.currentUser;if(!a?.getIdToken)throw new Error("A Firebase sign-in is required for comments and reactions.");const n=await a.getIdToken(),o=await fetch(r,{method:"POST",headers:{Authorization:`Bearer ${n}`,"Content-Type":"application/json"},body:JSON.stringify({action:t,storyId:c.route.params.storyId,arcId:c.route.params.arcId,...e})}),s=await o.json().catch(()=>({}));if(!o.ok)throw new Error(s.error||`Chapter engagement request failed (${o.status}).`);return s}function et(t=D()){const e=t?.readerSettings??{};return{fontSize:Math.max(14,Math.min(24,Number(e.fontSize)||17)),lineHeight:Math.max(1.4,Math.min(2.4,Number(e.lineHeight)||1.85)),width:Math.max(620,Math.min(1200,Number(e.width)||920))}}function oe(t){return t?.published!==!1}function ht(t,e){return e||oe(t)}function me(t){c.currentUser=t,localStorage.setItem("storyforge-session",JSON.stringify(t))}function qn(){document.querySelectorAll(".modal-backdrop").forEach(t=>t.remove())}function G(t){const e=`#${t}`;if(window.location.hash===e){Xe(),window.scrollTo({top:0,left:0,behavior:"auto"});return}window.location.hash=t}function Un(){const t=window.location.hash.replace(/^#/,"")||"/",[e]=t.split("?"),r=e.split("/").filter(Boolean);return r.length===0?{name:"home",params:{}}:r[0]==="creator"?{name:"creator",params:{}}:r[0]==="browser"?{name:"browser",params:{}}:r[0]==="settings"?{name:"settings",params:{}}:r[0]==="stories"&&r[1]?r[2]==="arcs"&&r[3]&&r[4]==="chapters"&&r[5]?{name:"chapter",params:{storyId:r[1],arcId:r[3],chapterId:r[5]}}:r[2]==="arcs"&&r[3]?{name:"arc",params:{storyId:r[1],arcId:r[3]}}:{name:"story",params:{storyId:r[1]}}:{name:"not-found",params:{}}}function ke(){return new URLSearchParams(window.location.hash.split("?")[1]??"")}function D(){return c.currentUser?c.currentUser:c.authClient?.mode==="firebase"?null:{id:"demo-user",name:"Demo Creator",email:"demo@storyforge.local",mode:"demo",structureView:"list"}}function Rn(t){return!!(t?.creatorId&&D()?.id&&t.creatorId===D().id)}function ft(){const t=c.authClient?.auth?.currentUser;return!!(t?.emailVerified&&xn(t.email))}function pr(t){return Rn(t)||ft()}function Ze(t){return String(t??"").trim().toLowerCase()}async function On(){const t=D(),e=Ze(t?.email);if(e)return e;if(!t?.id||!c.adapter?.getUserProfile)return"";const r=await c.adapter.getUserProfile(t.id),a=Ze(r?.email);return a&&me({...t,email:r.email,name:r.name||t.name,penName:r.penName??t.penName??"",structureView:r.structureView??t.structureView??"list",readerSettings:r.readerSettings??t.readerSettings??et(t)}),a}function Dn(t){const e=Ze(D()?.email);return!!(e&&(t?.editorEmails??[]).includes(e))}function rt(t){return pr(t)||Dn(t)}function wa(t){return t?.visibility!=="private"||rt(t)}function m(t){return t.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}function mr(t,{image:e=!1}={}){const r=String(t??"").trim();if(!r)return!1;if(r.startsWith("#")||r.startsWith("/")||e&&/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(r))return!0;try{const a=new URL(r,window.location.origin);return["http:","https:","mailto:"].includes(a.protocol)}catch{return!1}}function Ne(t){return`${t}-${crypto.randomUUID().slice(0,8)}`}function ga(t,e="Soundtrack"){return t?.trim()||e}function hr(t){try{const e=new URL(t);if(e.hostname==="youtu.be")return e.pathname.replace(/\//g,"")||null;if(e.hostname.includes("youtube.com")){if(e.pathname==="/watch")return e.searchParams.get("v");const r=e.pathname.split("/").filter(Boolean);if(["embed","shorts","live"].includes(r[0]))return r[1]??null}}catch{return null}return null}function fr(t){try{const e=new URL(t),r=e.searchParams.get("t")??e.searchParams.get("start")??e.searchParams.get("time_continue");if(!r)return 0;if(/^\d+$/.test(r))return Math.max(0,Number(r));const a=r.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);if(!a)return 0;const n=Number(a[1]??0),o=Number(a[2]??0),s=Number(a[3]??0);return n*3600+o*60+s}catch{return 0}}function Sa(t){const e=t?.url?.trim(),r=e&&!/^https?:\/\//i.test(e)?`https://${e}`:e;if(!r)return null;const a=hr(r);return a?{id:t.id??Ne("soundtrack"),label:ga(t.label,"YouTube track"),url:r,source:"youtube",videoId:a,startSeconds:fr(r),trackType:se(t.trackType),volumeMultiplier:tt(t.volumeMultiplier)}:/^https?:\/\//i.test(r)&&/\.mp3(?:[?#]|$)/i.test(r)&&mr(r)?{id:t.id??Ne("soundtrack"),label:ga(t.label,"MP3 track"),url:r,source:"mp3",trackType:se(t.trackType),volumeMultiplier:tt(t.volumeMultiplier),startSeconds:Number.isFinite(t.startSeconds)?Math.max(0,t.startSeconds):0,nextTrackId:t.nextTrackId,resumeOnReturn:t.resumeOnReturn===!0}:null}function gr(t){const e=t?.url?.trim(),r=e&&!/^https?:\/\//i.test(e)?`https://${e}`:e;if(!r)return null;const a=hr(r);return a?{id:t.id??Ne("video"),label:ga(t.label,"YouTube video"),url:r,source:"youtube",videoId:a,startSeconds:fr(r)}:null}function vr(t=[]){return t.map(Sa).filter(Boolean)}function Bn(t=[]){return new Map(vr(t).map(e=>[e.id,{label:e.label,trackType:e.trackType}]))}function Vn(t=[]){return new Map(t.map(gr).filter(Boolean).map(e=>[e.id,e]))}function jn(t,e){const r=new Map(e.map(o=>[o.id,o])),a={soundtrack:[],ambience:[]},n=/\[(music|music-end):\s*([^\]]+)\]/gi;for(const o of String(t??"").matchAll(n)){const s=o[1].toLowerCase(),i=o[2].trim(),l=o.index??-1;if(s==="music-end"){const u=i.toLowerCase();(u==="soundtrack"||u==="ambience")&&a[u].push({kind:"end",trackType:u,offset:l});continue}const d=r.get(i);d&&x[d.trackType]?.autoCue&&a[d.trackType].push({kind:"track",trackType:d.trackType,trackId:d.id,offset:l})}return a}function _n(t,e=-1){const r=(c.soundtrack.cueTimelines[t]??[])[e+1];return!r||r.kind==="end"?null:ze(t).find(a=>a.id===r.trackId)?{...r,track:ze(t).find(a=>a.id===r.trackId)}:null}function se(t){return Object.hasOwn(x,t)?t:"soundtrack"}function te(t){return Math.max(0,Math.min(100,Math.round(Number(t)||0)))}function tt(t){const e=Number(t);return Math.max(0,Math.min(200,Number.isFinite(e)?Math.round(e):100))}function $a(t={}){return{masterVolume:t.masterVolume===void 0?100:te(t.masterVolume),soundtrackVolume:t.soundtrackVolume===void 0?70:te(t.soundtrackVolume),ambienceVolume:t.ambienceVolume===void 0?70:te(t.ambienceVolume),soundEffectVolume:t.soundEffectVolume===void 0?85:te(t.soundEffectVolume)}}function yr(t={}){return c.soundtrack.chapterId!==t.id?$a(t.audioSettings):{masterVolume:te(c.soundtrack.masterVolume),soundtrackVolume:te(c.soundtrack.channels.soundtrack.volume),ambienceVolume:te(c.soundtrack.channels.ambience.volume),soundEffectVolume:te(c.soundtrack.channels["sound-effect"].volume)}}function Kt(){c.soundtrack.cueObserver&&(c.soundtrack.cueObserver.disconnect(),c.soundtrack.cueObserver=null)}function br(){let t=document.querySelector("#soundtrack-layer");return t||(t=document.createElement("div"),t.id="soundtrack-layer",t.innerHTML=Object.keys(x).flatMap(e=>[`<div id="youtube-audio-${e}-host"></div>`,...x[e].loop?[`<div id="youtube-audio-${e}-standby-host"></div>`]:[]]).join(""),document.body.append(t),t)}const Rt=new Map;function wr(t,e){if(e())return Promise.resolve();if(Rt.has(t))return Rt.get(t);const r=new Promise((a,n)=>{const o=[...document.scripts].find(p=>p.src===t),s=o||document.createElement("script");let i,l;const d=p=>{clearInterval(i),clearTimeout(l),s.removeEventListener("error",u),p?(o||s.remove(),n(p)):a()},u=()=>d(new Error("The audio service could not load."));i=setInterval(()=>{e()&&d()},50),l=setTimeout(u,12e3),s.addEventListener("error",u,{once:!0}),o||(s.src=t,s.async=!0,document.head.append(s))}).finally(()=>Rt.delete(t));return Rt.set(t,r),r}function N(t){return c.soundtrack.channels[se(t)]}function ze(t){return c.soundtrack.queues[se(t)]??[]}function W(t="soundtrack"){const e=N(t),r=ze(t);if(!r.length)return null;const a=Math.max(0,Math.min(e.currentIndex,r.length-1));return r[a]??null}function Ue(){Object.keys(x).forEach(a=>{const n=N(a),o=W(a),s=document.querySelector(`[data-action='toggle-audio-channel'][data-audio-channel='${a}']`);s&&(s.disabled=!o,s.classList.toggle("is-active",!!o&&!n.paused),s.setAttribute("aria-pressed",String(!!o&&!n.paused)),s.setAttribute("title",o?`${n.paused?"Resume":"Pause"} ${x[a].label}`:`No ${x[a].label.toLowerCase()} available`));const i=document.querySelector(`[data-action='toggle-audio-volume'][data-audio-volume='${a}']`);i&&(i.disabled=!ze(a).length,i.classList.toggle("is-open",c.soundtrack.volumeOpen===a),i.setAttribute("aria-expanded",String(c.soundtrack.volumeOpen===a)),i.style.setProperty("--volume-fill",`${n.volume}%`),i.setAttribute("title",`${x[a].label} volume ${n.volume}%`));const l=document.querySelector(`[data-action='set-audio-volume'][data-audio-volume='${a}']`);l&&(l.value=String(n.volume));const d=document.querySelector(`[data-audio-volume-value='${a}']`);d&&(d.textContent=`${n.volume}%`)});const t=document.querySelector("[data-action='toggle-audio-volume'][data-audio-volume='master']");t&&(t.classList.toggle("is-open",c.soundtrack.volumeOpen==="master"),t.setAttribute("aria-expanded",String(c.soundtrack.volumeOpen==="master")),t.style.setProperty("--volume-fill",`${c.soundtrack.masterVolume}%`),t.setAttribute("title",`Master volume ${c.soundtrack.masterVolume}%`));const e=document.querySelector("[data-action='set-audio-volume'][data-audio-volume='master']");e&&(e.value=String(c.soundtrack.masterVolume));const r=document.querySelector("[data-audio-volume-value='master']");r&&(r.textContent=`${c.soundtrack.masterVolume}%`),document.querySelectorAll("[data-volume-popout]").forEach(a=>{a.hidden=a.dataset.volumePopout!==c.soundtrack.volumeOpen}),document.querySelectorAll("[data-action='preview-soundtrack']").forEach(a=>{const n=Object.values(c.soundtrack.queues).flat().find(i=>i.id===a.dataset.soundtrackId),o=n?N(n.trackType):null,s=!!(n&&o&&o.activeKey===n.id&&!o.paused);a.classList.toggle("is-active",s),a.textContent=s?"Stop preview":"Preview",a.setAttribute("aria-pressed",String(s))})}function ne(){ur(),Ue()}function Fn(){Object.keys(x).forEach(t=>L(t,`No ${x[t].label.toLowerCase()} loaded.`)),Ue()}function L(t,e){const r=document.querySelector(`[data-audio-status='${t}']`);r&&(r.textContent=e)}function he(t){const e=N(t);e.recoveryTimer&&(clearTimeout(e.recoveryTimer),e.recoveryTimer=null)}function Fe(t,e="Playback interrupted",r=2200){const a=N(t),n=W(t);if(!n||a.paused||a.manualPause)return;he(t);const o=n.id,s=a.syncToken;L(t,`${e}. Trying to resume...`),a.recoveryTimer=setTimeout(()=>{const i=W(t);if(!(!i||i.id!==o||s!==a.syncToken||a.paused||a.manualPause||!a.youtubePlayer)){a.recoveryAttempts+=1;try{a.recoveryAttempts%4===0&&i.videoId?Qt(t,i):a.youtubePlayer.playVideo(),L(t,`Resuming: ${i.label}`)}catch(l){L(t,`Playback recovery failed: ${String(l.message||l)}`)}}},r)}function va(t){const e=N(t),r=W(t);he(t),e.manualPause=!0,e.mode==="youtube"&&e.youtubePlayer?.pauseVideo&&e.youtubePlayer.pauseVideo(),e.nativeAudio?.pause(),e.paused=!0,r&&L(t,`Paused: ${r.label}`),ne()}function Sr(t,e=-1){const r=N(t);r.currentCueIndex=e,Gt(t),!(!W(t)||r.paused)&&(va(t),L(t,`${x[t].label} ended by chapter cue.`))}function $r(t){const e=N(t),r=W(t);r&&(he(t),e.manualPause=!1,e.recoveryAttempts=0,e.paused=!1,e.mode==="youtube"&&e.activeKey===r.id&&e.youtubePlayer?.playVideo?e.youtubePlayer.playVideo():gt(t),L(t,`Now playing: ${r.label}`),ne())}function Hn(t){const e=N(t),r=W(t);if(!(!r||e.manualPause||!x[t].loop)){he(t),e.paused=!1,e.recoveryAttempts=0;try{e.youtubePlayer?.seekTo?(e.youtubePlayer.seekTo(0,!0),e.youtubePlayer.playVideo()):e.youtubePlayer?.loadVideoById&&r.videoId&&Qt(t,r,0),L(t,`Looping: ${r.label}`),Fe(t,"Loop did not restart",5e3)}catch(a){L(t,`Loop failed: ${String(a.message||a)}`)}}}function zn(t,e){const r=N(t);return W(t)?.id===e&&r.activeKey===e}function Wt(t,e={}){const a=Object.values(c.soundtrack.queues).flat().find(u=>u.id===t);if(!a){L("soundtrack","Music cue points to a missing track.");return}const n=a.trackType,o=x[n];if(e.source!=="button"&&!o.autoCue)return;const s=N(n),i=ze(n),l=i.findIndex(u=>u.id===t);if(l<0){L(n,"Music cue points to a missing track.");return}if(Number.isFinite(Number(e.cueIndex))&&(s.currentCueIndex=Number(e.cueIndex)),zn(n,t)){if(!o.loop&&e.source==="button"){s.paused=!1,s.manualPause=!1,a.source==="mp3"&&s.nativeAudio?(s.nativeAudio.currentTime=0,gt(n)):Qt(n,a),L(n,`Playing: ${a.label}`),ne();return}s.paused&&o.loop&&$r(n),o.loop&&!c.soundtrack.editorMode&&Jt(n,s.currentCueIndex);return}const d=W(n);d?.resumeOnReturn&&s.mode==="mp3"&&s.activeKey===d.id&&s.nativePositions.set(d.id,s.nativeAudio.currentTime),s.currentIndex=l,s.paused=!1,s.manualPause=!1,s.ready=!1,s.activeKey="",s.recoveryAttempts=0,he(n),ne(),gt(n),e.source==="button"&&L(n,`Cue selected: ${i[l].label}`)}function at(t){const e=N(t),r=W(t);e.volume=te(e.volume);const a=tt(r?.volumeMultiplier),n=te(c.soundtrack.masterVolume*e.volume*a/1e4);e.youtubePlayer?.setVolume&&e.youtubePlayer.setVolume(n),e.nativeAudio&&(e.nativeAudio.volume=n/100),ne()}function Ir(t,e){if(t==="master"){c.soundtrack.masterVolume=te(e),Object.keys(x).forEach(at);return}const r=se(t);N(r).volume=te(e),at(r)}function Wn(t,e){const r=t==="master"?c.soundtrack.masterVolume:N(t).volume;Ir(t,r+e)}function kr(t,e){const r=N(t),a=e.target;if(a===r.standbyPlayer){if(e.data===window.YT.PlayerState.PLAYING&&r.standbyWarming){const n=r.standbyToken;r.standbyPauseTimer&&clearTimeout(r.standbyPauseTimer),r.standbyPauseTimer=setTimeout(()=>{n!==r.standbyToken||a!==r.standbyPlayer||(a.pauseVideo?.(),a.seekTo?.(r.standbyStartSeconds,!0))},450)}e.data===window.YT.PlayerState.PAUSED&&r.standbyWarming&&(r.standbyWarming=!1,r.standbyReady=!0,a.seekTo?.(r.standbyStartSeconds,!0));return}if(a===r.youtubePlayer){if(e.data===window.YT.PlayerState.ENDED){if(he(t),r.recoveryAttempts=0,x[t].loop){Hn(t);return}r.paused=!0,r.manualPause=!0,L(t,`Finished: ${W(t)?.label??x[t].label}`),ne();return}if(e.data===window.YT.PlayerState.PLAYING){he(t),r.paused=!1,r.manualPause=!1,r.recoveryAttempts=0;const n=W(t);n&&L(t,`Now playing: ${n.label}`),ne()}if(e.data===window.YT.PlayerState.PAUSED){if(r.manualPause){r.paused=!0,ne();return}Fe(t,"Playback paused by YouTube")}e.data===window.YT.PlayerState.BUFFERING&&Fe(t,"Playback is buffering",4500),(e.data===window.YT.PlayerState.CUED||e.data===window.YT.PlayerState.UNSTARTED)&&Fe(t,"Playback is waiting")}}function Cr(t,e){const r=N(t);if(e.target===r.standbyPlayer){r.standbyWarming=!1,r.standbyReady=!1;return}if(e.target!==r.youtubePlayer)return;const a=W(t);L(t,`YouTube player error${e?.data?` ${e.data}`:""}. Retrying...`),a&&Fe(t,"YouTube player error",1500)}function Gt(t){const e=N(t);e.standbyToken+=1,e.standbyPauseTimer&&(clearTimeout(e.standbyPauseTimer),e.standbyPauseTimer=null),e.standbyWarming=!1,e.standbyReady=!1,e.standbyTrackId="",e.standbyStartSeconds=0,e.standbyPlayer?.pauseVideo?.()}async function Yn(t){const e=N(t);if(e.standbyPlayer)return e.standbyPlayer;await wr("https://www.youtube.com/iframe_api",()=>typeof window.YT?.Player=="function"),br();const r=`youtube-audio-${t}-host`,a=`youtube-audio-${t}-standby-host`,n=e.youtubePlayerHost===r?a:r;let o;const s=new Promise(i=>{o=i});return e.standbyPlayerHost=n,e.standbyPlayer=new window.YT.Player(n,{height:"200",width:"320",playerVars:{autoplay:0,controls:0,rel:0},events:{onReady:()=>o(),onStateChange:i=>kr(t,i),onError:i=>Cr(t,i)}}),await s,e.standbyPlayer}async function Kn(t,e){if(e?.source!=="youtube"||c.soundtrack.editorMode||!x[t].loop)return;const r=N(t);if(r.standbyTrackId===e.id&&(r.standbyReady||r.standbyWarming))return;const a=c.soundtrack.chapterId,n=++r.standbyToken,o=await Yn(t);n!==r.standbyToken||a!==c.soundtrack.chapterId||o!==r.standbyPlayer||(r.standbyPauseTimer&&clearTimeout(r.standbyPauseTimer),r.standbyTrackId=e.id,r.standbyStartSeconds=Math.max(0,Number(e.startSeconds)||0),r.standbyReady=!1,r.standbyWarming=!0,o.mute?.(),o.loadVideoById?.({videoId:e.videoId,startSeconds:r.standbyStartSeconds}))}function Jt(t,e=-1){const r=_n(t,e);if(r?.track.source!=="youtube"){Gt(t);return}Kn(t,r.track)}function Gn(t,e){const r=N(t);if(!r.standbyPlayer||!r.standbyReady||r.standbyTrackId!==e.id)return!1;he(t),r.standbyToken+=1,r.standbyPauseTimer&&(clearTimeout(r.standbyPauseTimer),r.standbyPauseTimer=null);const a=r.youtubePlayer,n=r.youtubePlayerHost;return r.youtubePlayer=r.standbyPlayer,r.youtubePlayerHost=r.standbyPlayerHost,r.standbyPlayer=a,r.standbyPlayerHost=n,r.standbyTrackId="",r.standbyStartSeconds=0,r.standbyReady=!1,r.standbyWarming=!1,r.standbyPlayer?.pauseVideo?.(),r.standbyPlayer?.mute?.(),r.youtubePlayer.unMute?.(),r.mode="youtube",r.ready=!0,r.activeKey=e.id,r.paused=!1,r.manualPause=!1,r.recoveryAttempts=0,at(t),r.youtubePlayer.playVideo?.(),L(t,`Now playing: ${e.label}`),Fe(t,"Preloaded track did not start",3500),Ue(),Jt(t,r.currentCueIndex),!0}function Qt(t,e,r=e.startSeconds??0){const a=N(t).youtubePlayer;a?.loadVideoById&&a.loadVideoById({videoId:e.videoId,startSeconds:Math.max(0,Number(r)||0)})}async function Jn(t,e,r){const a=N(t);await wr("https://www.youtube.com/iframe_api",()=>typeof window.YT?.Player=="function"),r===a.syncToken&&(br(),a.youtubePlayer?Qt(t,e):await new Promise(n=>{const o=()=>{const s=`youtube-audio-${t}-host`,i=`youtube-audio-${t}-standby-host`,l=a.standbyPlayerHost===s?i:s;a.youtubePlayerHost=l,a.youtubePlayer=new window.YT.Player(l,{height:"200",width:"320",videoId:e.videoId,playerVars:{autoplay:1,controls:1,rel:0,start:e.startSeconds||0},events:{onReady:()=>n(),onStateChange:d=>kr(t,d),onError:d=>Cr(t,d)}})};if(window.YT?.Player)o();else{const s=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{s?.(),o()}}}),r===a.syncToken&&(a.mode="youtube",a.ready=!0,a.activeKey=e.id,at(t),L(t,`Now playing: ${e.label}`),a.paused||(a.manualPause=!1,a.youtubePlayer.playVideo(),Fe(t,"Playback did not start",5e3)),a.cueMode&&Jt(t,a.currentCueIndex),Ue()))}async function gt(t){const e=N(t),r=++e.syncToken,a=W(t);if(!a){e.mode="idle",e.ready=!1,e.activeKey="",e.paused=!0,e.manualPause=!0,e.youtubePlayer?.pauseVideo?.(),e.nativeAudio?.pause(),L(t,`No ${x[t].label.toLowerCase()} loaded.`),Ue();return}try{if(a.source==="youtube"){if(e.nativeAudio?.pause(),Gn(t,a))return;await Jn(t,a,r);return}if(e.youtubePlayer?.pauseVideo?.(),e.mode!=="mp3"||e.activeKey!==a.id){e.nativeAudio?.pause();const n=new Audio(a.url),o=a.startSeconds,s=ze(t).find(p=>p.id===a.nextTrackId&&p.source==="mp3"),i=x[t].loop;n.loop=i&&!s&&!o;const l=e.nativePositions.get(a.id)??o;l>0&&(n.currentTime=l),e.nativeAudio=n;const d=()=>e.nativeAudio===n&&e.activeKey===a.id&&e.mode==="mp3",u=p=>{d()&&(e.paused=!0,L(t,p),ne())};n.addEventListener("ended",()=>{!d()||e.paused||e.manualPause||(s&&i?Wt(s.id,{source:"track-end"}):i&&o>0?(n.currentTime=o,gt(t)):u(`Finished: ${a.label}`))}),n.addEventListener("error",()=>u(`Could not load: ${a.label}`))}e.mode="mp3",e.ready=!0,e.activeKey=a.id,at(t),e.paused||await e.nativeAudio.play(),r===e.syncToken&&!e.paused&&L(t,`Now playing: ${a.label}`)}catch(n){if(r!==e.syncToken)return;if(a.source==="mp3"){e.paused=!0,L(t,n.name==="NotAllowedError"?`Press play to hear ${a.label}.`:`Could not play: ${a.label}`),ne();return}c.saveStatus=`${x[t].label} error: ${String(n.message||n)}`,L(t,`${x[t].label} could not be loaded.`),Ue()}}function Qn(t,e,r={}){const a=t!==c.soundtrack.chapterId,n=!!r.editorMode,o=n!==c.soundtrack.editorMode,s=$a(r.audioSettings),i=Object.fromEntries(Object.keys(x).map(u=>[u,e.filter(p=>p.trackType===u)])),l=jn(r.body,e),d=new Set([...String(r.body??"").matchAll(/\[music:\s*([^\]]+)\]/gi)].map(u=>u[1].trim()));Kt(),c.soundtrack.chapterId=t,c.soundtrack.editorMode=n,a&&(c.soundtrack.masterVolume=s.masterVolume,c.soundtrack.channels.soundtrack.volume=s.soundtrackVolume,c.soundtrack.channels.ambience.volume=s.ambienceVolume,c.soundtrack.channels["sound-effect"].volume=s.soundEffectVolume),Object.keys(x).forEach(u=>{const p=N(u),f=ze(u).map(I=>I.id).join("|"),h=i[u].map(I=>I.id).join("|"),w=f!==h,$=u!=="sound-effect"&&JSON.stringify(c.soundtrack.cueTimelines[u]??[])!==JSON.stringify(l[u]??[]);if(c.soundtrack.queues[u]=i[u],u!=="sound-effect"&&(c.soundtrack.cueTimelines[u]=l[u]),p.cueMode=x[u].autoCue&&i[u].some(I=>d.has(I.id)),(a||w||o||$)&&(he(u),Gt(u),p.nativePositions.clear(),p.syncToken+=1,p.currentIndex=0,p.currentCueIndex=-1,p.paused=n||p.cueMode||!x[u].autoCue,p.manualPause=p.paused,p.ready=!1,p.activeKey="",p.recoveryAttempts=0,p.youtubePlayer?.pauseVideo?.(),p.nativeAudio?.pause()),!i[u].length){p.paused=!0,p.manualPause=!0,L(u,`No ${x[u].label.toLowerCase()} loaded.`);return}if(at(u),n){L(u,`Use Preview to play ${x[u].label.toLowerCase()} in the editor.`);return}if(p.cueMode){L(u,`Waiting for ${x[u].label.toLowerCase()} cue.`),Jt(u,p.currentCueIndex);return}x[u].autoCue&&(a||w||!p.activeKey)?(p.paused=!1,p.manualPause=!1,gt(u)):x[u].autoCue||L(u,"Sound effects play only from their cue buttons.")}),ne(),Ia()}function Ia(t=null,e="-20% 0px -55% 0px"){if(c.soundtrack.editorMode)return;const r=[...(t??document).querySelectorAll(".music-cue[data-music-trigger], .music-end-cue[data-music-end]")],a=Object.values(c.soundtrack.queues).flat();if(!r.length||!a.length)return;const n=new Map(a.map(o=>[o.id,o]));c.soundtrack.cueObserver=new IntersectionObserver(o=>{const s=o.filter(l=>l.isIntersecting).sort((l,d)=>t?r.indexOf(d.target)-r.indexOf(l.target):d.intersectionRatio-l.intersectionRatio),i=new Set;s.forEach(l=>{const d=l.target?.dataset?.musicEnd,u=Number(l.target?.dataset?.musicCueIndex??-1);if(d&&["soundtrack","ambience"].includes(d)){i.has(d)||(i.add(d),Sr(d,u));return}const p=l.target?.dataset?.musicTrigger,f=n.get(p);!f||!x[f.trackType].autoCue||i.has(f.trackType)||(i.add(f.trackType),Wt(p,{source:"scroll",cueIndex:u}))})},{root:t,rootMargin:e,threshold:[0,.35,.75]}),r.forEach(o=>c.soundtrack.cueObserver.observe(o))}function Te(){Kt(),c.soundtrack.chapterId="",c.soundtrack.volumeOpen="",Object.keys(x).forEach(t=>{const e=N(t);he(t),Gt(t),c.soundtrack.queues[t]=[],e.syncToken+=1,e.currentIndex=0,e.paused=!0,e.manualPause=!0,e.activeKey="",e.ready=!1,e.recoveryAttempts=0,e.cueMode=!1,e.youtubePlayer?.pauseVideo?.(),e.nativeAudio?.pause()}),Fn(),ur()}function Zn(t,e,r,a=-1){const n=String(t??"").trim();if(!n)return"";const o=e.get(n)??{label:n,trackType:"soundtrack"},s=o.label??n,i=se(o.trackType);return r?`
    <span class="music-cue is-visible track-${i}" data-music-trigger="${m(n)}" data-music-cue-index="${a}">
      <button class="music-cue-play" type="button" data-action="play-music-cue" data-music-trigger="${m(n)}" data-music-cue-index="${a}" title="Play ${m(s)}">▶</button>
      <span>${m(x[i].label)}: ${m(s)}</span>
    </span>
  `:`<span class="music-cue track-${i}" data-music-trigger="${m(n)}" data-music-cue-index="${a}"></span>`}function Xn(t,e,r=-1){const a=String(t??"").trim().toLowerCase();return["soundtrack","ambience"].includes(a)?e?`
    <span class="music-end-cue is-visible track-${a}" data-music-end="${a}" data-music-cue-index="${r}">
      <button class="music-cue-stop" type="button" data-action="stop-music-cue" data-music-end="${a}" data-music-cue-index="${r}" title="Stop ${m(x[a].label)}">■</button>
      <span>End ${m(x[a].label)}</span>
    </span>
  `:`<span class="music-end-cue track-${a}" data-music-end="${a}" data-music-cue-index="${r}"></span>`:`<span class="music-end-cue is-invalid">Unknown music track: ${m(a)}</span>`}function eo(t,e){const r=String(t??"").trim(),a=e.get(r);if(!a)return`<div class="video-embed-missing">Missing video: ${m(r)}</div>`;const n=new URLSearchParams({rel:"0",modestbranding:"1"});return a.startSeconds&&n.set("start",String(a.startSeconds)),`
    <figure class="chapter-video">
      <iframe
        src="https://www.youtube.com/embed/${m(a.videoId)}?${n.toString()}"
        title="${m(a.label)}"
        width="100%"
        height="506"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
        loading="lazy"
      ></iframe>
      <figcaption>${m(a.label)}</figcaption>
    </figure>
  `}function Er(t){return`
    <figure class="chapter-image-frame">
      ${t}
    </figure>
  `}function to(t,e){return Er(Ar(Oe(e),t))}function Ar(t,e){const r=m(t),a=je(t)?`data-reader-animation="${r}"`:`src="${r}"`;return`<img alt="${e}" ${a} loading="lazy" decoding="async" />`}function He(t){return String(t??"").trim().replace(/\s+/g," ").toLowerCase()}function ao(t){return String(t??"").replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function ue(t,e){const r=String(t??"").trim();return/^#[0-9a-f]{6}$/i.test(r)?r:e}function Tr(t,e){const r=JSON.parse(t);if(r?.format!=="ulunavir-characters"||r.version!==1||!Array.isArray(r.characters))throw new Error("Paste a character export from Ulunavir Tales.");const a=e.map(i=>({...i})),n=new Set;let o=0,s=0;for(const i of r.characters){if(!i||typeof i!="object")throw new Error("Invalid character entry.");const l=typeof i.dialogId=="string"?i.dialogId.trim():"",d=typeof i.displayName=="string"?i.displayName.trim():"",u=He(l);if(!l||/[:\[\]\r\n]/.test(l)||!d)throw new Error("Every character needs a valid Dialogue ID and Display Name.");if(n.has(u))throw new Error(`Duplicate Dialogue ID in import: ${l}`);if(n.add(u),!/^#[0-9a-f]{6}$/i.test(i.mainColor??"")||!/^#[0-9a-f]{6}$/i.test(i.secondaryColor??""))throw new Error(`Invalid colors for ${d}.`);const p=typeof i.portraitUrl=="string"?i.portraitUrl.trim():"";if(p&&!/^https?:\/\//i.test(p))throw new Error(`Invalid portrait URL for ${d}.`);const f=a.findIndex(w=>He(w.dialogId??w.name)===u),h={id:f>=0?a[f].id:Ne("character"),dialogId:l,displayName:d,mainColor:i.mainColor,secondaryColor:i.secondaryColor,portraitUrl:p};f>=0?(a[f]=h,s+=1):(a.push(h),o+=1)}return{characters:a,added:o,updated:s}}function ro(t=[]){return new Map(t.map(e=>[He(e.dialogId??e.name),{...e,mainColor:ue(e.mainColor,"#8f5f35"),secondaryColor:ue(e.secondaryColor,"#d7b56d")}]))}function no(t){return m(String(t??"")).replace(/\[([^\]]+)\]\(([^)]+)\)/g,xr).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>")}function xr(t,e,r){return mr(r)?`<a href="${r}" target="_blank" rel="noreferrer">${e}</a>`:e}function oo(t,e){const r=e.get(He(t.characterName)),a=ue(r?.mainColor,"#705846"),n=ue(r?.secondaryColor,"#c3a77a"),o=t.displayName?.trim()||r?.displayName||r?.name||t.characterName,s=r?.portraitUrl?Oe(r.portraitUrl):"";return`
    <blockquote class="dialog-block ${r?"":"is-missing"}" style="--dialog-main: ${a}; --dialog-secondary: ${n};">
      <div class="dialog-speaker">${m(o)}</div>
      <div class="dialog-content ${s?"has-portrait":""}">
        ${s?`<img class="dialog-portrait" src="${m(s)}" alt="${m(o)}" loading="lazy" />`:""}
        <div class="dialog-message">${no(t.message)}</div>
      </div>
    </blockquote>
  `}function so(t,e={}){const r=String(t??""),a=e.soundtrackLabels??new Map,n=e.videos??new Map,o=e.characters??new Map,s=!!e.showMusicCues,i=[],l=r.replace(/^\s*\[dialog:\s*([^:\]\r\n]+?)(?:\s*:\s*([^\]\r\n]+?))?\]\s*(.*?)\s*$/gim,(y,E,B,z)=>{const U=`ULUNAVIR_DIALOG_BLOCK_${i.length}`;return i.push({characterName:E.trim(),displayName:B?.trim()??"",message:z}),`

${U}

`}),d="ULUNAVIR_SAFE_EXTRA_BREAK",u=l.replace(/\n{3,}/g,y=>`

${`${d}
`.repeat(y.length-2)}
`);let p=m(u);p=p.replaceAll(d,"<br />");const I=p.replace(/```([\s\S]*?)```/g,(y,E)=>`<pre><code>${E.trim()}</code></pre>`).replace(/!\[([^\]]*)\]\(([^)]+)\)/g,(y,E,B)=>to(E,B)).replace(/\[([^\]]+)\]\(([^)]+)\)/g,xr).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>"),g={soundtrack:0,ambience:0};return I.replace(/\[(music|music-end):\s*([^\]]+)\]/gi,(y,E,B)=>{if(E.toLowerCase()==="music-end"){const De=String(B).trim().toLowerCase(),ta=Object.hasOwn(g,De)?g[De]++:-1;return Xn(De,s,ta)}const z=String(B).trim(),U=a.get(z),Z=se(U?.trackType),ae=U&&Object.hasOwn(g,Z)?g[Z]++:-1;return Zn(z,a,s,ae)}).replace(/\[video:\s*([^\]]+)\]/gi,(y,E)=>eo(E,n)).replace(/ULUNAVIR_DIALOG_BLOCK_(\d+)/g,(y,E)=>oo(i[Number(E)],o)).replace(/^(#{1,3}) (.*)$/gm,(y,E,B)=>{const z=E.length+(e.chapterReader?1:0);return`<h${z}>${B}</h${z}>`}).replace(/(?:^|\n)- (.*(?:\n- .*)*)/g,y=>`
<ul>${y.trim().split(`
`).map(B=>B.replace(/^- /,"").trim()).map(B=>`<li>${B}</li>`).join("")}</ul>`).split(/\n{2,}/).map(y=>e.chapterReader&&/^-{3,}$/.test(y.trim())?'<hr class="folio-scene-break" />':/^<(h\d|ul|ol|pre|p|blockquote|table|hr|br|figure|div)\b/.test(y.trim())?y:`<p>${y.replace(/\n/g,"<br />")}</p>`).join("")}function io(t){return String(t??"").replace(/<script\b[\s\S]*?<\/script>/gi,"").replace(/\bsrc=(["'])(https?:\/\/t\d+\.pixhost\.(?:to|cc)\/thumbs\/[^"']+)\1/gi,(e,r,a)=>`src=${r}${m(Oe(a))}${r}`).replace(/<img\b[^>]*>/gi,e=>Er(e)).replace(/\n{3,}/g,e=>`

${`<br />
`.repeat(e.length-2)}
`)}function Re(t){return t?.renderMode==="html"?"html":"markdown"}function Pr(t){return t?.htmlBackground||""}function co(t){const e=String(t??"").replace("#","");if(!/^[0-9a-f]{6}$/i.test(e))return!1;const r=parseInt(e.slice(0,2),16),a=parseInt(e.slice(2,4),16),n=parseInt(e.slice(4,6),16);return(r*299+a*587+n*114)/1e3>170}function Zt(t,e,r={}){const a=Re(t),n=t?.body||e;if(a==="html"){const o=Pr(t),s=co(o),i=[];return o&&(i.push(`background-color: ${o}`),s&&i.push("color: #1d1712")),`<div class="html-document-surface ${s?"is-light":""}" ${i.length?`style="${m(i.join("; "))}"`:""}>${io(n)}</div>`}return so(n,{soundtrackLabels:Bn(t?.soundtracks??[]),videos:Vn(t?.videos??[]),characters:ro(t?.characters??[]),showMusicCues:!!r.showMusicCues,chapterReader:r.chapterReader})}function ka(t="",e="markdown"){let r=String(t??"");if(e==="html"){const n=document.createElement("template");n.innerHTML=r,r=n.content.textContent??""}else r=r.replace(/```[\s\S]*?```/g," ").replace(/!\[[^\]]*]\([^)]+\)/g," ").replace(/\[music-end:\s*[^\]]+\]/gi," ").replace(/\[music:\s*[^\]]+\]/gi," ").replace(/\[video:\s*[^\]]+\]/gi," ").replace(/^\s*\[dialog:\s*[^\]]+\]\s*/gim,"").replace(/\[([^\]]+)]\([^)]+\)/g,"$1").replace(/[#>*_`~\-]/g," ");const a=r.replace(/\s+/g," ").trim();return{words:a?a.split(" ").length:0,characters:r.replace(/\s+$/g,"").length}}function lo(t){const e=ka(t?.body??"",Re(t));return`<div id="chapter-text-stats" class="chapter-text-stats">Words: ${e.words} · Characters: ${e.characters}</div>`}function uo(t=""){const e=new Set,r=String(t??"");return[...r.matchAll(/data-word-image-placeholder=["'](\d+)["']/gi)].forEach(a=>e.add(Number(a[1]))),[...r.matchAll(/\[IMAGE\s+(\d+)\s+HERE\]/gi)].forEach(a=>e.add(Number(a[1]))),[...e].filter(a=>Number.isFinite(a)).sort((a,n)=>a-n)}function po(t){const e=uo(t.body);return Re(t)!=="html"||!e.length?"":`
    <section class="panel stack word-image-panel">
      <div class="section-header">
        <div>
          <h3>Word Images</h3>
          <p class="muted">Paste Imgur, Pixhost, or direct image URLs to replace the Word image placeholders in their original positions.</p>
        </div>
        <span class="pill">${e.length} placeholder(s)</span>
      </div>
      <div class="word-image-list">
        ${e.map(r=>`
          <div class="inline-form word-image-row">
            <label>IMAGE ${r}</label>
            <input data-word-image-url="${r}" placeholder="https://i.imgur.com/example.png or https://pixhost.to/show/..." />
            <button class="ghost-button" type="button" data-action="replace-word-image" data-chapter-id="${t.id}" data-image-index="${r}">Apply</button>
          </div>
        `).join("")}
      </div>
    </section>
  `}function mo(t){return String(t??"").replace(/([.!?:;])\s*\d{1,4}(?=[A-ZÇĞİÖŞÜ])/g,"$1 ").replace(/(<(?:p|h[1-6]|li|blockquote)\b[^>]*>)\s*[o0]\s*(?=[A-ZÇĞİÖŞÜ])/gi,"$1").replace(/(<(?:p|h[1-6]|li|blockquote)\b[^>]*>)\s*\d{1,4}\s*(?=[A-ZÇĞİÖŞÜ])/gi,"$1").replace(/<p>\s*(?:\d{1,4}|[o0])\s*<\/p>/gi,"").replace(/(?:^|\n)\s*(?:\d{1,4}|[o0])\s*(?=\n|$)/gi,`
`).replace(/>\s+</g,"><").replace(/<\/(h[1-6]|p|blockquote|ul|ol|li|table|tr)>\s*/gi,`</$1>

`).replace(/\s*<(h[1-6]|p|blockquote|ul|ol|table)\b/gi,`
<$1`).replace(/\n{3,}/g,`

`).trim()}function mt(t,e){return[...t?.childNodes??[]].filter(r=>r.nodeType===1&&r.localName===e)}function J(t,e){return mt(t,e)[0]??null}function $e(t,e){return t?.getAttribute(`w:${e}`)??t?.getAttribute(e)??""}function ho(t){const e=String(t??"").trim();return!e||e.toLowerCase()==="auto"?"":e.startsWith("#")?e:`#${e}`}function fo(t){return{black:"#000000",blue:"#2f65d9",cyan:"#00cfe8",green:"#37b24d",magenta:"#d63384",red:"#d9480f",yellow:"#ffe066",white:"#ffffff"}[String(t??"").toLowerCase()]??""}function go(t){const e=J(t,"rPr");if(!e)return[];const r=[],a=ho($e(J(e,"color"),"val")),n=fo($e(J(e,"highlight"),"val")),o=Number($e(J(e,"sz"),"val")),s=J(e,"rFonts"),i=$e(s,"ascii")||$e(s,"hAnsi"),l=J(e,"u"),d=$e(J(e,"vertAlign"),"val");return J(e,"b")&&r.push("font-weight: 700"),J(e,"i")&&r.push("font-style: italic"),l&&$e(l,"val")!=="none"&&r.push("text-decoration: underline"),J(e,"strike")&&r.push("text-decoration: line-through"),a&&r.push(`color: ${a}`),n&&r.push(`background-color: ${n}`),Number.isFinite(o)&&o>0&&r.push(`font-size: ${o/2}pt`),i&&r.push(`font-family: ${i.replace(/[<>"']/g,"")}`),d==="superscript"&&r.push("vertical-align: super","font-size: 0.72em"),d==="subscript"&&r.push("vertical-align: sub","font-size: 0.72em"),r}function vo(t){return`<div class="word-image-placeholder" data-word-image-placeholder="${t}"><strong>[IMAGE ${t} HERE]</strong><br />Upload this Word image to Imgur or Pixhost, then replace this block with the Word Images panel.</div>`}function Ja(t,e){const r=[];for(const o of[...t.childNodes])o.nodeType===1&&(o.localName==="t"||o.localName==="instrText"?r.push(m(o.textContent??"")):o.localName==="tab"?r.push("&nbsp;&nbsp;&nbsp;&nbsp;"):o.localName==="br"||o.localName==="cr"?r.push("<br />"):(o.localName==="drawing"||o.localName==="pict")&&(e.imageIndex+=1,r.push(vo(e.imageIndex))));const a=r.join("");if(!a)return"";const n=go(t);return n.length?`<span style="${m(n.join("; "))}">${a}</span>`:a}function Mr(t,e){const r=J(t,"pPr"),a=$e(J(r,"pStyle"),"val").toLowerCase(),n=$e(J(r,"jc"),"val"),o=[];let s="p";const i=a.match(/heading([1-6])/);if(i?s=`h${i[1]}`:a==="title"?s="h1":a==="subtitle"&&(s="h2"),n){const d=n==="both"?"justify":n;o.push(`text-align: ${d}`)}const l=[...t.childNodes].map(d=>d.nodeType!==1?"":d.localName==="r"?Ja(d,e):d.localName==="hyperlink"?mt(d,"r").map(u=>Ja(u,e)).join(""):"").join("").trim();return l?`<${s}${o.length?` style="${m(o.join("; "))}"`:""}>${l}</${s}>`:""}function yo(t,e){const r=mt(t,"tr").map(a=>`<tr>${mt(a,"tc").map(o=>`<td>${mt(o,"p").map(i=>Mr(i,e)).filter(Boolean).join("")}</td>`).join("")}</tr>`).join("");return r?`<table><tbody>${r}</tbody></table>`:""}async function bo(t){const{default:e}=await tr(async()=>{const{default:d}=await import("./jszip.min-D7KnG0-e.js").then(u=>u.j);return{default:d}},[]),a=(await e.loadAsync(t)).file("word/document.xml");if(!a)throw new Error("This .docx file does not contain a readable Word document.");const n=await a.async("text"),s=new DOMParser().parseFromString(n,"application/xml").getElementsByTagNameNS("*","body")[0],i={imageIndex:0};return{html:[...s?.childNodes??[]].map(d=>d.nodeType!==1?"":d.localName==="p"?Mr(d,i):d.localName==="tbl"?yo(d,i):"").filter(Boolean).join(`

`),imageCount:i.imageIndex}}function wo(t,e){const r=t.selectionStart??t.value.length,a=t.selectionEnd??t.value.length,n=t.value.slice(0,r),o=t.value.slice(a),s=n&&!n.endsWith(`
`)?`

`:"",i=o&&!e.endsWith(`
`)?`

`:"";t.value=`${n}${s}${e}${i}${o}`;const l=n.length+s.length+e.length;t.focus(),t.setSelectionRange(l,l),t.dispatchEvent(new Event("input",{bubbles:!0}))}function Xt(){const t=document.querySelector("#chapter-render-mode-input")?.value==="html"?"html":"markdown",e=document.querySelector("#chapter-html-background-input")?.value??"";return{body:document.querySelector("#chapter-body-input")?.value??"",renderMode:t,htmlBackground:t==="html"?e:""}}async function xe(t,e={}){const r=Xt(),a=document.querySelector("#chapter-cover-input"),n=document.querySelector("#chapter-cover-mode-input"),o=a instanceof HTMLInputElement?a.value.trim():t.coverImageUrl??"",s=o?await bt(o):"",i=n instanceof HTMLSelectElement&&["fill","fit","stretch"].includes(n.value)?n.value:t.coverImageMode??"fill";return{title:document.querySelector("#chapter-title-input")?.value.trim()||t.title||"Untitled Chapter",body:r.body,coverImageUrl:s,coverImageMode:i,published:document.querySelector("#chapter-published-input")?.checked??oe(t),hasEverBeenPublished:t.hasEverBeenPublished??oe(t),dmNotes:document.querySelector("#chapter-dm-notes-input")?.value??t.dmNotes??"",renderMode:r.renderMode,htmlBackground:r.htmlBackground,audioSettings:yr(t),characters:c.editorCharacters,...e}}function ya(){const t=document.querySelector(".markdown-preview");if(!t)return;const e=Xt();e.soundtracks=Object.values(c.soundtrack.queues).flat(),e.characters=c.editorCharacters,t.dataset.previewMode=e.renderMode,t.innerHTML=Zt(e,e.renderMode==="html"?"":"*Start writing to preview your chapter here.*",{chapterReader:!0,showMusicCues:!0}),ir(t),Kt(),Ia();const r=document.querySelector("#chapter-text-stats");if(r){const a=ka(e.body,e.renderMode);r.textContent=`Words: ${a.words} · Characters: ${a.characters}`}}async function So(t){if(!t)return;if(!t.name.toLowerCase().endsWith(".docx"))throw new Error("Please choose a .docx Word file.");if(!(document.querySelector("#chapter-body-input")instanceof HTMLTextAreaElement))throw new Error("Chapter editor is not available.");const r=c.route.params.chapterId,a=document.querySelector("#chapter-title-input"),n=await bo(await t.arrayBuffer()),o=mo(n.html);if(!o)throw new Error("No readable text was found in that Word file.");await c.adapter.updateChapter(r,{title:a?.value.trim()||"Untitled Chapter",body:o,renderMode:"html",htmlBackground:""});const s=n.imageCount?` ${n.imageCount} image placeholder(s) added.`:"";c.saveStatus=`Word file imported into the editor.${s}`;const i=document.querySelector(".notice.mono");i&&(i.textContent=c.saveStatus),await v()}function $o(t){return t?typeof t.toDate=="function"?t.toDate():typeof t.seconds=="number"?new Date(t.seconds*1e3):new Date(t):null}function We(t){const e=$o(t);return!e||Number.isNaN(e.getTime())?"Unknown date":new Intl.DateTimeFormat("en",{dateStyle:"medium",timeStyle:"short"}).format(e)}function lt(t,e="Untitled"){return String(t??e).trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,"-").replace(/\s+/g," ").slice(0,90)||e}function Io(t,e){const r=URL.createObjectURL(t),a=document.createElement("a");a.href=r,a.download=e,document.body.append(a),a.click(),a.remove(),URL.revokeObjectURL(r)}function ko(t,e,r){if(!e)return t;const a=e.toLowerCase();return t.filter(n=>r(n).toLowerCase().includes(a))}function Co(t){return[...new Set(t.flatMap(e=>e.tags))].sort((e,r)=>e.localeCompare(r))}function Eo(t=""){return t?`
    <aside class="quick-tools" aria-label="Chapter audio">
      <div class="quick-tools-frame">
        <div class="quick-tools-label">Audio</div>
        <div class="quick-tools-body">${t}</div>
      </div>
    </aside>
  `:""}function Ee(t,e,r="",a=!1){bn(a),lr?.disconnect(),fa?.(),fa=void 0;const n=t.includes('class="editor-shell"'),o=n&&_.querySelector(".editor-shell")?.dataset.chapterId===c.route.params.chapterId?new Set([..._.querySelectorAll(".editor-disclosure[open]")].map(f=>f.dataset.panel)):new Set,s=D(),i=et(s),l=`--reader-font-size:${i.fontSize}px;--reader-line-height:${i.lineHeight};--reader-width:${i.width}px;`,d=c.authError?`
        <div class="notice">
          <strong>Sign-in error</strong>
          <div class="muted">${m(c.authError)}</div>
          ${c.authErrorCode==="auth/invalid-credential"||c.authErrorCode==="auth/internal-error"?'<div class="card-actions"><button class="ghost-button" data-action="sign-in-redirect">Try redirect sign-in</button></div>':""}
        </div>
      `:"",u=c.loadError?`<div class="notice"><strong>Load error</strong><div class="muted">${m(c.loadError)}</div></div>`:"",p=c.saveStatus?`<div class="notice"><strong>Status</strong><div class="muted">${m(c.saveStatus)}</div></div>`:"";_.innerHTML=`
    <div class="app-shell edition-shell page-${c.route.name==="missing"?"unknown":c.route.name} ${r?"has-quick-tools":""}" style="${l}">
      <a class="edition-skip" href="#edition-main" data-edition-jump="edition-main">Skip to content</a>
      <header class="sidebar edition-header">
        <div class="edition-nav">
          <a class="brand" href="#/" aria-label="Ulunavir Tales, home">
            <span class="brand-mark" aria-hidden="true">✧</span>
            <span class="brand-text">Ulunavir <span>Tales</span></span>
          </a>
          <nav class="nav-list" aria-label="Main navigation">
            ${pa("/","Main Menu",e==="home")}
            ${pa("/browser","Library",e==="browser")}
            ${pa("/creator","Creator",e==="creator")}
          </nav>
        </div>
        <div class="sidebar-account stack">
          <button class="notice account-card" data-action="open-settings" ${s?'aria-label="Account and reader settings"':"disabled"}>
            <strong>${m(Vt(s))}</strong>
            <div class="muted">${m(s?.email??(c.authClient?.mode==="firebase"?"Sign in to create and manage stories":"Local demo mode"))}</div>
            <span class="compact-account-label" aria-hidden="true">Settings</span>
          </button>
          <button class="login-button" data-action="toggle-login">
            ${c.currentUser?"Log out":"Log in"}
          </button>
        </div>
      </header>
      <main id="edition-main" tabindex="-1" class="content ${n?"is-chapter-editor":""}">${t}</main>
      ${Eo(r)}
    </div>
  `,_.querySelector(".edition-shell").addEventListener("click",f=>{const h=f.target.closest("[data-edition-jump]");if(!h)return;const w=document.getElementById(h.dataset.editionJump);w&&(f.preventDefault(),w.focus({preventScroll:!0}),w.scrollIntoView({block:"start"}))}),(d||u||p)&&_.querySelector(".content").insertAdjacentHTML("afterbegin",`${p}${u}${d}`),ir(_),To();for(const f of _.querySelectorAll(".archive-cover")){const h=()=>{f.closest(".archive-hero").classList.remove("has-archive-cover"),f.remove()};f.complete&&!f.naturalWidth?h():f.addEventListener("error",h,{once:!0})}for(const f of _.querySelectorAll(".editor-disclosure"))f.open=o.has(f.dataset.panel)}const Lr="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";async function Ao(t){const e=t.dataset.animatedSrc,r=t.querySelector("canvas");if(!e||!(r instanceof HTMLCanvasElement)||typeof createImageBitmap!="function"){t.classList.add("has-no-still");return}try{const a=await fetch(e,{mode:"cors",cache:"force-cache"});if(!a.ok)throw new Error(`Image preview returned ${a.status}.`);const n=await createImageBitmap(await a.blob()),o=320,s=Math.max(o/n.width,o/n.height),i=n.width*s,l=n.height*s,d=r.getContext("2d");r.width=o,r.height=o,d.drawImage(n,(o-i)/2,(o-l)/2,i,l),n.close?.(),t.classList.add("has-still")}catch{t.classList.add("has-no-still")}}function To(t=document){const e=t.querySelectorAll("[data-animated-asset-preview]");if(!e.length)return;const r=n=>{n.dataset.stillRequested||(n.dataset.stillRequested="true",Ao(n))},a=new IntersectionObserver(n=>{for(const{target:o,isIntersecting:s}of n)s&&(a.unobserve(o),r(o))});lr=a,e.forEach(n=>{if(n.dataset.previewInitialized==="true")return;n.dataset.previewInitialized="true";const o=n.querySelector(".asset-animated-live"),s=n.dataset.animatedSrc;!(o instanceof HTMLImageElement)||!s||(a.observe(n),n.addEventListener("pointerenter",()=>{a.unobserve(n),r(n),n.classList.remove("is-live-ready"),o.onload=()=>n.classList.add("is-live-ready"),o.src=s,n.classList.add("is-playing")}),n.addEventListener("pointerleave",()=>{n.classList.remove("is-playing","is-live-ready"),o.onload=null,o.src=Lr}))})}async function xo(){const t=D();if(!t)return Ce("Sign in to manage account settings.");const e=et(t);Ee(`
      <div class="stack edition-settings">
        <div class="page-title edition-editorial-title">
          <div>
            <span class="edition-kicker">Your edition</span><h1>Settings</h1>
            <p class="muted">Manage how your author profile appears inside Ulunavir Tales.</p>
          </div>
        </div>
        <div class="edition-settings-layout">
        <nav class="edition-phase-index" aria-label="Settings sections"><h2>Preferences</h2><a href="#edition-profile" data-edition-jump="edition-profile">Author profile</a><a href="#edition-reader-settings" data-edition-jump="edition-reader-settings">Reading experience</a></nav>
        <div class="edition-settings-panels stack">
        <section class="panel stack" id="edition-profile" tabindex="-1">
          <h2>Author profile</h2>
          <div class="notice">
            <strong>Account name</strong>
            <div class="muted">${m(t.name??"Creator")}</div>
          </div>
          <div class="inline-form settings-form">
            <input id="pen-name-input" placeholder="${m(t.name??"Creator")}" value="${m(t.penName??"")}" />
            <button class="ghost-button" data-action="save-pen-name">Save pen name</button>
          </div>
          <div class="muted">
            Leave it empty to fall back to your account name.
          </div>
        </section>
        <section class="panel stack" id="edition-reader-settings" tabindex="-1">
          <div class="section-header">
            <div>
              <h3>Reader Settings</h3>
              <p class="muted">Tune the reading view for long chapters.</p>
            </div>
          </div>
          <div class="inline-form settings-form">
            <label>
              <span class="muted">Font size</span>
              <input id="reader-font-size-input" type="number" min="14" max="24" value="${e.fontSize}" />
            </label>
            <label>
              <span class="muted">Line height</span>
              <input id="reader-line-height-input" type="number" min="1.4" max="2.4" step="0.05" value="${e.lineHeight}" />
            </label>
            <label>
              <span class="muted">Page width</span>
              <input id="reader-width-input" type="number" min="620" max="1200" step="20" value="${e.width}" />
            </label>
            <button class="ghost-button" data-action="save-reader-settings">Save reader settings</button>
          </div>
          <article
            id="reader-settings-preview"
            class="reader-settings-preview markdown-preview"
            style="--reader-font-size:${e.fontSize}px;--reader-line-height:${e.lineHeight};--reader-width:${e.width}px;"
          >
            <h3>The Candlelit Archive</h3>
            <p>
              Rain tapped against the stained glass while the old librarian unfolded a map
              that smelled of dust, sea salt, and dragon smoke.
            </p>
            <p>
              This sample updates live so you can feel the font size, line height, and page
              width before saving your reader settings.
            </p>
          </article>
        </section>
        </div></div>
      </div>
    `,"home")}function pa(t,e,r){return`<a class="nav-link ${r?"is-active":""}" href="#${t}" ${r?'aria-current="page"':""}><span>${e}</span></a>`}function Po(t){const e=t[0],r=e?nt(e):'<div class="edition-cover-blank" aria-hidden="true">✧</div>';return`
    <section class="edition-front" aria-labelledby="edition-title">
      <div class="edition-front-copy">
        <p class="edition-kicker">The reading room</p>
        <h1 id="edition-title">Ulunavir <em>Tales</em></h1>
        <p>Choose a world to get lost in, or make one of your own.</p>
        <div class="card-actions">
          <a class="primary-button" href="#/browser">Explore the library</a>
          <a class="ghost-button" href="#/creator">Creator workspace</a>
        </div>
      </div>
      ${e?`<a class="edition-front-art" href="#/stories/${e.id}?view=browser">
        ${r}<div><span class="edition-kicker">From the library</span><strong>${m(e.title||"Untitled story")}</strong></div>
      </a>`:`<div class="edition-front-art edition-front-empty">${r}</div>`}
    </section>
    ${t.length>1?`<section class="edition-front-shelf stack">
      <div class="section-header"><div><span class="edition-kicker">The collection</span><h2>More worlds to explore</h2></div><a class="ghost-button" href="#/browser">View library</a></div>
      <div class="catalog-grid">${t.slice(1,5).map(a=>qr(a,!0)).join("")}</div>
    </section>`:""}
  `}function Nr(t){return t.length?`
    <section class="panel stack">
      <div class="section-header">
        <div>
          <h3>Ownership Requests</h3>
          <p class="muted">Stories shared with you stay with the current owner until you accept.</p>
        </div>
        <span class="pill">${t.length} pending</span>
      </div>
      <div class="story-list">
        ${t.map(e=>`
          <article class="list-card">
            <div class="stack">
              <div>
                <h3>${m(e.title)}</h3>
                <p class="muted">Requested by ${m(e.pendingTransfer?.requestedByName??e.creatorName)} on ${m(We(e.pendingTransfer?.requestedAt??e.updatedAt))}</p>
              </div>
              <div class="card-actions">
                <button class="primary-button" data-action="accept-story-transfer" data-story-id="${e.id}">Accept</button>
                <button class="ghost-button" data-action="decline-story-transfer" data-story-id="${e.id}">Decline</button>
                <a class="ghost-button" href="#/stories/${e.id}?view=browser">Preview</a>
              </div>
            </div>
          </article>
        `).join("")}
      </div>
    </section>
  `:""}async function Mo(){const t=D();let e=[];const r=c.adapter.listBrowserStories(t?.id).catch(a=>(console.error("Home library failed to load:",a),[]));if(t?.email)try{e=await c.adapter.listIncomingStoryTransfers?.(t.email)??[]}catch(a){console.error("Incoming transfer list failed:",a),c.loadError="Ownership requests could not be loaded right now."}Ee(`
      <div class="stack">
        ${Po((await r).filter(a=>a.visibility==="public").slice(0,5))}
        ${Nr(e)}
      </div>
    `,"home")}async function Lo(){const t=D();let e=[],r=[],a=[],n="";try{e=await c.adapter.listCreatorStories(t?.id)}catch(p){console.error("Creator story list failed:",p),c.loadError="Your stories could not be loaded right now."}if(t)try{n=await On()}catch(p){console.error("User email resolve failed:",p)}if(n){try{r=ft()?await c.adapter.listAllStories():await c.adapter.listEditorStories?.(n)??[]}catch(p){console.error("Editor story list failed:",p),c.loadError="Editor permissions could not be loaded right now."}try{a=await c.adapter.listIncomingStoryTransfers?.(n)??[]}catch(p){console.error("Incoming transfer list failed:",p),c.loadError="Ownership requests could not be loaded right now."}}const o=ke(),s=o.get("q")??"",i=o.get("tag")??"",l=ko(e,s,p=>`${p.title} ${p.tags.join(" ")}`).filter(p=>i?p.tags.includes(i):!0),d=Co(e),u=c.authClient?.mode==="firebase"&&!t?'<div class="notice">Sign in with Firebase to create, edit, and manage your own stories.</div>':"";Ee(`
      <div class="stack edition-studio">
        <div class="page-title edition-editorial-title">
          <div>
            <span class="edition-kicker">Your workspace</span>
            <h1>Creator</h1>
            <p class="muted">Manage your stories and the collections you help edit.</p>
          </div>
          <button class="primary-button" data-action="create-story" ${t?"":"disabled"}>Create story</button>
        </div>
        ${Nr(a)}
        ${u}
        <div class="edition-studio-grid">
        <section class="creator-filters stack" aria-label="Filter your stories">
          <h2>Find a manuscript</h2>
          <div class="search-row">
            <input id="story-search" type="search" aria-label="Search stories by title or tag" placeholder="Search by title or tag" value="${m(s)}" />
            <select id="story-tag-filter" aria-label="Filter stories by tag">
              <option value="">All tags</option>
              ${d.map(p=>`<option value="${m(p)}" ${i===p?"selected":""}>${m(p)}</option>`).join("")}
            </select>
            <button class="ghost-button" data-action="apply-story-filters">Filter</button>
          </div>
          <div class="chip-row">
            ${d.map(p=>`<a class="pill" href="#/creator?tag=${encodeURIComponent(p)}">${m(p)}</a>`).join("")}
          </div>
        </section>
        <div class="edition-studio-collections stack">
        <section class="creator-collection stack">
          <div class="section-header">
            <h2>Your stories</h2>
            <span class="entity-count">${l.length} ${l.length===1?"story":"stories"}</span>
          </div>
          <div class="creator-story-list">
            ${l.length?l.map(p=>Qa(p,{authorView:!0})).join(""):'<div class="empty-state">No stories match this filter yet.</div>'}
          </div>
        </section>
        <section class="creator-collection stack">
          <div class="section-header">
            <div>
              <h2>Stories you can edit</h2>
              ${ft()?'<p class="muted">All stories available through your administrator access.</p>':""}
            </div>
            <span class="entity-count">${r.length} ${r.length===1?"story":"stories"}</span>
          </div>
          <div class="creator-story-list">
            ${r.length?r.map(p=>Qa(p,{editorView:!0})).join(""):'<div class="empty-state">No shared stories yet.</div>'}
          </div>
        </section>
        </div></div>
      </div>
    `,"creator")}function qe(t){return["fit","stretch"].includes(t?.coverImageMode)?t.coverImageMode:"fill"}function Ca(t,e,r=""){const a=t.find(o=>o?.coverImageUrl),n=a?Oe(a.coverImageUrl):"";return`
    <header class="archive-hero ${r} ${n?"has-archive-cover":""}">
      ${n?`<img class="archive-cover cover-${qe(a)}" src="${m(n)}" alt="" />`:""}
      <div class="archive-hero-content">${e}</div>
    </header>
  `}function nt(t,e={}){const r=t?.coverImageUrl?Oe(t.coverImageUrl):"",a=qe(t),n=t?.title||e.fallbackTitle||"Untitled";return`
    <div class="chapter-cover entity-cover cover-mode-${a} ${r?"has-cover":"no-cover"}">
      ${r?`<img src="${m(r)}" alt="Cover for ${m(n)}" loading="lazy" />`:'<div class="chapter-cover-placeholder" aria-hidden="true"></div>'}
      ${e.badge??""}
    </div>
  `}function Qa(t,e={}){const r=e.authorView||e.editorView&&ft(),a=t.arcs.length;return`
    <article class="creator-story">
      <a class="library-volume" href="#/stories/${t.id}">
        ${t.coverImageUrl?nt(t):'<span class="library-volume-mark" aria-hidden="true">✧</span>'}
        <div class="library-volume-information">
          <h3>${m(t.title||"Untitled story")}</h3>
          <div class="library-volume-tags">
            ${e.editorView?`<span>By ${m(t.creatorName)}</span>`:""}
            <span>Updated ${We(t.updatedAt)}</span>
          </div>
          ${t.tags.length?`<div class="library-volume-tags">${t.tags.map(n=>`<span>${m(n)}</span>`).join("")}</div>`:""}
        </div>
        <div class="library-volume-end">
          <span class="status-pill">${m(t.visibility)}</span>
          <span class="entity-count">${a} ${a===1?"arc":"arcs"}</span>
        </div>
      </a>
      ${r?`<button class="small-button chapter-icon-button danger-icon" title="Delete story" aria-label="Delete ${m(t.title||"story")}" data-action="delete-story" data-story-id="${t.id}">🗑</button>`:""}
    </article>
  `}async function No(){const t=await c.adapter.listBrowserStories(D()?.id),e=ke(),r=[...new Set(t.map(n=>n.creatorName||"Unknown author"))].sort((n,o)=>n.localeCompare(o)),a=r.includes(e.get("creator"))?e.get("creator"):"";Ee(`
      <div class="stack library-page">
        <header class="library-intro">
          <div>
            <span class="edition-kicker">The public collection</span>
            <h1>Story library</h1>
            <p class="muted">Discover public stories by title, author, or tag.</p>
          </div>
        </header>
        <div class="edition-library-grid">
        <form class="library-discovery" role="search" aria-label="Search the library">
          <h2>Browse the shelves</h2>
          <label class="library-search">
            <span>Search stories</span>
            <input id="library-search" name="q" type="search" autocomplete="off" placeholder="Title, author, or tag" value="${m(e.get("q")??"")}" />
          </label>
          <label>
            <span>Author</span>
            <select id="browser-creator-filter" name="creator">
              <option value="">All authors</option>
              ${r.map(n=>`<option value="${m(n)}" ${a===n?"selected":""}>${m(n)}</option>`).join("")}
            </select>
          </label>
          <label>
            <span>View</span>
            <select id="browser-group-mode" name="group">
              <option value="flat">All stories</option>
              <option value="grouped" ${e.get("group")==="grouped"?"selected":""}>By author</option>
            </select>
          </label>
        </form>
        <section class="library-results" aria-label="Library results">
          <p class="library-result-status" role="status" aria-atomic="true"></p>
          <div class="library-shelves"></div>
          <button type="button" class="ghost-button library-more" hidden>Show more stories</button>
        </section>
        </div>
      </div>
    `,"browser"),qo(t)}function Za(t){return t.toLowerCase().normalize("NFKD").replace(new RegExp("\\p{M}","gu"),"").replaceAll("ı","i")}function qo(t){const e=_.querySelector(".library-discovery"),r=e.elements.q,a=e.elements.creator,n=e.elements.group,o=_.querySelector(".library-result-status"),s=_.querySelector(".library-shelves"),i=_.querySelector(".library-more"),l=24;let d=l;const u=t.map(h=>({story:h,creator:h.creatorName||"Unknown author",text:Za(`${h.title} ${h.creatorName||"Unknown author"} ${h.tags.join(" ")}`)})),p=(h=!1)=>{const w=Za(r.value.trim()).split(/\s+/).filter(Boolean);let $=u.filter(T=>(!a.value||T.creator===a.value)&&w.every(y=>T.text.includes(y)));const I=n.value==="grouped";I&&($=$.slice().sort((T,y)=>T.creator.localeCompare(y.creator)));const g=$.slice(0,d),k=$.length>d?`Showing ${g.length} of ${$.length} stories`:w.length||a.value?`${$.length} ${$.length===1?"story":"stories"} found`:`${$.length} public ${$.length===1?"story":"stories"}`;o.textContent!==k&&(o.textContent=k);const S=new Map;for(const T of g){const y=I?T.creator:"";S.has(y)||S.set(y,[]),S.get(y).push(T.story)}s.innerHTML=[...S].map(([T,y])=>`
      <section class="catalog-shelf" ${T?"":'aria-label="Public stories"'}>
        ${T?`<h2>${m(T)}</h2>`:""}
        <div class="catalog-grid">${y.map(E=>qr(E,!I)).join("")}</div>
      </section>
    `).join(""),$.length||(s.innerHTML=`<div class="library-empty">
        <h2>${t.length?"No matching stories":"No public stories yet"}</h2>
        ${t.length?'<button type="button" class="ghost-button" data-library-reset>Clear filters</button>':""}
      </div>`),i.hidden=$.length<=d,h&&s.querySelectorAll(".catalog-story")[d-l]?.focus()},f=()=>{d=l;const h=new URLSearchParams;r.value.trim()&&h.set("q",r.value.trim()),a.value&&h.set("creator",a.value),n.value==="grouped"&&h.set("group","grouped");const w=`#/browser${h.size?`?${h}`:""}`;window.location.hash!==w&&window.history.replaceState(window.history.state,"",w),p()};e.addEventListener("submit",h=>{h.preventDefault(),f()}),r.addEventListener("input",f),a.addEventListener("change",f),n.addEventListener("change",f),s.addEventListener("click",h=>{h.target.closest("[data-library-reset]")&&(r.value="",a.value="",n.value="flat",f(),r.focus())}),i.addEventListener("click",()=>{d+=l,p(!0)}),p()}function qr(t,e){const r=t.arcs.length;return`
    <a class="catalog-story" href="#/stories/${t.id}?view=browser">
      ${nt(t)}
      <div class="catalog-story-copy">
        <h3>${m(t.title||"Untitled story")}</h3>
        ${e?`<p class="muted">By ${m(t.creatorName||"Unknown author")}</p>`:""}
        ${t.tags.length?`<ul class="catalog-tags" aria-label="Story tags">${t.tags.map(a=>`<li>${m(a)}</li>`).join("")}</ul>`:""}
        <div class="catalog-story-foot">
          <span>${r} ${r===1?"arc":"arcs"}</span>
          <span class="catalog-read">Read story</span>
        </div>
      </div>
    </a>
  `}function Uo(t,e=!1){const r=t.editorEmails??[];return r.length?`
    <div class="editor-chip-list" aria-label="Story editors">
      ${r.map(a=>`
        <span class="editor-chip">
          <span>${m(a)}</span>
          ${e?`
            <button
              class="small-button editor-remove-button"
              type="button"
              title="Remove editor"
              data-action="remove-story-editor"
              data-story-id="${t.id}"
              data-editor-email="${m(a)}"
            >🗑</button>
          `:""}
        </span>
      `).join("")}
    </div>
  `:""}async function Ro(t){const e=await c.adapter.getStory(t);if(!e)return Ce("Story not found.");const r=pr(e),a=rt(e),n=ke().get("view")==="browser",o=ke().get("transfer")==="1",s=e.pendingTransferStatus==="pending"?e.pendingTransfer:null;if(!wa(e))return Ce("This story is private.");const i=n||!a;Ee(`
      <div class="stack edition-story ${i?"edition-public":"edition-manage"}">
        ${ea([[i?"#/browser":"#/creator",i?"Library":"Creator"],["",e.title]])}
        ${i?Ca([e],`
          <div class="folio-kicker">Story</div>
          <h1>${m(e.title)}</h1>
          <p>By ${m(e.creatorName)}</p>
          <div class="card-actions">
            ${e.tags.map(l=>`<span class="pill">${m(l)}</span>`).join("")}
            ${a?`<a class="ghost-button" href="#/stories/${e.id}">Edit story</a>`:""}
          </div>
        `,"story-masthead"):`
        <div class="page-title">
          <div>
            <h1>${m(e.title)}</h1>
            <p class="muted">Set visibility, manage arcs, and organize the reading order.</p>
          </div>
          <div class="card-actions">
            ${a&&!n?'<button class="ghost-button" data-action="export-story" data-story-id="'+e.id+'">Export</button>':""}
            ${r&&!n?'<button class="ghost-button" type="button" data-action="add-story-editor" data-story-id="'+e.id+'">Add an Editor</button>':""}
            ${r&&!n?'<button class="ghost-button" type="button" data-action="open-story-transfer" data-story-id="'+e.id+'">Transfer Ownership</button>':""}
            ${a&&!n?'<button class="primary-button" data-action="create-arc" data-story-id="'+e.id+'">New arc</button>':""}
          </div>
        </div>
        `}
        ${a?`
        ${i?'<details class="story-settings-disclosure"><summary>Story settings</summary>':""}
        <section class="panel stack">
          <div class="inline-form">
            <input id="story-title-input" value="${m(e.title)}" ${a?"":"disabled"} />
            <input id="story-tags-input" value="${m(e.tags.join(", "))}" ${a?"":"disabled"} />
            <select id="story-visibility-input" ${a?"":"disabled"}>
              ${["public","unlisted","private"].map(l=>`<option value="${l}" ${e.visibility===l?"selected":""}>${l}</option>`).join("")}
            </select>
            ${a?'<button class="ghost-button" data-action="save-story-settings" data-story-id="'+e.id+'">Save</button>':""}
          </div>
          ${a&&!n?`
            <div class="chapter-cover-control entity-cover-control">
              <label for="story-cover-input">Story cover image</label>
              <input id="story-cover-input" value="${m(e.coverImageUrl??"")}" placeholder="Paste an Imgur, Pixhost, or direct image URL" />
              <label for="story-cover-mode-input">Cover placement</label>
              <select id="story-cover-mode-input">
                <option value="fill" ${qe(e)==="fill"?"selected":""}>Fill — cover the full area, crop if needed</option>
                <option value="fit" ${qe(e)==="fit"?"selected":""}>Fit — show the complete image without cropping</option>
                <option value="stretch" ${qe(e)==="stretch"?"selected":""}>Stretch — resize the image to the exact card shape</option>
              </select>
            </div>
          `:""}
          <div class="notice">
            <strong>${m(e.creatorName)}</strong>
            <div class="muted">Created ${We(e.createdAt)}. Visibility is currently ${m(e.visibility)}.</div>
            ${e.editorEmails?.length?`
              <div class="muted">Editors</div>
              ${Uo(e,r&&!n)}
            `:""}
          </div>
          ${r&&s?`
            <div class="notice">
              <strong>Transfer pending</strong>
              <div class="muted">Waiting for ${m(s.targetEmail??"")} to accept. Ownership stays with you until they do.</div>
              <div class="card-actions">
                <button class="ghost-button" data-action="cancel-story-transfer" data-story-id="${e.id}">Cancel transfer</button>
              </div>
            </div>
          `:""}
          ${r&&!n&&o?`
            <div class="notice stack">
              <div>
                <strong>Transfer ownership</strong>
                <div class="muted">Enter the recipient Gmail and type TRANSFER. The story stays with you until they accept.</div>
              </div>
              <div class="inline-form">
                <input id="story-transfer-email-input" placeholder="friend@gmail.com" />
                <input id="story-transfer-confirm-input" placeholder="Type TRANSFER" />
              </div>
              <div class="card-actions">
                <button class="primary-button" data-action="submit-story-transfer" data-story-id="${e.id}">Send request</button>
                <button class="ghost-button" data-action="close-story-transfer" data-story-id="${e.id}">Close</button>
              </div>
              <div class="muted">Wrong email does not remove the story from you. It only creates a pending request that you can cancel.</div>
            </div>
          `:""}
        </section>
        ${i?"</details>":""}
        `:""}
        <section class="collection-section stack">
          <div class="section-header edition-section-heading"><div><span class="edition-kicker">Reading order</span><h2>Story arcs</h2></div><span class="entity-count">${e.arcs.length} ${e.arcs.length===1?"arc":"arcs"}</span></div>
          <div class="${i?"archive-chapter-list":"nested-list arc-card-grid"}">
            ${e.arcs.length?e.arcs.map((l,d)=>i?Oo(l,e,d,a):Do(l,e,a,d)).join(""):`<div class="empty-state">${i?"No arcs are available yet.":"No arcs yet. Create the first arc to start structuring this story."}</div>`}
          </div>
        </section>
      </div>
    `,n?"browser":a?"creator":"browser")}function Oo(t,e,r,a){const n=t.chapters.filter(o=>ht(o,a)).length;return`
    <a class="archive-arc-entry" href="#/stories/${e.id}/arcs/${t.id}?view=browser">
      ${nt(t)}
      <div class="archive-arc-copy">
        <span class="folio-kicker">Arc ${r+1}</span>
        <h3>${m(t.title||"Untitled arc")}</h3>
        <span class="muted">${n} ${n===1?"chapter":"chapters"}</span>
      </div>
      <span class="archive-arc-link">Browse chapters</span>
    </a>
  `}function Do(t,e,r,a,n=!1){const o=`#/stories/${e.id}/arcs/${t.id}${n?"?view=browser":""}`,s=n?t.chapters.filter(oe).length:t.chapters.length;return`
    <article class="chapter-card entity-card arc-cover-card">
      ${nt(t)}
      <h3 class="chapter-card-title">${m(t.title||"Untitled arc")}</h3>
      <p class="muted chapter-card-date">Updated ${We(t.updatedAt)}</p>
      <div class="entity-card-meta">
        <span class="entity-count">${s} ${s===1?"chapter":"chapters"}</span>
      </div>
      ${r&&!n?`
        <div class="entity-card-actions" aria-label="Arc actions">
          <button class="small-button chapter-icon-button" title="Move arc up" aria-label="Move arc up" data-action="move-arc-up" data-story-id="${e.id}" data-index="${a}" ${a===0?"disabled":""}>↑</button>
          <button class="small-button chapter-icon-button" title="Move arc down" aria-label="Move arc down" data-action="move-arc-down" data-story-id="${e.id}" data-index="${a}" ${a===e.arcs.length-1?"disabled":""}>↓</button>
          <button class="small-button chapter-icon-button danger-icon" title="Delete arc" aria-label="Delete arc" data-action="delete-arc" data-story-id="${e.id}" data-arc-id="${t.id}">🗑</button>
        </div>
      `:""}
      <a class="ghost-button chapter-open-button" href="${o}">${n?"Browse chapters":"Open arc"}</a>
    </article>
  `}function Bo(t,e,r=!1,a=""){return`
    <div class="phase-separator">
      <span class="phase-line"></span>
      ${e&&!r?`<button class="phase-title" data-action="rename-phase" data-arc-id="${a}" data-phase-id="${t.id}" data-phase-title="${m(t.title)}">${m(t.title)}</button>`:`<span class="phase-title">${m(t.title)}</span>`}
      <span class="phase-line"></span>
    </div>
  `}function Vo(t){const e=t.characters??[],r=Re(t)==="markdown";return`
    <section class="panel stack character-panel">
      <div class="section-header">
        <div>
          <h3>Characters</h3>
          <p class="muted">Create reusable speaker colors for dialogue in this chapter.</p>
        </div>
        <div class="card-actions">
          <span class="pill">${e.length} character(s)</span>
          <button class="small-button" type="button" data-action="export-characters" ${e.length?"":"disabled"}>Export</button>
          <button class="small-button" type="button" data-action="open-character-import">Import</button>
        </div>
      </div>
      <div id="character-transfer-status" class="muted" role="status"></div>
      <div id="character-import-panel" hidden>
        <div class="stack">
          <label for="character-import-input">Paste exported characters</label>
          <textarea id="character-import-input" rows="6" placeholder="Paste the character export from your clipboard here."></textarea>
          <p class="muted">Matching Dialogue IDs update existing characters. Other characters are kept.</p>
          <div class="card-actions">
            <button class="ghost-button" type="button" data-action="import-characters" data-chapter-id="${t.id}">Import characters</button>
            <button class="small-button" type="button" data-action="cancel-character-import">Cancel</button>
          </div>
        </div>
      </div>
      ${r?`
        <div class="character-form">
          <input id="character-record-id-input" type="hidden" value="" />
          <input id="character-display-name-input" placeholder="Display name, for example Julius Vane" />
          <input id="character-dialog-id-input" placeholder="Dialogue ID, for example jv" />
          <label class="character-portrait-control">
            <span>Portrait image (optional)</span>
            <input id="character-portrait-input" type="text" placeholder="Imgur, Pixhost, or direct image URL" />
            <span class="muted">Displayed as a fixed square in dialogue. Leave empty to remove it.</span>
          </label>
          <label class="character-color-control">
            <span>Main color</span>
            <input id="character-main-color-input" type="color" value="#8f5f35" />
          </label>
          <label class="character-color-control">
            <span>Secondary color</span>
            <input id="character-secondary-color-input" type="color" value="#d7b56d" />
          </label>
          <div class="character-form-actions">
            <button id="save-character-button" class="ghost-button" data-action="add-character" data-chapter-id="${t.id}">Add character</button>
            <button id="cancel-character-edit-button" class="small-button" data-action="cancel-character-edit" type="button" hidden>Cancel</button>
          </div>
        </div>
        <div class="notice character-syntax"><span class="mono">Use [dialog: jv] Hello or [dialog: jv: ???] Hello.</span></div>
      `:'<div class="notice">Character dialogue blocks are available in Markdown Mode only.</div>'}
      <div class="character-list">
        ${e.length?e.map(a=>{const n=ue(a.mainColor,"#8f5f35"),o=ue(a.secondaryColor,"#d7b56d"),s=a.dialogId??a.name,i=a.displayName??a.name??s,l=`[dialog: ${s}] `;return`
            <article class="character-item" style="--character-main: ${n}; --character-secondary: ${o};">
              <div class="character-item-header">
                <div class="character-swatches" aria-label="Character colors">
                  <span class="character-swatch" style="background: ${n}"></span>
                  <span class="character-swatch" style="background: ${o}"></span>
                </div>
                <div>
                  <strong>${m(i)}</strong>
                  <div class="muted mono">ID: ${m(s)}</div>
                </div>
              </div>
              ${a.portraitUrl?`<img class="character-portrait-preview" src="${m(Oe(a.portraitUrl))}" alt="Portrait of ${m(i)}" loading="lazy" />`:""}
              <div class="muted mono">${m(l)}Hello</div>
              ${r?`
                <div class="card-actions">
                  <button class="small-button" data-action="insert-dialog-marker" data-character-id="${m(s)}">Insert dialog</button>
                  <button class="small-button" data-action="copy-dialog-marker" data-character-id="${m(s)}">Copy</button>
                  <button class="small-button" data-action="edit-character" data-character-record-id="${a.id}" data-character-dialog-id="${m(s)}" data-character-display-name="${m(i)}" data-character-portrait-url="${m(a.portraitUrl??"")}" data-character-main-color="${n}" data-character-secondary-color="${o}">Edit</button>
                  <button class="small-button danger-icon" title="Delete character" aria-label="Delete character" data-action="delete-character" data-chapter-id="${t.id}" data-character-id="${a.id}">🗑</button>
                </div>
              `:""}
            </article>
          `}).join(""):'<div class="empty-state">No characters in this chapter yet.</div>'}
      </div>
    </section>
  `}function jo(t){const e=t.soundtracks??[],r=Re(t)==="markdown";return`
    <section class="panel stack soundtrack-panel">
      <div class="section-header">
        <div>
          <h3>Soundtracks</h3>
          <p class="muted">Add YouTube links or direct MP3 URLs for this chapter.</p>
        </div>
        <span class="pill">${e.length} track(s)</span>
      </div>
      <div class="inline-form soundtrack-form">
        <input id="soundtrack-label-input" placeholder="Optional label, for example Tavern Theme" />
        <input id="soundtrack-url-input" placeholder="YouTube or direct MP3 URL" />
        <select id="soundtrack-track-type-input" aria-label="Audio track">
          <option value="soundtrack" selected>Soundtrack</option>
          <option value="ambience">Ambience</option>
          <option value="sound-effect">Sound Effect</option>
        </select>
        <button class="ghost-button" data-action="add-soundtrack" data-chapter-id="${t.id}">Add soundtrack</button>
      </div>
      <div class="soundtrack-list">
        ${e.length?e.map(a=>{const n=se(a.trackType),o=tt(a.volumeMultiplier);return`
                <article class="soundtrack-item track-${n}">
                  <div>
                    <strong>${m(a.label?.trim()||"Untitled soundtrack")}</strong>
                    <span class="audio-track-pill">${m(x[n].label)}</span>
                    ${r?`<div class="muted mono">[music: ${m(a.id)}]</div>`:""}
                    <div class="muted mono">${m(a.url??"")}</div>
                  </div>
                  <div class="soundtrack-settings">
                    <label>
                      <span>Track</span>
                      <select data-action="update-soundtrack-setting" data-setting="trackType" data-chapter-id="${t.id}" data-soundtrack-id="${a.id}">
                        <option value="soundtrack" ${n==="soundtrack"?"selected":""}>Soundtrack</option>
                        <option value="ambience" ${n==="ambience"?"selected":""}>Ambience</option>
                        <option value="sound-effect" ${n==="sound-effect"?"selected":""}>Sound Effect</option>
                      </select>
                    </label>
                    <label>
                      <span>Track volume <output data-track-volume-output="${a.id}">${o}%</output></span>
                      <input type="range" min="0" max="200" step="5" value="${o}" data-action="update-soundtrack-setting" data-setting="volumeMultiplier" data-chapter-id="${t.id}" data-soundtrack-id="${a.id}" />
                    </label>
                  </div>
                  <div class="card-actions">
                    <button class="small-button" data-action="preview-soundtrack" data-soundtrack-id="${a.id}" aria-pressed="false">Preview</button>
                    ${r?`<button class="small-button" data-action="copy-soundtrack-marker" data-soundtrack-id="${a.id}">Copy cue</button>`:""}
                    <button class="danger-button" data-action="delete-soundtrack" data-chapter-id="${t.id}" data-soundtrack-id="${a.id}">Remove</button>
                  </div>
                </article>
              `}).join(""):'<div class="empty-state">No soundtrack links yet.</div>'}
      </div>
    </section>
  `}function _o(t){const e=t.videos??[],r=Re(t)==="markdown";return`
    <section class="panel stack video-panel">
      <div class="section-header">
        <div>
          <h3>Videos</h3>
          <p class="muted">Add YouTube videos and place them inside this markdown chapter.</p>
        </div>
        <span class="pill">${e.length} video(s)</span>
      </div>
      ${r?`<div class="inline-form video-form">
              <input id="video-label-input" placeholder="Optional label, for example Prophecy Scene" />
              <input id="video-url-input" placeholder="https://youtube.com/watch?v=...&t=20s" />
              <button class="ghost-button" data-action="add-video" data-chapter-id="${t.id}">Add video</button>
            </div>`:'<div class="notice">Video embeds are available in Markdown Mode only.</div>'}
      <div class="video-list">
        ${e.length?e.map(a=>`
                <article class="video-item">
                  <div>
                    <strong>${m(a.label?.trim()||"Untitled video")}</strong>
                    ${r?`<div class="muted mono">[video: ${m(a.id)}]</div>`:""}
                    <div class="muted mono">${m(a.url??"")}</div>
                  </div>
                  <div class="card-actions">
                    ${r?`<button class="small-button" data-action="copy-video-marker" data-video-id="${a.id}">Copy embed</button>`:""}
                    <button class="danger-button" data-action="delete-video" data-chapter-id="${t.id}" data-video-id="${a.id}">Remove</button>
                  </div>
                </article>
              `).join(""):'<div class="empty-state">No video links yet.</div>'}
      </div>
    </section>
  `}function Fo(t,e=!1){const r=D(),a=t.reactions??{},n=["🔥","😮","💀","❤️"],o=t.comments??[];return`
    <section class="panel stack engagement-panel">
      <div class="section-header">
        <div>
          <h2>Comments &amp; reactions</h2>
        </div>
      </div>
      <div class="reaction-row">
        ${n.map(s=>{const i=a[s]??[],l=r?.id&&i.includes(r.id);return`<button class="ghost-button ${l?"is-active":""}" aria-pressed="${!!l}" data-action="toggle-reaction" data-chapter-id="${t.id}" data-emoji="${s}" ${r?"":"disabled"}>${s} ${i.length}</button>`}).join("")}
      </div>
      <div class="comment-list">
        ${o.length?o.map((s,i)=>{const l=!!(r?.id&&(e||s.userId===r.id));return`
            <article class="notice">
              <div class="comment-header">
                <div>
                  <strong>${m(s.userName??"Reader")}</strong>
                  <div class="muted">${We(s.createdAt)}</div>
                </div>
                ${l?`<button class="small-button danger-icon" type="button" title="Delete comment" aria-label="Delete comment" data-action="delete-comment" data-chapter-id="${t.id}" data-comment-id="${m(s.id??"")}" data-comment-index="${i}">🗑</button>`:""}
              </div>
              <p>${m(s.body??"")}</p>
            </article>
          `}).join(""):'<div class="empty-state">No comments yet.</div>'}
      </div>
      ${r?`
        <div class="inline-form">
          <input id="chapter-comment-input" aria-label="Comment" placeholder="Write a comment…" />
          <button class="ghost-button" data-action="add-comment" data-chapter-id="${t.id}">Add comment</button>
        </div>
      `:'<div class="muted">Sign in to react or comment.</div>'}
    </section>
  `}function Ur(t,e){if(!t.length)return"";const r=c.soundtrack.chapterId===e.id?yr(e):$a(e.audioSettings),a={master:r.masterVolume,soundtrack:r.soundtrackVolume,ambience:r.ambienceVolume,"sound-effect":r.soundEffectVolume},n=new Set(t.map(i=>i.trackType)),o=(i,l,d)=>`
    <button
      class="quick-tool-button volume-button track-${i} ${c.soundtrack.volumeOpen===i?"is-open":""}"
      data-action="toggle-audio-volume"
      data-audio-volume="${i}"
      data-wheel-volume="true"
      style="--volume-fill: ${a[i]}%;"
      title="${m(l)} volume ${a[i]}%"
      ${i!=="master"&&!n.has(i)?"disabled":""}
      aria-label="${m(l)} volume"
      aria-expanded="${c.soundtrack.volumeOpen===i}"
    ><span class="quick-tool-icon" aria-hidden="true">${d}</span></button>
    <div class="volume-popout" data-volume-popout="${i}" ${c.soundtrack.volumeOpen===i?"":"hidden"}>
      <strong>${m(l)}</strong>
      <input class="volume-slider" type="range" aria-label="${m(l)} volume" min="0" max="100" step="1" value="${a[i]}" data-action="set-audio-volume" data-audio-volume="${i}" />
      <div class="quick-tool-status" data-audio-volume-value="${i}">${a[i]}%</div>
    </div>
  `,s=(i,l)=>{const d=N(i),u=c.soundtrack.chapterId===e.id?W(i):null;return`
      <button
        class="quick-tool-button audio-play-button track-${i} ${u&&!d.paused?"is-active":""}"
        data-action="toggle-audio-channel"
        data-audio-channel="${i}"
        aria-pressed="${String(!!u&&!d.paused)}"
        title="${m(`${d.paused?"Play":"Pause"} ${x[i].label}`)}"
        ${n.has(i)?"":"disabled"}
      ><span class="quick-tool-icon" aria-hidden="true">${l}</span></button>
    `};return`
    <div class="quick-tool-stack">
      ${o("master","Master","M")}
      ${s("soundtrack","♪")}
      ${o("soundtrack","Soundtrack","S")}
      ${s("ambience","≈")}
      ${o("ambience","Ambience","A")}
      ${o("sound-effect","Sound Effect","FX")}
      <div class="audio-channel-status" data-audio-status="soundtrack"></div>
      <div class="audio-channel-status" data-audio-status="ambience"></div>
      <div class="audio-channel-status" data-audio-status="sound-effect"></div>
    </div>
  `}async function Ho(t,e){const[r,a]=await Promise.all([c.adapter.getStory(t),c.adapter.getArc(e)]);if(!r||!a)return Ce("Arc not found.");const n=rt(r),o=ke().get("view")==="browser";if(!wa(r))return Ce("This story is private.");const s=o||!n,i=(a.chapters??[]).filter(u=>ht(u,n)),l=[],d=(a.phases??[]).map((u,p)=>{const f=(u.chapters??[]).filter(w=>ht(w,n));if(s&&!f.length)return"";const h="edition-phase-"+p;return s&&l.push({anchor:h,title:u.title||"Chapters",count:f.length}),`
      <section class="phase-block stack" id="${h}" tabindex="-1">
        ${Bo(u,n,o,a.id)}
        <div class="${s?"archive-chapter-list":"nested-list chapter-card-grid"}">
          ${f.length?f.map((w,$)=>s?Wo(w,r,a,i.findIndex(I=>I.id===w.id)):Yo(w,r,a,n,$,o,u)).join(""):'<div class="empty-state">No chapters in this phase yet.</div>'}
        </div>
      </section>
    `}).join("");if(Ee(`
      <div class="stack edition-arc ${s?"edition-public":"edition-manage"}">
        ${ea([[s?"#/browser":"#/creator",s?"Library":"Creator"],["#/stories/"+r.id+(s?"?view=browser":""),r.title],["",a.title]])}
        ${s?Ca([a,r],`
          <div class="folio-kicker">${m(r.title)}</div>
          <h1>${m(a.title)}</h1>
          <p>${i.length} ${i.length===1?"chapter":"chapters"}</p>
          ${n?`<a class="ghost-button" href="#/stories/${r.id}/arcs/${a.id}">Edit arc</a>`:""}
        `,"arc-masthead"):`
        <div class="page-title">
          <div>
            <h1>${m(a.title)}</h1>
            <p class="muted">Manage the chapter list and reading order for this arc.</p>
          </div>
          <div class="card-actions">
            ${n&&!o?'<button class="ghost-button" data-action="create-phase" data-arc-id="'+a.id+'">New phase</button>':""}
            ${n&&!o?`<button class="ghost-button" type="button" data-action="open-chapter-import">Import Chapter</button>
              <input type="file" id="arc-chapter-import" data-arc-id="${m(a.id)}" data-story-id="${m(r.id)}" accept=".json,application/json" multiple hidden />`:""}
            ${n&&!o?'<button class="primary-button" data-action="create-chapter" data-arc-id="'+a.id+'" data-story-id="'+r.id+'">New chapter</button>':""}
          </div>
        </div>
        `}
        ${n&&!o?`
          <section class="panel stack">
            <div class="inline-form">
              <input id="arc-title-input" value="${m(a.title)}" />
              <button class="ghost-button" data-action="save-arc-title" data-arc-id="${a.id}" data-story-id="${r.id}">Save arc</button>
            </div>
            <div class="chapter-cover-control entity-cover-control">
              <label for="arc-cover-input">Arc cover image</label>
              <input id="arc-cover-input" value="${m(a.coverImageUrl??"")}" placeholder="Paste an Imgur, Pixhost, or direct image URL" />
              <label for="arc-cover-mode-input">Cover placement</label>
              <select id="arc-cover-mode-input">
                <option value="fill" ${qe(a)==="fill"?"selected":""}>Fill — cover the full area, crop if needed</option>
                <option value="fit" ${qe(a)==="fit"?"selected":""}>Fit — show the complete image without cropping</option>
                <option value="stretch" ${qe(a)==="stretch"?"selected":""}>Stretch — resize the image to the exact card shape</option>
              </select>
            </div>
        </section>`:""}
        ${n&&!o?'<div id="chapter-import-status" role="status" hidden></div>':""}
        <div class="edition-arc-grid ${s&&l.length?"has-phase-index":""}">
          ${s&&l.length?`<nav class="edition-phase-index" aria-label="Arc contents"><h2>In this arc</h2>${l.map(u=>`<a href="#${u.anchor}" data-edition-jump="${u.anchor}"><span>${m(u.title)}</span><span>${u.count}</span></a>`).join("")}</nav>`:""}
          <div class="edition-phases stack">${d||`<div class="empty-state">${s?"No chapters are available yet.":"No chapters yet. Add one to begin writing."}</div>`}</div>
        </div>
      </div>
    `,o?"browser":n?"creator":"browser"),n&&!o){const u=document.querySelector("#story-transfer-button");u&&u.addEventListener("click",p=>{p.preventDefault(),p.stopPropagation(),showStoryTransferModal(r.id)})}}async function zo(t){const e=[...t.files].sort((i,l)=>i.name.localeCompare(l.name,"en",{numeric:!0}));if(t.value="",!e.length)return;const r=document.querySelector("#chapter-import-status"),a=document.querySelector('[data-action="open-chapter-import"]'),n=window.location.hash,{arcId:o,storyId:s}=t.dataset;r.hidden=!1,r.className="notice",r.textContent="Validating chapter files…",a.disabled=!0;try{if(e.length>wn||e.reduce((f,h)=>f+h.size,0)>75e5)throw new Error("Select up to 20 chapter files and a total of 7.5 MB at a time.");const i=[],l=new Set;for(const f of e)try{if(!/\.json$/i.test(f.name)||f.size>cr)throw new Error("Use a JSON file up to 750 KB.");const h=In(await f.text(),w=>{const $=JSON.stringify({format:"ulunavir-characters",version:1,characters:w});return Tr($,[]).characters},Sa);if(l.has(h.importId))throw new Error("Another selected file has the same importId.");l.add(h.importId),i.push(h)}catch(h){throw new Error(`${f.name}: ${h.message}`)}const d=await c.adapter.getStory(s);if(!d||!rt(d))throw new Error("You do not have permission to edit this story.");if(window.location.hash!==n)return;r.textContent="Importing chapters…";const u=await c.adapter.createChapters(o,i,s);if(window.location.hash!==n)return;const p=e.length-u.length;c.saveStatus=`${u.length} ${u.length===1?"chapter imported as a draft":"chapters imported as drafts"}.${p?` ${p} already imported.`:""}`,await Xe()}catch(i){r.textContent=`Import failed. ${i.message}`}finally{a.disabled=!1}}function Wo(t,e,r,a){return`
    <a class="archive-chapter-row" href="#/stories/${e.id}/arcs/${r.id}/chapters/${t.id}?view=browser">
      <span class="folio-index" aria-label="Chapter ${a+1}">${String(a+1).padStart(2,"0")}</span>
      <div class="archive-row-entry">
        ${t.coverImageUrl?nt(t):""}
        <div>
          <h3>${m(t.title||"Untitled chapter")}</h3>
          <span class="muted">${oe(t)?"Updated "+We(t.updatedAt):"Draft"}</span>
        </div>
      </div>
      <span class="archive-chapter-action">Read chapter</span>
    </a>
  `}function Yo(t,e,r,a,n,o=!1,s=null){const i=r.phases??[],l=i.findIndex($=>$.id===s?.id),d=l<=0&&n===0,u=l===i.length-1&&n===(s?.chapters?.length??0)-1,p=t.coverImageUrl?Oe(t.coverImageUrl):"",f=["fit","stretch"].includes(t.coverImageMode)?t.coverImageMode:"fill",h=oe(t),w=`#/stories/${e.id}/arcs/${r.id}/chapters/${t.id}${o?"?view=browser":""}`;return`
    <article class="chapter-card">
      <div class="chapter-cover cover-mode-${f} ${p?"has-cover":"no-cover"}">
        ${p?`<img src="${m(p)}" alt="Cover for ${m(t.title||"Untitled chapter")}" />`:'<div class="chapter-cover-placeholder" aria-hidden="true"><span>✦</span></div>'}
        <span class="chapter-lock ${h?"is-published":"is-draft"}" title="${h?"Published":"Draft"}" aria-label="${h?"Published":"Draft"}">${h?"&#128275;":"&#128274;"}</span>
      </div>
      <h3 class="chapter-card-title">${m(t.title||"Untitled chapter")}</h3>
      <p class="muted chapter-card-date">Updated ${We(t.updatedAt)}</p>
      ${a&&!o?`
        <div class="chapter-card-actions" aria-label="Chapter actions">
          <button class="small-button chapter-icon-button" title="Move chapter up" aria-label="Move chapter up" data-action="move-chapter-up" data-arc-id="${r.id}" data-chapter-id="${t.id}" ${d?"disabled":""}>↑</button>
          <button class="small-button chapter-icon-button" title="Move chapter down" aria-label="Move chapter down" data-action="move-chapter-down" data-arc-id="${r.id}" data-chapter-id="${t.id}" ${u?"disabled":""}>↓</button>
          <button class="small-button chapter-icon-button" title="Transfer chapter" aria-label="Transfer chapter" data-action="open-transfer-chapter" data-story-id="${e.id}" data-arc-id="${r.id}" data-phase-id="${s?.id??""}" data-chapter-id="${t.id}">↗</button>
          <button class="small-button chapter-icon-button danger-icon" title="Delete chapter" aria-label="Delete chapter" data-action="delete-chapter" data-story-id="${e.id}" data-arc-id="${r.id}" data-chapter-id="${t.id}">🗑</button>
        </div>
      `:""}
      <a class="ghost-button chapter-open-button" href="${w}">Open chapter</a>
    </article>
  `}function Ko(t,e,r,a,n=!1){return!r&&!a?"":`
    <div class="chapter-pager">
      ${r?`<a class="ghost-button" href="#/stories/${t}/arcs/${e}/chapters/${r.id}${n?"?view=browser":""}">Previous Chapter</a>`:""}
      ${a?`<a class="ghost-button" href="#/stories/${t}/arcs/${e}/chapters/${a.id}${n?"?view=browser":""}">Next Chapter</a>`:""}
    </div>
  `}function Go({story:t,arc:e,chapter:r,editable:a,readableChapters:n,chapterIndex:o,soundtrackQueue:s}){const i=`#/stories/${t.id}/arcs/${e.id}`,l=`${i}/chapters/${r.id}`,d=m(r.title||"Untitled chapter"),u=r.assets??[],p=Re(r),{words:f}=ka(r.body,p),h=Math.ceil(f/220),w=e.phases?.find(k=>k.chapters?.some(S=>S.id===r.id)),$=m(e.title||"Untitled arc"),I=n.map((k,S)=>`
    <li>
      <a href="${i}/chapters/${k.id}?view=browser" ${k.id===r.id?'aria-current="page"':""}>
        <span aria-hidden="true">${String(S+1).padStart(2,"0")}</span>
        ${m(k.title||"Untitled chapter")}
      </a>
    </li>
  `).join(""),g=(k,S)=>k?`
    <a class="folio-neighbor folio-neighbor-${S}" href="${i}/chapters/${k.id}?view=browser">
      <span class="folio-kicker">${S==="previous"?"Previous chapter":"Next chapter"}</span>
      <strong>${m(k.title||"Untitled chapter")}</strong>
    </a>
  `:"";return`
    <div class="chapter-reader stack">
      ${ea([["#/browser","Library"],[`#/stories/${t.id}?view=browser`,t.title],[`${i}?view=browser`,e.title]])}
      ${Ca([r,e,t],`
        <div class="folio-kicker">Chapter ${Math.max(1,o+1)}${w?.title&&w.title!=="Chapters"?` <span aria-hidden="true">·</span> ${m(w.title)}`:""}</div>
        <h1>${d}</h1>
        <p>By ${m(t.creatorName||"Unknown author")}${h?` <span aria-hidden="true">·</span> ${h} min read`:""}${oe(r)?"":' <span aria-hidden="true">·</span> Draft'}</p>
        <div class="chapter-entry-actions">
          <button class="primary-button cinematic-launch" type="button" data-action="open-cinematic-mode">
            <span class="cinematic-icon" aria-hidden="true"></span> Cinematic Mode
          </button>
            <a class="ghost-button edition-read-down" href="#edition-folio" data-edition-jump="edition-folio">Read chapter</a>
          ${a?`<a class="folio-edit-link" href="${l}">Edit chapter</a>`:""}
        </div>
      `,"chapter-masthead")}
      <div class="reader-spread">
        <aside class="reader-aside" aria-label="Reading tools">
          <details class="reader-contents" data-reader-contents>
            <summary>In this arc</summary>
            <nav aria-label="${$} chapter list">
              <a class="reader-arc-title" href="${i}?view=browser">${$}</a>
              <ol>${I}</ol>
            </nav>
          </details>
          <div class="reader-progress">
            <div><label for="reader-progress">Reading progress</label><span aria-hidden="true" data-reader-percent>0%</span></div>
            <progress id="reader-progress" max="100" value="0"></progress>
          </div>
          ${s.length?`
            <section class="reader-audio" aria-label="Chapter audio">
              <h2>Chapter audio</h2>
              ${Ur(s,r)}
            </section>
          `:""}
        </aside>
        <div class="reader-column">
          <article class="chapter-folio" id="edition-folio" tabindex="-1" aria-label="${d}">
            <div class="folio-ornament" aria-hidden="true">✧</div>
            <div class="markdown-preview folio-prose" data-preview-mode="${p}">
              ${r.body?.trim()?Zt(r,"",{chapterReader:!0,showMusicCues:!0}):'<p class="folio-empty">This chapter has no text yet.</p>'}
            </div>
            <div class="folio-ornament folio-ornament-close" aria-hidden="true">✧</div>
          </article>
          <nav class="folio-pager" aria-label="Chapter navigation">
            ${g(n[o-1],"previous")}
            <a class="folio-arc-link" href="${i}?view=browser">All chapters</a>
            ${g(n[o+1],"next")}
          </nav>
          ${u.length?`<section class="panel stack reader-assets"><h2>Referenced images</h2><div class="asset-list">${u.map((k,S)=>Or(k,S)).join("")}</div></section>`:""}
          ${Fo(r,a)}
        </div>
      </div>
    </div>
  `}function Jo(){const t=_.querySelector(".chapter-folio"),e=_.querySelector("#reader-progress"),r=_.querySelector("[data-reader-percent]"),a=_.querySelector("[data-reader-contents]"),n=window.matchMedia("(min-width: 960px)"),o=()=>{a.open=n.matches},s=()=>{const l=t.getBoundingClientRect(),d=document.documentElement.clientHeight,u=Math.max(1,l.height-d*.65),p=Math.round(Math.max(0,Math.min(1,(d*.35-l.top)/u))*100);p!==e.value&&(e.value=p,r.textContent=`${p}%`)},i=new ResizeObserver(s);o(),s(),i.observe(t),n.addEventListener("change",o),window.addEventListener("scroll",s,{passive:!0}),window.addEventListener("resize",s),fa=()=>{i.disconnect(),n.removeEventListener("change",o),window.removeEventListener("scroll",s),window.removeEventListener("resize",s)}}async function Qo(t,e,r){const[a,n,o]=await Promise.all([c.adapter.getStory(t),c.adapter.getArc(e),c.adapter.getChapter(r)]);if(!a||!n||!o)return Ce("Chapter not found.");const s=rt(a),i=ke().get("view")==="browser",l=s&&!i;if(!wa(a))return Ce("This story is private.");if(!ht(o,s))return Ce("This chapter is still a draft.");c.editorCharacters=[...o.characters??[]];const d=vr(o.soundtracks??[]),u=(n.chapters??[]).filter(h=>ht(h,s)),p=u.findIndex(h=>h.id===r),f=!l&&gn();l?Zo(a,n,o,u,p,d):(Ee(Go({story:a,arc:n,chapter:o,editable:s,readableChapters:u,chapterIndex:p,soundtrackQueue:d}),"browser","",f),Jo()),d.length?Qn(o.id,d,{body:o.body,audioSettings:o.audioSettings,editorMode:l}):Te(),f&&Rr(_.querySelector('[data-action="open-cinematic-mode"]'))}function Rr(t){yn(t,(e,r)=>{Kt(),Ia(e,r)})}function Zo(t,e,r,a,n,o){const s=r.assets??[],i=Re(r),l=Pr(r),d=n>0?a[n-1]:null,u=n>=0&&n<a.length-1?a[n+1]:null,p=Ko(t.id,e.id,d,u),f=`
        <div class="editor-shell" data-chapter-id="${m(r.id)}">
          <section class="editor-pane" tabindex="0" aria-label="Chapter editor controls">
            <div class="editor-controls">
              <label class="editor-field-label" for="chapter-title-input">Chapter title</label>
              <input id="chapter-title-input" value="${m(r.title)}" />
              <div class="editor-import-bar">
                <div class="editor-field-label">
                  <label for="chapter-body-input">Chapter text</label>
                  <span class="editor-mode-label">${i==="html"?"Word document":"Markdown"}</span>
                </div>
                <div class="card-actions">
                  <button class="ghost-button" type="button" data-action="open-docx-import">Import .docx</button>
                  ${i==="html"?'<button class="ghost-button" type="button" data-action="switch-markdown-mode">Markdown Mode</button>':""}
                </div>
                <input id="chapter-render-mode-input" type="hidden" value="${i}" />
                <input id="docx-import-input" type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden />
              </div>
              ${i==="html"?`
                <p class="editor-format-note muted">The imported text is locked. Switching to Markdown Mode clears the imported content.</p>
                <div class="html-background-control">
                  <label for="chapter-html-background-input">Background</label>
                  <input id="chapter-html-background-input" type="color" value="${m(l||"#120f0d")}" data-action="set-html-background" />
                  <button class="small-button" type="button" data-action="clear-html-background" aria-label="Use site background" title="Use site background">×</button>
                </div>
              `:""}
              <textarea id="chapter-body-input" class="markdown-area" ${i==="html"?"disabled":""}>${m(r.body)}</textarea>
              <details class="editor-disclosure" data-panel="publishing">
                <summary>Cover &amp; publication <span>${oe(r)?"Published":"Draft"}</span></summary>
                <div class="editor-disclosure-content">
                  <label class="toggle-row">
                    <input id="chapter-published-input" type="checkbox" ${oe(r)?"checked":""} />
                    <span>Published for readers</span>
                  </label>
                  <div class="chapter-cover-control">
                <label for="chapter-cover-input">Chapter cover image</label>
                <div class="inline-form">
                  <input id="chapter-cover-input" value="${m(r.coverImageUrl??"")}" placeholder="Paste an Imgur, Pixhost, or direct image URL" />
                  <button class="ghost-button" type="button" data-action="clear-chapter-cover" data-chapter-id="${r.id}">Clear cover</button>
                </div>
                <label for="chapter-cover-mode-input">Cover placement</label>
                <select id="chapter-cover-mode-input">
                  <option value="fill" ${(r.coverImageMode??"fill")==="fill"?"selected":""}>Fill — cover the full area, crop if needed</option>
                  <option value="fit" ${r.coverImageMode==="fit"?"selected":""}>Fit — show the complete image without cropping</option>
                  <option value="stretch" ${r.coverImageMode==="stretch"?"selected":""}>Stretch — resize the image to the exact card shape</option>
                </select>
                <span class="muted">Paste a URL here, or use the cover button on one of the referenced images below.</span>
                  </div>
                </div>
              </details>
              <details class="editor-disclosure" data-panel="notes">
                <summary>Private notes</summary>
                <div class="editor-disclosure-content">
                  <label class="editor-field-label" for="chapter-dm-notes-input">Chapter / DM notes</label>
                  <p class="editor-format-note muted">Visible to authors and editors.</p>
                  <textarea id="chapter-dm-notes-input" class="markdown-area notes-area" placeholder="Secret prep, reminders, NPC motives…">${m(r.dmNotes??"")}</textarea>
                </div>
              </details>
              <details class="editor-disclosure" data-panel="media">
                <summary>Images, characters &amp; audio</summary>
                <div class="editor-disclosure-content">
                  ${po(r)}
                <div class="panel asset-helper">
                  <div class="section-header">
                    <h3>Image link helper</h3>
                    <span class="pill">Manual Imgur, Pixhost, or external URLs</span>
                  </div>
                  <div class="inline-form asset-form">
                    <input id="asset-name-input" placeholder="Image label, for example cover-art" />
                    <input id="asset-url-input" placeholder="https://i.imgur.com/your-image.jpg or https://pixhost.to/show/..." />
                    <button class="ghost-button" data-action="add-external-asset" data-chapter-id="${r.id}">Add image</button>
                  </div>
                  <div class="notice">
                    Upload the image to Imgur or Pixhost first. You can paste a direct image URL, Pixhost Forum small image code, Pixhost HTML small image code, or a Pixhost show page when the browser allows it.
                  </div>
                  <div class="asset-list asset-tray">
                    ${s.length?s.map((h,w)=>Or(h,w,{chapterId:r.id,editable:!0})).join(""):'<div class="empty-state">No assets in this chapter yet.</div>'}
                  </div>
                </div>
                  ${Vo(r)}
                  ${_o(r)}
                  ${jo(r)}
                </div>
              </details>
              ${p}
            </div>
          </section>
          <section class="preview-pane" tabindex="0" aria-label="Chapter preview">
            <div class="editor-preview-heading">
              <h3>Live preview</h3>
              ${lo(r)}
            </div>
            <div class="editor-preview-paper">
              <div class="markdown-preview folio-prose" data-preview-mode="${i}">${Zt(r,"*Start writing to preview your chapter here.*",{chapterReader:!0,showMusicCues:!0})}</div>
            </div>
          </section>
        </div>
      `;Ee(`
      <div class="stack">
        ${ea([["#/creator","Creator"],["#/stories/"+t.id,t.title],["#/stories/"+t.id+"/arcs/"+e.id,e.title],["",r.title||"Untitled chapter"]])}
        <div class="page-title editor-titlebar">
          <div>
            <h1>${m(r.title||"Untitled chapter")}</h1>
            <p class="muted">Chapter editor</p>
          </div>
          <div class="card-actions editor-page-actions">
            <button class="ghost-button editor-preview-jump" data-action="jump-to-chapter-preview" type="button">Live preview</button>
            <a class="ghost-button" href="#/stories/${t.id}/arcs/${e.id}/chapters/${r.id}?view=browser">Saved preview</a>
            <button class="primary-button" data-action="save-chapter" data-chapter-id="${r.id}">Save</button>
          </div>
        </div>
        ${f}
      </div>
    `,"creator",Ur(o,r))}function Or(t,e=0,r={}){const a=t.url??t.dataUrl??"",n=a?Oe(a):"",o=!!a,s=r.editable&&je(n),i=`![${t.name}](${n})`,l=o?s?`
          <div class="asset-animated-media" data-animated-asset-preview data-animated-src="${m(n)}">
            <canvas aria-hidden="true"></canvas>
            <img class="asset-animated-live" src="${Lr}" alt="${m(t.name)}" />
            <span class="asset-animation-badge">Hover to animate</span>
          </div>
        `:Ar(n,m(t.name)):"";return`
    <article class="asset-item">
      ${r.editable?`
        <div class="asset-actions">
          <button class="small-button asset-action-button" type="button" title="Use as chapter cover" aria-label="Use as chapter cover" data-action="set-chapter-cover" data-chapter-id="${r.chapterId}" data-cover-url="${m(n)}">▣</button>
          <button class="small-button asset-action-button" type="button" title="Copy markdown" data-action="copy-asset-markdown" data-markdown="${m(i)}">⧉</button>
          <button class="small-button asset-action-button danger-icon" type="button" title="Remove image" data-action="delete-asset" data-chapter-id="${r.chapterId}" data-asset-index="${e}">🗑</button>
        </div>
      `:`
        <div class="asset-actions">
          <button class="small-button asset-action-button" type="button" title="Copy markdown" data-action="copy-asset-markdown" data-markdown="${m(i)}">⧉</button>
        </div>
      `}
      ${l}
      <strong title="${m(t.name)}">${m(t.name)}</strong>
      <div class="muted mono asset-markdown" title="${m(i)}">${m(i)}</div>
    </article>
  `}function Ce(t){Ee(`
      <div class="stack">
        <section class="panel missing-panel">
          <h1>Page unavailable</h1>
          <p class="muted">${m(t)}</p>
          <a class="ghost-button" href="#/browser">Browse the library</a>
        </section>
      </div>
    `,"")}function ea(t){return`<nav class="breadcrumbs" aria-label="Breadcrumbs">${t.map(([e,r])=>e?`<a href="${e}">${m(r)}</a>`:`<span aria-current="page">${m(r)}</span>`).join('<span aria-hidden="true">/</span>')}</nav>`}async function v(){switch(qn(),c.loadError="",c.route=Un(),c.route.name){case"home":return Te(),Mo();case"creator":return Te(),Lo();case"browser":return Te(),No();case"settings":return Te(),xo();case"story":return Te(),Ro(c.route.params.storyId);case"arc":return Te(),Ho(c.route.params.storyId,c.route.params.arcId);case"chapter":return Qo(c.route.params.storyId,c.route.params.arcId,c.route.params.chapterId);default:return Te(),Ce("This page does not exist.")}}async function Xe(){try{await v()}catch(t){console.error("Render failed:",t),c.loadError=String(t?.message||t||"The page could not be rendered."),_.innerHTML=`
      <main class="content">
        <section class="panel stack">
          <h2>Page failed to load</h2>
          <p class="muted">${m(c.loadError)}</p>
          <div class="card-actions">
            <a class="ghost-button" href="#/">Main Menu</a>
            <a class="ghost-button" href="#/creator">Creator</a>
          </div>
        </section>
      </main>
    `}}async function Dr(t,e,r={}){const a=document.querySelector(`#${t}`)?.value.trim()??r.coverImageUrl??"",n=document.querySelector(`#${e}`)?.value??r.coverImageMode??"fill";return{coverImageUrl:a?await bt(a):"",coverImageMode:["fit","stretch"].includes(n)?n:"fill"}}async function Xo(t){return{title:document.querySelector("#story-title-input")?.value.trim()??"",tags:(document.querySelector("#story-tags-input")?.value??"").split(",").map(e=>e.trim()).filter(Boolean),visibility:document.querySelector("#story-visibility-input")?.value??"private",...await Dr("story-cover-input","story-cover-mode-input",t)}}function es(t,e,r){const a=[...t],[n]=a.splice(e,1);return a.splice(r,0,n),a}async function ts({chapterId:t,currentStoryId:e,currentArcId:r,currentPhaseId:a}){const n=D();if(!n?.id)return c.saveStatus="Sign in first to move chapters between your stories.",v();const o=ft()?await c.adapter.listAllStories():await c.adapter.listCreatorStories(n.id);if(!o.length)return c.saveStatus="You need at least one story before moving chapters.",v();const i=(await Promise.all(o.map(y=>c.adapter.getStory(y.id)))).filter(Boolean).filter(y=>(y.arcs??[]).length>0);if(!i.length)return c.saveStatus="Create an arc first, then you can move chapters into it.",v();const l=document.createElement("div");l.className="modal-backdrop",l.innerHTML=`
    <div class="modal-card stack transfer-modal">
      <div>
        <h3>Move chapter</h3>
        <p class="muted">Choose one of your stories, then pick the destination arc and phase.</p>
      </div>
      <select id="transfer-story-select"></select>
      <select id="transfer-arc-select"></select>
      <select id="transfer-phase-select"></select>
      <div class="notice" id="transfer-summary"></div>
      <div class="card-actions">
        <button class="primary-button" id="transfer-confirm">Move chapter</button>
        <button class="ghost-button" id="transfer-cancel">Cancel</button>
      </div>
    </div>
  `,document.body.append(l);const d=l.querySelector("#transfer-story-select"),u=l.querySelector("#transfer-arc-select"),p=l.querySelector("#transfer-phase-select"),f=l.querySelector("#transfer-summary"),h=l.querySelector("#transfer-confirm"),w=()=>l.remove();function $(){return i.find(y=>y.id===d.value)??i[0]}function I(){return $()?.arcs.find(y=>y.id===u.value)??$()?.arcs?.[0]??null}function g(){return I()?.phases.find(y=>y.id===p.value)??I()?.phases?.[0]??null}function k(){const y=$(),E=I(),B=g(),z=y?.id===e&&E?.id===r&&B?.id===a;f.innerHTML=z?"This chapter is already in that exact phase.":`Destination: <strong>${m(y?.title??"-")}</strong> / <strong>${m(E?.title??"-")}</strong> / <strong>${m(B?.title??"-")}</strong>`,h.disabled=!y||!E||!B||z}function S(){const y=I();p.innerHTML=(y?.phases??[]).map(E=>`<option value="${E.id}" ${E.id===a&&y.id===r?"selected":""}>${m(E.title)}</option>`).join(""),k()}function T(){const y=$();u.innerHTML=(y?.arcs??[]).map(E=>`<option value="${E.id}" ${E.id===r&&y.id===e?"selected":""}>${m(E.title)}</option>`).join(""),S()}d.innerHTML=i.map(y=>`<option value="${y.id}" ${y.id===e?"selected":""}>${m(y.title)}</option>`).join(""),d.addEventListener("change",T),u.addEventListener("change",S),p.addEventListener("change",k),l.querySelector("#transfer-cancel").addEventListener("click",w),h.addEventListener("click",async()=>{const y=g(),E=I();if(!(!y||!E))return await c.adapter.transferChapter(t,E.id,y.id),w(),c.saveStatus="Chapter moved to a new story location.",v()}),T()}async function Xa(){if(c.currentUser)return await c.authClient.signOut(),me(null),c.saveStatus="Signed out.",c.authError="",c.authErrorCode="",v();if(c.authClient.mode==="firebase")try{const e=await c.authClient.signIn();return me({id:e.uid,name:e.displayName||e.email||"Creator",email:e.email,mode:"firebase",structureView:"list"}),c.authError="",c.authErrorCode="",c.saveStatus="Signed in with Firebase.",v()}catch(e){return console.error("Firebase sign-in failed:",e),c.saveStatus="",c.authError=Br(e),c.authErrorCode=e?.code?String(e.code):"",v()}const t=document.createElement("div");t.className="modal-backdrop",t.innerHTML=`
    <div class="modal-card stack">
      <div>
        <h3>Log in</h3>
        <p class="muted">Local demo mode uses a simple profile so you can keep building right away.</p>
      </div>
      <input id="login-name" placeholder="Display name" value="Demo Creator" />
      <input id="login-email" placeholder="Email" value="demo@storyforge.local" />
      <div class="card-actions">
        <button class="primary-button" id="modal-login-submit">Continue</button>
        <button class="ghost-button" id="modal-login-cancel">Cancel</button>
      </div>
    </div>
  `,document.body.append(t),t.querySelector("#modal-login-cancel").addEventListener("click",()=>t.remove()),t.querySelector("#modal-login-submit").addEventListener("click",()=>{const e=t.querySelector("#login-name").value.trim()||"Creator",r=t.querySelector("#login-email").value.trim()||"local@storyforge.local";me({id:`local-${e.toLowerCase().replaceAll(/\s+/g,"-")}`,name:e,email:r,mode:"local",structureView:"list"}),t.remove(),c.saveStatus="Signed in with a local demo profile.",c.authError="",c.authErrorCode="",v()})}function Br(t){const e=t?.code?String(t.code):"",r=t?.message?String(t.message):"Unknown sign-in error.";return e==="auth/unauthorized-domain"?"This site domain is not authorized in Firebase Auth. Add your local/dev domain and your GitHub Pages domain in Firebase Console > Authentication > Settings > Authorized domains.":e==="auth/popup-closed-by-user"?"The sign-in popup closed before Firebase completed the login. If it closes instantly every time, double-check Authorized domains and the Google sign-in provider setup.":e==="auth/operation-not-allowed"?"Google sign-in is not enabled for this Firebase project. Enable it in Firebase Console > Authentication > Sign-in method.":e==="auth/invalid-api-key"?"Your Firebase API key is invalid. Recheck the values in your `.env` file and restart the dev server.":e==="auth/network-request-failed"?"Firebase could not complete the sign-in request. Check your connection and any browser privacy extensions blocking popups or auth requests.":e==="auth/invalid-credential"||e==="auth/internal-error"?"Google returned an invalid popup credential. This usually means the Firebase Auth Google link for this account needs repair, or the browser Google session is corrupted.":e?`${e}: ${r}`:r}async function as(t){const e=c.route.params.chapterId,r=await c.adapter.getChapter(e);if(!r)return;const a=[...r.assets??[]];for(const s of t){const i=await ms(s);a.push({id:crypto.randomUUID(),name:s.name,type:s.type,size:s.size,dataUrl:i})}const n=document.querySelector("#chapter-body-input"),o=a.slice((r.assets??[]).length).map(s=>`
![${s.name}](${s.dataUrl})`).join("");await c.adapter.updateChapter(e,{assets:a,body:`${n.value}${o}`}),c.dragActive=!1,c.saveStatus="Assets added to the chapter. In production these should upload to object storage instead of local state.",await v()}function Vr(t){return t==="imgur.com"||t==="www.imgur.com"||t==="i.imgur.com"}function jr(t){const e=t.replace(/^www\./i,"").toLowerCase();return e==="pixhost.to"||e==="pixhost.cc"||e==="pixho.st"||e.endsWith(".pixho.st")}function rs(t){return jr(t.hostname)&&/^\/show\/\d+\/\d+_[^/]+$/i.test(t.pathname)}function Ea(t){const e=t.pathname.split("/").filter(Boolean).pop()??"";return/\.(avif|gif|jpe?g|png|webp)$/i.test(e)}function _r(t){const r=t.hostname.replace(/^www\./i,"").toLowerCase().match(/^t(\d+)\.pixhost\.(?:to|cc)$/i);if(!r)return"";const a=t.pathname.match(/^\/thumbs\/(\d+)\/(\d+)_(.+)$/i);if(!a)return"";const[,n,o,s]=a;return`${t.protocol}//img${r[1]}.pixhost.to/images/${n}/${o}_${s}${t.search}`}function Oe(t){try{const e=new URL(String(t??""),window.location.href);return/^https?:$/.test(e.protocol)&&Vr(e.hostname)&&/^\/[^/]+$/.test(e.pathname)&&Ea(e)&&(e.hostname="i.imgur.com",e.protocol="https:"),_r(e)||e.toString()}catch{return String(t??"")}}function ns(t){const e=String(t??"").trim(),r=[/\bsrc=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i,/\[img\]([^\[]+)\[\/img\]/i,/!\[[^\]]*\]\(([^)]+)\)/i];for(const n of r){const o=e.match(n),s=o?.[1]??o?.[2]??o?.[3]??"";if(s)return s.trim()}return(e.match(/https?:\/\/[^\s"'<>[\]()]+/gi)??[]).find(n=>{try{return Ea(new URL(n))}catch{return!1}})??e}function os(t,e){const r=["img.image-img","img#image",".image-img",".image-show img","#show_image img",'meta[property="og:image"]','meta[name="twitter:image"]','img[src*="pixhost"]','img[src*="pixho.st"]'];for(const a of r){const n=t.querySelector(a),o=n?.getAttribute("src")??n?.getAttribute("content");if(!(!o||o.startsWith("data:")))try{const s=new URL(o,e);if(Ea(s)||jr(s.hostname))return s.toString()}catch{}}return""}async function ss(t){let e;try{e=await fetch(t.toString(),{credentials:"include"})}catch{throw new Error("Pixhost page could not be opened by the browser. Paste Pixhost's Forum small image, HTML small image, or direct image link instead.")}if(!e.ok)throw new Error("Pixhost page could not be opened. Paste Pixhost's Forum small image, HTML small image, or direct image link instead.");const r=await e.text(),a=new DOMParser().parseFromString(r,"text/html"),n=os(a,t.toString());if(!n)throw new Error("Pixhost page could not be converted to a direct image. Paste Pixhost's Forum small image, HTML small image, or direct image link instead.");return n}async function bt(t){const e=ns(t);if(!e)throw new Error("Add an image URL first.");let r;try{r=new URL(e)}catch{throw new Error("That image URL is not valid.")}if(!["http:","https:"].includes(r.protocol))throw new Error("Use an http or https image URL.");const a=r.pathname.split("/").filter(Boolean).pop()??"",n=/\.[a-z0-9]{2,5}$/i.test(a);Vr(r.hostname)&&a&&!n&&(r.pathname=`${r.pathname}.png`);const o=_r(r);return o||(rs(r)?ss(r):r.toString())}async function is(t){const e=await c.adapter.getChapter(t);if(!e)throw new Error("Chapter not found.");const r=document.querySelector("#asset-name-input"),a=document.querySelector("#asset-url-input"),n=document.querySelector("#chapter-title-input"),o=document.querySelector("#chapter-body-input"),s=r?.value.trim()||"image",i=await bt(a?.value??""),l={id:crypto.randomUUID(),name:s,type:"image/external",url:i},d=[...e.assets??[],l];await c.adapter.updateChapter(t,{title:n?.value.trim()||e.title||"Untitled Chapter",body:o?.value??e.body??"",assets:d}),r&&(r.value=""),a&&(a.value=""),c.saveStatus="External image link added to the chapter assets.",await v()}function cs(t,e,r,a){return`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${m(a.title||"Untitled Chapter")}</title>
  <style>
    body { margin: 0; padding: 48px; background: #120f0d; color: #eadfc8; font-family: Georgia, serif; line-height: 1.85; }
    main { max-width: 900px; margin: 0 auto; }
    h1, h2, h3 { color: #d3a24d; }
    img { max-width: 100%; border-radius: 12px; }
    .meta { color: #b8a88e; margin-bottom: 28px; }
    .draft { display: inline-block; padding: 4px 9px; border: 1px solid #8f6230; border-radius: 999px; color: #e2bd7a; }
  </style>
</head>
<body>
  <main>
    <div class="meta">${m(t.title)} / ${m(e.title)} / ${m(r.title)} ${oe(a)?"":'<span class="draft">Draft</span>'}</div>
    <h1>${m(a.title||"Untitled Chapter")}</h1>
    ${Zt(a,"")}
  </main>
</body>
</html>`}async function ds(t){const e=await c.adapter.getStory(t);if(!e)throw new Error("Story not found.");const{default:r}=await tr(async()=>{const{default:s}=await import("./jszip.min-D7KnG0-e.js").then(i=>i.j);return{default:s}},[]),a=new r,n=a.folder(lt(e.title,"Story"));e.arcs.forEach((s,i)=>{const l=n.folder(`${String(i+1).padStart(2,"0")} - ${lt(s.title,"Arc")}`);(s.phases??[]).forEach((d,u)=>{const p=l.folder(`${String(u+1).padStart(2,"0")} - ${lt(d.title,"Phase")}`);(d.chapters??[]).forEach((f,h)=>{const w=`${String(h+1).padStart(2,"0")} - ${lt(f.title,"Chapter")}.html`;p.file(w,cs(e,s,d,f))})})});const o=await a.generateAsync({type:"blob"});Io(o,`${lt(e.title,"story-export")}.zip`)}async function ut(t){if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(t);return}const e=document.createElement("textarea");e.value=t,e.setAttribute("readonly",""),e.style.position="fixed",e.style.opacity="0",document.body.append(e),e.select(),document.execCommand("copy"),e.remove()}async function ls(t,e){const r=await c.adapter.getChapter(t);if(!r)throw new Error("Chapter not found.");const a=[...r.assets??[]];if(e<0||e>=a.length)throw new Error("Image could not be found.");a.splice(e,1);const n=document.querySelector("#chapter-title-input"),o=document.querySelector("#chapter-body-input");await c.adapter.updateChapter(t,{title:n?.value.trim()||r.title||"Untitled Chapter",body:o?.value??r.body??"",assets:a}),c.saveStatus="Image removed from chapter assets.",await v()}function us(t,e,r){const a=`<img src="${m(r)}" alt="word-image-${e}" />`,n=String(t??""),o=new RegExp(`<div\\b(?=[^>]*data-word-image-placeholder=["']${e}["'])[^>]*>[\\s\\S]*?<\\/div>`,"i");if(o.test(n))return n.replace(o,a);const s=new RegExp(`<[^>]+>[^<]*\\[IMAGE\\s+${e}\\s+HERE\\][\\s\\S]*?<\\/[^>]+>`,"i");return s.test(n)?n.replace(s,a):n.replace(new RegExp(`\\[IMAGE\\s+${e}\\s+HERE\\]`,"i"),a)}async function ps(t,e){const r=await c.adapter.getChapter(t);if(!r)throw new Error("Chapter not found.");const a=document.querySelector(`[data-word-image-url="${e}"]`),n=await bt(a?.value??""),o=us(r.body??"",e,n);await c.adapter.updateChapter(t,{body:o,renderMode:"html",htmlBackground:Xt().htmlBackground}),c.saveStatus=`IMAGE ${e} replaced.`,await v()}async function er(){const t=D();if(!t?.id)return;const e=await c.adapter.getUserProfile?.(t.id);e&&me({...t,name:e.name||t.name,email:e.email||t.email,penName:e.penName??"",structureView:e.structureView??t.structureView??"list",readerSettings:e.readerSettings??t.readerSettings??et(t)})}function pt(t){return window.confirm(`Are you sure you want to delete this ${t}? This cannot be undone.`)}function ms(t){return new Promise((e,r)=>{const a=new FileReader;a.onload=()=>e(String(a.result)),a.onerror=()=>r(a.error),a.readAsDataURL(t)})}document.addEventListener("click",async t=>{const e=t.target.closest("[data-action]");if(!e)return;const r=e.dataset.action;if(r==="jump-to-chapter-preview"){const a=_.querySelector(".preview-pane");a.focus({preventScroll:!0}),a.scrollIntoView({block:"start"});return}if(r==="open-cinematic-mode"){Rr(e);return}if(r==="sign-in-redirect")return c.saveStatus="Opening full-page Google sign-in...",c.authError="",c.authErrorCode="",await c.authClient.signInWithRedirect?.(),v();if(r==="play-music-cue"){const a=e.dataset.musicTrigger;a&&Wt(a,{source:"button",cueIndex:Number(e.dataset.musicCueIndex??-1)});return}if(r==="stop-music-cue"){const a=String(e.dataset.musicEnd??"").trim().toLowerCase();["soundtrack","ambience"].includes(a)&&Sr(a,Number(e.dataset.musicCueIndex??-1));return}if(r==="toggle-login")return Xa();if(r==="open-settings")return G("/settings");if(r==="apply-story-filters"){const a=document.querySelector("#story-search").value.trim(),n=document.querySelector("#story-tag-filter").value;return G(`/creator${a||n?`?${new URLSearchParams({q:a,tag:n}).toString()}`:""}`)}if(r==="create-story"){const a=D();if(!a)return c.saveStatus="Sign in first to create stories in Firebase mode.",Xa();const n=await c.adapter.createStory({creatorId:a.id,creatorName:Vt(a),title:"Untitled Story",tags:["draft"],visibility:"private"});return G(`/stories/${n.id}`)}if(r==="save-story-settings"){const a=e.dataset.storyId,n=await c.adapter.getStory(a),o=await Xo(n);return await c.adapter.updateStory(a,o),c.saveStatus="Story details saved.",v()}if(r==="add-story-editor"){const a=window.prompt("Editor Gmail address");if(a===null)return;if(!a.trim())return c.saveStatus="Enter an editor email first.",v();const n=Ze(D()?.email),o=Ze(a);return n&&n===o?(c.saveStatus="You are already the author of this story.",v()):(await c.adapter.addStoryEditor(e.dataset.storyId,a),c.saveStatus=`Editor added: ${o}`,v())}if(r==="remove-story-editor"){const a=e.dataset.editorEmail??"";return a?(await c.adapter.removeStoryEditor(e.dataset.storyId,a),c.saveStatus=`Editor removed: ${Ze(a)}`,v()):(c.saveStatus="Editor email could not be found.",v())}if(r==="export-story"){try{c.saveStatus="Preparing story export...";const a=document.querySelector(".notice .muted");a&&(a.textContent=c.saveStatus),await ds(e.dataset.storyId),c.saveStatus="Story export downloaded."}catch(a){c.saveStatus=`Export failed: ${String(a.message||a)}`}return v()}if(r==="open-story-transfer"){const a=ke();return a.set("transfer","1"),G(`/stories/${e.dataset.storyId}?${a.toString()}`)}if(r==="close-story-transfer"){const a=ke();a.delete("transfer");const n=a.toString();return G(`/stories/${e.dataset.storyId}${n?`?${n}`:""}`)}if(r==="submit-story-transfer"){const a=D();if(!a?.email)return c.saveStatus="Sign in with an email address before transferring ownership.",v();const n=document.querySelector("#story-transfer-email-input")?.value.trim()??"",o=document.querySelector("#story-transfer-confirm-input")?.value.trim()??"";if(!n)return c.saveStatus="Enter the recipient Gmail address first.",v();if(n.toLowerCase()===String(a.email).trim().toLowerCase())return c.saveStatus="You cannot transfer a story to your own email.",v();if(o!=="TRANSFER")return c.saveStatus="Type TRANSFER exactly to confirm ownership transfer.",v();await c.adapter.requestStoryTransfer(e.dataset.storyId,n,{id:a.id,name:Vt(a),email:a.email}),c.saveStatus="Ownership transfer request sent. The story stays with you until the recipient accepts.";const s=ke();s.delete("transfer");const i=s.toString();return G(`/stories/${e.dataset.storyId}${i?`?${i}`:""}`)}if(r==="cancel-story-transfer")return await c.adapter.cancelStoryTransfer(e.dataset.storyId),c.saveStatus="Ownership transfer cancelled.",v();if(r==="accept-story-transfer"){const a=D();try{return await c.adapter.acceptStoryTransfer(e.dataset.storyId,{id:a.id,name:a.name,email:a.email,penName:a.penName??""}),c.saveStatus="Story ownership transferred to you.",G("/creator")}catch(n){return c.saveStatus=`Transfer accept failed: ${String(n?.message||n)}`,v()}}if(r==="decline-story-transfer"){const a=D();try{return await c.adapter.declineStoryTransfer(e.dataset.storyId,a.email),c.saveStatus="Ownership transfer declined.",v()}catch(n){return c.saveStatus=`Transfer decline failed: ${String(n?.message||n)}`,v()}}if(r==="create-arc"){const a=e.dataset.storyId,n=await c.adapter.createArc(a,`Arc ${Math.floor(Math.random()*90+10)}`);return G(`/stories/${a}/arcs/${n.id}`)}if(r==="save-arc-title"){const a=await c.adapter.getArc(e.dataset.arcId);return await c.adapter.updateArc(e.dataset.arcId,{title:document.querySelector("#arc-title-input").value.trim()||"Untitled Arc",...await Dr("arc-cover-input","arc-cover-mode-input",a)}),c.saveStatus="Arc details saved.",v()}if(r==="export-characters"){const a=document.querySelector("#character-transfer-status"),n={format:"ulunavir-characters",version:1,characters:c.editorCharacters.map(o=>({dialogId:o.dialogId??o.name,displayName:o.displayName??o.name,mainColor:o.mainColor,secondaryColor:o.secondaryColor,portraitUrl:o.portraitUrl??""}))};try{await ut(JSON.stringify(n,null,2)),a&&(a.textContent=`${n.characters.length} character(s) copied to clipboard.`)}catch(o){a&&(a.textContent=`Export failed: ${String(o.message||o)}`)}return}if(r==="open-character-import"){const a=document.querySelector("#character-import-panel"),n=document.querySelector("#character-import-input");if(!a||!n)return;if(a.hidden=!1,n.focus(),!n.value&&navigator.clipboard?.readText)try{n.value=await navigator.clipboard.readText()}catch{}return}if(r==="cancel-character-import"){const a=document.querySelector("#character-import-panel");a&&(a.hidden=!0);return}if(r==="import-characters"){const a=document.querySelector("#character-transfer-status");try{const n=await c.adapter.getChapter(e.dataset.chapterId),o=document.querySelector("#character-import-input")?.value.trim()??"",s=Tr(o,n.characters??[]);return await c.adapter.updateChapter(n.id,await xe(n,{characters:s.characters})),c.saveStatus=`Characters imported: ${s.added} added, ${s.updated} updated.`,v()}catch(n){a&&(a.textContent=`Import failed: ${String(n.message||n)}`)}return}if(r==="edit-character"){const a=document.querySelector("#character-record-id-input"),n=document.querySelector("#character-display-name-input"),o=document.querySelector("#character-dialog-id-input"),s=document.querySelector("#character-main-color-input"),i=document.querySelector("#character-secondary-color-input"),l=document.querySelector("#save-character-button"),d=document.querySelector("#cancel-character-edit-button");if(!a||!n||!o||!s||!i)return;a.value=e.dataset.characterRecordId??"",n.value=e.dataset.characterDisplayName??"",o.value=e.dataset.characterDialogId??"";const u=document.querySelector("#character-portrait-input");u&&(u.value=e.dataset.characterPortraitUrl??""),s.value=ue(e.dataset.characterMainColor,"#8f5f35"),i.value=ue(e.dataset.characterSecondaryColor,"#d7b56d"),l&&(l.textContent="Save character"),d&&(d.hidden=!1),n.focus(),document.querySelector(".character-panel")?.scrollIntoView({behavior:"smooth",block:"center"});return}if(r==="cancel-character-edit"){const a=document.querySelector("#character-record-id-input"),n=document.querySelector("#character-display-name-input"),o=document.querySelector("#character-dialog-id-input"),s=document.querySelector("#character-main-color-input"),i=document.querySelector("#character-secondary-color-input"),l=document.querySelector("#save-character-button");a&&(a.value=""),n&&(n.value=""),o&&(o.value="");const d=document.querySelector("#character-portrait-input");d&&(d.value=""),s&&(s.value="#8f5f35"),i&&(i.value="#d7b56d"),l&&(l.textContent="Add character"),e.hidden=!0;return}if(r==="add-character"){const a=await c.adapter.getChapter(e.dataset.chapterId),n=document.querySelector("#character-record-id-input")?.value??"",o=document.querySelector("#character-display-name-input")?.value.trim()??"",s=document.querySelector("#character-dialog-id-input")?.value.trim()??"";if(!o||!s)return c.saveStatus="Enter both a display name and a dialogue ID.",v();if(!/^[a-z0-9_-]+$/i.test(s))return c.saveStatus="Dialogue IDs can only contain letters, numbers, hyphens, and underscores.",v();const i=ue(document.querySelector("#character-main-color-input")?.value,"#8f5f35"),l=ue(document.querySelector("#character-secondary-color-input")?.value,"#d7b56d"),d=He(s);if((a.characters??[]).find(I=>I.id!==n&&He(I.dialogId??I.name)===d))return c.saveStatus=`The dialogue ID ${s} is already used by another character.`,v();const p=n?(a.characters??[]).find(I=>I.id===n):null;if(n&&!p)return c.saveStatus="That character is no longer available. Reload and try again.",v();const f=document.querySelector("#character-portrait-input")?.value.trim()??"";let h="";try{h=f?await bt(f):""}catch(I){const g=document.querySelector(".character-syntax");g&&(g.textContent=`Portrait image: ${String(I.message||I)}`);return}const w=p?.dialogId??p?.name??"";if(p&&He(w)!==d){const I=document.querySelector("#chapter-body-input");I instanceof HTMLTextAreaElement&&(I.value=I.value.replace(new RegExp(`(\\[dialog:\\s*)${ao(w)}(?=\\s*(?::|\\]))`,"gi"),`$1${s}`),I.dispatchEvent(new Event("input",{bubbles:!0})))}const $=p?(a.characters??[]).map(I=>I.id===p.id?{...I,dialogId:s,displayName:o,portraitUrl:h,mainColor:i,secondaryColor:l}:I):[...a.characters??[],{id:Ne("character"),dialogId:s,displayName:o,portraitUrl:h,mainColor:i,secondaryColor:l}];return c.editorCharacters=$,await c.adapter.updateChapter(a.id,await xe(a,{characters:$})),c.saveStatus=p?`${o}'s character settings and dialogue references were updated.`:`${o} was added with the dialogue ID ${s}.`,v()}if(r==="insert-dialog-marker"){const a=document.querySelector("#chapter-body-input");if(!(a instanceof HTMLTextAreaElement)||a.disabled)return c.saveStatus="Dialogue markers can only be inserted in Markdown Mode.",v();const n=e.dataset.characterId??"character";wo(a,`[dialog: ${n}] `),c.saveStatus=`Inserted a dialogue block for ${n}.`;const o=document.querySelector(".notice.mono");o&&(o.textContent=c.saveStatus);return}if(r==="copy-dialog-marker"){const a=e.dataset.characterId??"character",n=`[dialog: ${a}] `;try{await ut(n),c.saveStatus=`Copied dialogue marker for ${a}.`}catch{c.saveStatus=`Copy failed. Use this marker manually: ${n}`}const o=document.querySelector(".notice.mono");o&&(o.textContent=c.saveStatus);return}if(r==="delete-character"){if(!pt("character"))return;const a=await c.adapter.getChapter(e.dataset.chapterId),n=(a.characters??[]).filter(o=>o.id!==e.dataset.characterId);return c.editorCharacters=n,await c.adapter.updateChapter(a.id,await xe(a,{characters:n})),c.saveStatus="Character removed. Existing dialogue text was kept and will use neutral colors.",v()}if(r==="add-soundtrack"){const a=await c.adapter.getChapter(e.dataset.chapterId),n=document.querySelector("#soundtrack-label-input")?.value.trim()??"",o=document.querySelector("#soundtrack-url-input")?.value.trim()??"",s=se(document.querySelector("#soundtrack-track-type-input")?.value),i=Sa({id:Ne("soundtrack"),label:n,url:o,trackType:s,volumeMultiplier:100});if(!i)return c.saveStatus="Please enter a valid YouTube link or direct MP3 URL.",v();const l=[...a.soundtracks??[],{id:i.id,label:i.label,url:i.url,trackType:i.trackType,volumeMultiplier:i.volumeMultiplier}];return await c.adapter.updateChapter(a.id,await xe(a,{soundtracks:l})),c.saveStatus="Soundtrack added.",v()}if(r==="copy-soundtrack-marker"){const a=`[music: ${e.dataset.soundtrackId}]`;try{await ut(a),c.saveStatus=`Copied music cue: ${a}`}catch{c.saveStatus=`Copy failed. Use this cue manually: ${a}`}const n=document.querySelector(".notice.mono");n&&(n.textContent=c.saveStatus);return}if(r==="preview-soundtrack"){const a=e.dataset.soundtrackId,n=Object.values(c.soundtrack.queues).flat().find(s=>s.id===a);if(!n)return c.saveStatus="This audio track is not available for preview.",v();const o=N(n.trackType);if(o.activeKey===n.id&&!o.paused){va(n.trackType),L(n.trackType,`Preview stopped: ${n.label}`);return}Wt(n.id,{source:"button"}),L(n.trackType,`Previewing: ${n.label}`);return}if(r==="delete-soundtrack"){const a=await c.adapter.getChapter(e.dataset.chapterId);return await c.adapter.updateChapter(a.id,await xe(a,{soundtracks:(a.soundtracks??[]).filter(n=>n.id!==e.dataset.soundtrackId)})),c.saveStatus="Soundtrack removed.",v()}if(r==="add-video"){const a=await c.adapter.getChapter(e.dataset.chapterId),n=document.querySelector("#video-label-input")?.value.trim()??"",o=document.querySelector("#video-url-input")?.value.trim()??"",s=gr({id:Ne("video"),label:n,url:o});if(!s)return c.saveStatus="Please enter a valid YouTube video link.",v();const i=Xt();return await c.adapter.updateChapter(a.id,{title:document.querySelector("#chapter-title-input")?.value.trim()||a.title||"Untitled Chapter",body:i.body,published:document.querySelector("#chapter-published-input")?.checked??oe(a),dmNotes:document.querySelector("#chapter-dm-notes-input")?.value??a.dmNotes??"",renderMode:i.renderMode,htmlBackground:i.htmlBackground,videos:[...a.videos??[],{id:s.id,label:s.label,url:s.url}]}),c.saveStatus="Video added. Copy its embed marker into the chapter.",v()}if(r==="copy-video-marker"){const a=`[video: ${e.dataset.videoId}]`;try{await ut(a),c.saveStatus=`Copied video embed: ${a}`}catch{c.saveStatus=`Copy failed. Use this marker manually: ${a}`}const n=document.querySelector(".notice.mono");n&&(n.textContent=c.saveStatus);return}if(r==="delete-video"){const a=await c.adapter.getChapter(e.dataset.chapterId);return await c.adapter.updateChapter(a.id,{videos:(a.videos??[]).filter(n=>n.id!==e.dataset.videoId)}),c.saveStatus="Video removed.",v()}if(r==="move-arc-up"||r==="move-arc-down"){const a=await c.adapter.getStory(e.dataset.storyId),n=Number(e.dataset.index),o=r==="move-arc-up"?-1:1;return await c.adapter.reorderArcs(a.id,es(a.arcIds,n,n+o)),v()}if(r==="create-chapter"){const a=await c.adapter.createChapter(e.dataset.arcId,"Untitled Chapter");return G(`/stories/${e.dataset.storyId}/arcs/${e.dataset.arcId}/chapters/${a.id}`)}if(r==="open-chapter-import"){document.querySelector("#arc-chapter-import")?.click();return}if(r==="create-phase"){const a=window.prompt("Phase title","New Phase");return a===null?void 0:(await c.adapter.createPhase(e.dataset.arcId,a),c.saveStatus="Phase created.",v())}if(r==="rename-phase"){const a=window.prompt("Rename phase",e.dataset.phaseTitle||"Phase");if(a===null)return;const n=await c.adapter.getArc(e.dataset.arcId);return await c.adapter.renamePhase(e.dataset.arcId,e.dataset.phaseId,a),a.trim()?c.saveStatus="Phase renamed.":c.saveStatus=(n?.phases?.length??0)<=1?"Only phase restored to Chapters.":"Phase deleted. Its chapters were moved into the next phase.",v()}if(r==="open-transfer-chapter")return ts({chapterId:e.dataset.chapterId,currentStoryId:e.dataset.storyId,currentArcId:e.dataset.arcId,currentPhaseId:e.dataset.phaseId});if(r==="move-chapter-up"||r==="move-chapter-down")return await c.adapter.moveChapter(e.dataset.arcId,e.dataset.chapterId,r==="move-chapter-up"?"up":"down"),v();if(r==="save-chapter"){const a=e.dataset.chapterId,n=await c.adapter.getChapter(a),o=await xe(n);if(await c.adapter.updateChapter(a,o),c.saveStatus="Chapter saved.",o.published)try{const s=await Ln({storyId:c.route.params.storyId,arcId:c.route.params.arcId,chapterId:a});s.skipped?c.saveStatus=`Chapter saved. ${s.reason}`:c.saveStatus=s.type==="published"?"Chapter saved and its first publication was announced on Discord.":"Chapter saved and its update was announced on Discord."}catch(s){c.saveStatus=`Chapter saved, but Discord announcement failed: ${String(s.message||s)}`}return v()}if(r==="set-chapter-cover"||r==="clear-chapter-cover"){const a=e.dataset.chapterId,n=await c.adapter.getChapter(a),o=r==="set-chapter-cover"?e.dataset.coverUrl:"";return await c.adapter.updateChapter(a,await xe(n,{coverImageUrl:o})),c.saveStatus=o?"Chapter cover updated.":"Chapter cover cleared.",v()}if(r==="open-docx-import"){document.querySelector("#docx-import-input")?.click();return}if(r==="switch-markdown-mode")return window.confirm("Switch to Markdown Mode? This will clear the imported Word HTML from this chapter.")?(await c.adapter.updateChapter(c.route.params.chapterId,{body:"",renderMode:"markdown",htmlBackground:""}),c.saveStatus="Switched to Markdown Mode. Imported Word HTML was cleared.",v()):void 0;if(r==="clear-html-background"){const a=document.querySelector("#chapter-html-background-input");a&&(a.value="#120f0d");const n=document.querySelector("#chapter-render-mode-input");n&&(n.value="html"),ya(),c.saveStatus="HTML background reset to the site background. Click Save to keep this.";const o=document.querySelector(".notice.mono");o&&(o.textContent=c.saveStatus);return}if(r==="save-pen-name"){const a=D(),n=document.querySelector("#pen-name-input").value.trim(),o=await c.adapter.updateUserProfile(a.id,{name:a.name,email:a.email,penName:n,structureView:a.structureView??"list",readerSettings:a.readerSettings??et(a)});return me({...a,penName:o.penName??"",name:o.name??a.name,email:o.email??a.email,structureView:o.structureView??a.structureView??"list",readerSettings:o.readerSettings??a.readerSettings??et(a)}),c.saveStatus=n?"Pen name saved.":"Pen name cleared. Account name will be used.",v()}if(r==="save-reader-settings"){const a=D(),n={fontSize:Number(document.querySelector("#reader-font-size-input")?.value)||17,lineHeight:Number(document.querySelector("#reader-line-height-input")?.value)||1.85,width:Number(document.querySelector("#reader-width-input")?.value)||920},o=await c.adapter.updateUserProfile(a.id,{name:a.name,email:a.email,penName:a.penName??"",structureView:a.structureView??"list",readerSettings:n});return me({...a,...o,readerSettings:n}),c.saveStatus="Reader settings saved.",v()}if(r==="add-comment"){const a=D(),o=document.querySelector("#chapter-comment-input")?.value.trim()??"";if(!a||!o)return c.saveStatus="Sign in and write a comment first.",v();const s=await c.adapter.getChapter(e.dataset.chapterId);try{c.authClient?.mode==="firebase"?await ua("add-comment",{chapterId:s.id,commentBody:o}):await(c.adapter.updateChapterEngagement??c.adapter.updateChapter)(s.id,{comments:[...s.comments??[],{id:Ne("comment"),userId:a.id,userName:Vt(a),body:o,createdAt:new Date().toISOString()}]})}catch(i){return c.saveStatus=`Comment failed: ${String(i.message||i)}`,v()}return c.saveStatus="Comment added.",v()}if(r==="toggle-reaction"){const a=D();if(!a)return c.saveStatus="Sign in to react.",v();const n=await c.adapter.getChapter(e.dataset.chapterId),o=e.dataset.emoji;try{if(c.authClient?.mode==="firebase")await ua("toggle-reaction",{chapterId:n.id,emoji:o});else{const s={...n.reactions??{}},i=new Set(s[o]??[]);i.has(a.id)?i.delete(a.id):i.add(a.id),s[o]=[...i],await(c.adapter.updateChapterEngagement??c.adapter.updateChapter)(n.id,{reactions:s})}}catch(s){return c.saveStatus=`Reaction failed: ${String(s.message||s)}`,v()}return c.saveStatus="Reaction updated.",v()}if(r==="delete-comment"){const a=D();if(!a)return c.saveStatus="Sign in to delete a comment.",v();const[n,o]=await Promise.all([c.adapter.getChapter(e.dataset.chapterId),c.adapter.getStory(c.route.params.storyId)]),s=[...n.comments??[]],i=e.dataset.commentId,l=Number(e.dataset.commentIndex),d=i?s.findIndex(p=>p.id===i):l,u=s[d];if(!u)return c.saveStatus="Comment not found.",v();if(u.userId!==a.id&&!rt(o))return c.saveStatus="Only the commenter or a story editor can delete this comment.",v();try{c.authClient?.mode==="firebase"?await ua("delete-comment",{chapterId:n.id,commentId:i,commentIndex:d}):(s.splice(d,1),await(c.adapter.updateChapterEngagement??c.adapter.updateChapter)(n.id,{comments:s}))}catch(p){return c.saveStatus=`Comment deletion failed: ${String(p.message||p)}`,v()}return c.saveStatus="Comment deleted.",v()}if(r==="delete-story")return pt("story")?(await c.adapter.deleteStory(e.dataset.storyId),c.saveStatus="Story deleted.",G("/creator")):void 0;if(r==="delete-arc")return pt("arc")?(await c.adapter.deleteArc(e.dataset.arcId),c.saveStatus="Arc deleted.",G(`/stories/${e.dataset.storyId}`)):void 0;if(r==="delete-chapter")return pt("chapter")?(await c.adapter.deleteChapter(e.dataset.chapterId),c.saveStatus="Chapter deleted.",G(`/stories/${e.dataset.storyId}/arcs/${e.dataset.arcId}`)):void 0;if(r==="add-external-asset")try{return await is(e.dataset.chapterId)}catch(a){return c.saveStatus=String(a.message||a),v()}if(r==="copy-asset-markdown"){try{await ut(e.dataset.markdown??""),c.saveStatus="Image markdown copied to clipboard."}catch(n){c.saveStatus=`Copy failed: ${String(n.message||n)}`}const a=document.querySelector(".notice.mono");a&&(a.textContent=c.saveStatus);return}if(r==="delete-asset"){if(!pt("image"))return;try{return await ls(e.dataset.chapterId,Number(e.dataset.assetIndex))}catch(a){return c.saveStatus=String(a.message||a),v()}}if(r==="replace-word-image")try{return await ps(e.dataset.chapterId,Number(e.dataset.imageIndex))}catch(a){c.saveStatus=String(a.message||a);const n=document.querySelector(".notice.mono");n&&(n.textContent=c.saveStatus);return}if(r==="toggle-audio-channel"){const a=se(e.dataset.audioChannel);if(!W(a))return;N(a).paused?$r(a):va(a);return}if(r==="toggle-audio-volume"){const a=e.dataset.audioVolume;c.soundtrack.volumeOpen=c.soundtrack.volumeOpen===a?"":a,Ue();return}});document.addEventListener("change",async t=>{const e=t.target;if((e instanceof HTMLInputElement||e instanceof HTMLSelectElement)&&e.dataset.action==="update-soundtrack-setting"){const r=await c.adapter.getChapter(e.dataset.chapterId),a=(r.soundtracks??[]).map(n=>n.id!==e.dataset.soundtrackId?n:e.dataset.setting==="trackType"?{...n,trackType:se(e.value)}:{...n,volumeMultiplier:tt(e.value)});return await c.adapter.updateChapter(r.id,await xe(r,{soundtracks:a})),c.saveStatus="Audio track settings saved.",v()}if(e instanceof HTMLInputElement&&e.id==="arc-chapter-import"){await zo(e);return}if(e instanceof HTMLInputElement&&e.id==="docx-import-input"){const r=e.files?.[0];if(e.value="",!r)return;c.saveStatus="Importing Word file...";const a=document.querySelector(".notice.mono");a&&(a.textContent=c.saveStatus);try{await So(r)}catch(n){c.saveStatus=`Word import failed: ${String(n.message||n)}`,a&&(a.textContent=c.saveStatus)}return}});document.addEventListener("input",t=>{if(t.target instanceof HTMLInputElement&&(t.target.id==="reader-font-size-input"||t.target.id==="reader-line-height-input"||t.target.id==="reader-width-input")){const e=document.querySelector("#reader-settings-preview");if(e){const r=Number(document.querySelector("#reader-font-size-input")?.value)||17,a=Number(document.querySelector("#reader-line-height-input")?.value)||1.85,n=Number(document.querySelector("#reader-width-input")?.value)||920;e.style.setProperty("--reader-font-size",`${r}px`),e.style.setProperty("--reader-line-height",String(a)),e.style.setProperty("--reader-width",`${n}px`)}return}if(t.target instanceof HTMLInputElement&&t.target.dataset.action==="set-audio-volume"){Ir(t.target.dataset.audioVolume,t.target.value);return}if(t.target instanceof HTMLInputElement&&t.target.dataset.action==="update-soundtrack-setting"){const e=document.querySelector(`[data-track-volume-output='${t.target.dataset.soundtrackId}']`);e&&(e.textContent=`${tt(t.target.value)}%`);return}if(t.target instanceof HTMLInputElement&&t.target.dataset.action==="set-html-background"){ya();return}if(t.target.id==="chapter-body-input"&&ya(),t.target.id==="chapter-title-input"){const e=t.target.value.trim()||"Untitled chapter",r=document.querySelector(".editor-titlebar h1");r&&(r.textContent=e)}});document.addEventListener("click",t=>{const e=t.target;e instanceof Element&&(e.closest(".quick-tool-stack")||c.soundtrack.volumeOpen&&(c.soundtrack.volumeOpen="",Ue()))});document.addEventListener("wheel",t=>{const e=t.target;if(!(e instanceof Element)||!e.closest("[data-wheel-volume='true']"))return;t.preventDefault();const r=e.closest("[data-wheel-volume='true']");Wn(r.dataset.audioVolume,t.deltaY<0?5:-5)},{passive:!1});document.addEventListener("dragover",t=>{if(c.route.name!=="chapter")return;t.preventDefault(),c.dragActive=!0;const e=document.querySelector("[data-dropzone='assets']");e&&e.classList.add("is-active")});document.addEventListener("dragleave",t=>{if(c.route.name!=="chapter"||t.relatedTarget)return;c.dragActive=!1;const e=document.querySelector("[data-dropzone='assets']");e&&e.classList.remove("is-active")});document.addEventListener("drop",async t=>{if(c.route.name!=="chapter")return;t.preventDefault();const e=document.querySelector("[data-dropzone='assets']");e&&e.classList.remove("is-active");const r=[...t.dataTransfer.files].filter(a=>a.type.startsWith("image/"));r.length&&await as(r)});window.addEventListener("hashchange",()=>{c.saveStatus="",window.scrollTo({top:0,left:0,behavior:"auto"}),Xe()});async function hs(){const t=An();if(c.authClient=t,c.adapter=await hn(t),c.authClient.mode==="firebase"){try{const e=await c.authClient.getRedirectUser?.();e&&(me({id:e.uid,name:e.displayName||e.email||"Creator",email:e.email,mode:"firebase"}),c.authError="",c.authErrorCode="",c.saveStatus="Signed in with Firebase.")}catch(e){console.error("Firebase redirect sign-in failed:",e),c.authError=Br(e),c.authErrorCode=e?.code?String(e.code):""}c.authClient.watchAuth(e=>{e?(me({id:e.uid,name:e.displayName||e.email||"Creator",email:e.email,mode:"firebase"}),er().finally(()=>Xe())):(me(null),Xe())})}else c.currentUser?.id&&await er();window.location.hash?Xe():G("/")}hs().catch(t=>{_.innerHTML=`
    <main class="content">
      <section class="panel">
        <h2>App failed to start</h2>
        <p class="muted">${m(String(t.message||t))}</p>
        <p class="muted">Current mode: ${m(Yt().mode)}</p>
      </section>
    </main>
  `});
