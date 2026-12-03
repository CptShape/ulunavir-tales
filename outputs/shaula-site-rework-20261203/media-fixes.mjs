import fs from 'node:fs';
const path='src/main.js';
let s=fs.readFileSync(path,'utf8');
const from=s.indexOf('function loadExternalScript('), to=s.indexOf('function getAudioChannel(',from);
if(from<0||to<0)throw Error('Missing loader');
s=s.slice(0,from)+`const externalScriptLoads = new Map();
function loadExternalScript(src, readyCheck) {
  if (readyCheck()) return Promise.resolve();
  if (externalScriptLoads.has(src)) return externalScriptLoads.get(src);

  const pending = new Promise((resolve, reject) => {
    const existing = [...document.scripts].find((node) => node.src === src);
    const script = existing || document.createElement("script");
    let interval, deadline;
    const done = (error) => {
      clearInterval(interval);
      clearTimeout(deadline);
      script.removeEventListener("error", failed);
      if (error) {
        if (!existing) script.remove();
        reject(error);
      } else resolve();
    };
    const failed = () => done(new Error("The audio service could not load."));
    interval = setInterval(() => { if (readyCheck()) done(); }, 50);
    deadline = setTimeout(failed, 12000);
    script.addEventListener("error", failed, { once: true });
    if (!existing) {
      script.src = src;
      script.async = true;
      document.head.append(script);
    }
  }).finally(() => externalScriptLoads.delete(src));
  externalScriptLoads.set(src, pending);
  return pending;
}

`+s.slice(to);
s=s.replaceAll('() => Boolean(window.YT?.Player)', '() => typeof window.YT?.Player === "function"');
const old='    return getPixhostFullImageFromThumbnailUrl(parsed) || parsed.toString();';
if(!s.includes(old))throw Error('Missing display helper');
s=s.replace(old,`    if (/^https?:$/.test(parsed.protocol) && isImgurHost(parsed.hostname) && /^\\/[^/]+$/.test(parsed.pathname) && hasImageExtension(parsed)) {
      parsed.hostname = "i.imgur.com";
      parsed.protocol = "https:";
    }
    return getPixhostFullImageFromThumbnailUrl(parsed) || parsed.toString();`);
// Restore the intended regex escapes after constructing the inserted literal.
s=s.replace('/^https?:$/.test(parsed.protocol) && isImgurHost(parsed.hostname) && /^/[^/]+$/.test(parsed.pathname)', '/^https?:$/.test(parsed.protocol) && isImgurHost(parsed.hostname) && /^\\/[^/]+$/.test(parsed.pathname)');
fs.writeFileSync(path,s);

