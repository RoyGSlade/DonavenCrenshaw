// How I use AI (/stardust/ai/): the tram you can turn, and the tower with three lights on.
{
const $=i=>document.getElementById('sa-'+i),N=24,spin=$('spin'),pic=$('tram'),src=i=>pic.src.replace(/tram\d\d/,'tram'+String(i).padStart(2,'0'));
let at=3,from=null,base=3,got=false;
const load=()=>{if(got)return;got=true;for(let i=0;i<N;i++){const im=new Image();im.src=src(i)}};
const show=i=>{at=(i%N+N)%N;pic.src=src(at);spin.setAttribute('aria-valuenow',at*15);spin.setAttribute('aria-valuetext',at*15+' degrees')};
addEventListener('load',()=>setTimeout(load,600));
spin.onpointerdown=e=>{load();from=e.clientX;base=at;spin.setPointerCapture(e.pointerId)};
spin.onpointermove=e=>{if(from===null)return;const n=base+Math.round((e.clientX-from)/(spin.clientWidth/N)*1.3);if(((n%N)+N)%N!==at)show(n)};
spin.onpointerup=spin.onpointercancel=()=>{from=null};
spin.onkeydown=e=>{const d={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(d){e.preventDefault();load();show(at+d)}};
// The tower: 35 windows, three lit at a time
let w='<path d="M40 440V58h220v382z" fill="#1a2a5e"/><path d="M62 58V34h176v24zM147 34V4h6v30z" fill="#1a2a5e"/>';
for(let r=0;r<7;r++)for(let c=0;c<5;c++)w+=`<rect class="sa-w" x="${58+c*38}" y="${78+r*49}" width="28" height="35"/>`;
const t=$('tower');t.innerHTML=w;const W=[...t.querySelectorAll('.sa-w')];
const light=a=>W.forEach((e,i)=>e.classList.toggle('sa-on',a.includes(i)));
light([7,18,26]);
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){let see=false;new IntersectionObserver(x=>see=x[0].isIntersecting).observe(t);
setInterval(()=>{if(see&&!document.hidden){const s=new Set;while(s.size<3)s.add(Math.random()*35|0);light([...s])}},2200)}
}
