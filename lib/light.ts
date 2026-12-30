// The light lever: 1 = day, 0 = night. In between, the backgrounds blend and the text stays readable.
export type Light = { get: () => number; set: (level: number, save?: boolean) => void };
export const light = () => (window as unknown as { __light: Light }).__light;

/**
 * Runs before the page is drawn, so there is no flash. The lever uses the same function.
 * It writes the colour tokens from globals.css: peach in the afternoon, plum in the evening. S = surfaces, F = fills, T = [day, night, contrast it needs].
 */
export const LIGHT_SCRIPT = `(function(){
var R=document.documentElement,K="atelier90-light",FLIP=.436,now=1;
var S={lime:["#f2eee6","#141311"],stone:["#e4dccf","#24221f"],surface:["#ffffff","#1c1b19"]};
var F={line:["#d6cdbf","#37332e"],brick:["#b4562f","#c4653b"],"brick-dark":["#8e4224","#a24f2b"],olive:["#6e7656","#8c9672"]};
var T={graphite:["#1f1e1c","#eee8dd",7],muted:["#6e675d","#a49b8e",4.5],"brick-ink":["#b4562f","#c4653b",3.6]};
var A={lime:"cream",stone:"sand",graphite:"ink",brick:"clay","brick-dark":"clay-dark",olive:"sage"};
function lin(v){return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}
function gam(v){return v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055}
function rgb(h){return[1,3,5].map(function(i){return lin(parseInt(h.substr(i,2),16)/255)})}
function lab(c){var l=Math.cbrt(.4122214708*c[0]+.5363325363*c[1]+.0514459929*c[2]),m=Math.cbrt(.2119034982*c[0]+.6806995451*c[1]+.1073969566*c[2]),s=Math.cbrt(.0883024619*c[0]+.2817188376*c[1]+.6299787005*c[2]);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
function unlab(c){var l=Math.pow(c[0]+.3963377774*c[1]+.2158037573*c[2],3),m=Math.pow(c[0]-.1055613458*c[1]-.0638541728*c[2],3),s=Math.pow(c[0]-.0894841775*c[1]-1.291485548*c[2],3);return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(function(v){return Math.min(1,Math.max(0,v))})}
function mix(a,b,t,warm){var x=lab(a),y=lab(b),c=x.map(function(v,i){return v+(y[i]-v)*t});if(warm){c[1]+=.03*warm;c[2]+=warm*(.056-.09*t)}return unlab(c)}
function lum(c){return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function ratio(a,b){var x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function css(c){return"#"+c.map(function(v){return("0"+Math.round(gam(v)*255).toString(16)).slice(-2)}).join("")}
function put(k,v){R.style.setProperty("--color-"+k,v);if(A[k])R.style.setProperty("--color-"+A[k],v)}
function set(level,save){
  now=Math.min(1,Math.max(0,level));
  var day=now>=FLIP,n=1-now,near=Math.min(1,Math.abs(now-FLIP)/.24),warm=Math.pow(Math.sin(Math.PI*now),1.4),paper=mix(rgb(S.lime[0]),rgb(S.lime[1]),n,warm),ground=[],k;
  for(k in S){var c=mix(paper,mix(rgb(S[k][0]),rgb(S[k][1]),n,warm),near);ground.push(c);put(k,css(c))}
  for(k in F)put(k,css(mix(rgb(F[k][0]),rgb(F[k][1]),n)));
  var end=day?[0,0,0]:[1,1,1];
  for(k in T){var base=rgb(T[k][day?0:1]),need=T[k][2]+.05,i=0,x=base;
    while(i<20&&ground.some(function(g){return ratio(x,g)<need})){i++;x=mix(base,end,i/20)}
    put(k,css(x))}
  R.style.setProperty("--level",now);
  R.classList.toggle("dark",!day);
  if(save)try{localStorage.setItem(K,String(Math.round(now*100)/100))}catch(e){}
  dispatchEvent(new CustomEvent("light",{detail:now}));
}
window.__light={get:function(){return now},set:set};
var q=/[?&]light=([\\d.]+)/.exec(location.search),s=null;try{s=q?q[1]:localStorage.getItem(K)}catch(e){}
set(s!==null&&s!==""&&isFinite(s)?+s:matchMedia("(prefers-color-scheme:dark)").matches?0:1);
})()`;
