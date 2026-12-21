import {places,icon} from "./art"
import {
  State,
  C,
  from,
  node,
  cap,
  zone,

  range,
  fleet,
  area,
} from "./engine";
export function city(canvas: HTMLCanvasElement, select: (p: number) => void) {
  const g = canvas.getContext("2d")!
  const base=new Image()
  base.src=new URL("./ville.png",import.meta.url).href
  const signs=places.map(place=>{
    const image=new Image()
    image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(icon(place).replace('currentColor','#ffffff'))
    return image
  })
  const columns=[213,461,695],rows=[162,354,507]
  const labels=[[117,110],[455,113],[816,125],[105,290],[460,275],[835,275],[119,490],[395,472],[818,482]]
  function coordinate(x:number,centers:number[],max:number){
    const positions=[0,...centers,max], knots=[-.5,4,12,20,23.5]
    const i=x<4?0:x<12?1:x<20?2:3
    return positions[i]+(positions[i+1]-positions[i])*(x-knots[i])/(knots[i+1]-knots[i])
  }
  function xy(p:number){return [coordinate(p%24,columns,960),coordinate(Math.floor(p/24),rows,648)]}
  function point(i:number){return xy(node(i))}
  function index(pixel:number,centers:number[],max:number){
    return range(24).find(i=>pixel<coordinate(i+.5,centers,max))??23
  }
  let hits:{x:number,y:number,w:number,i:number}[]=[]
  let zoom = 1,
    dx = 0,
    dy = 0,
    start = 0,
    last: State | undefined,
    previous: State | undefined,
    drag: number[] | undefined,
    moved = false;
  function local(e: MouseEvent) {
    let rect = canvas.getBoundingClientRect();
    return [
      ((e.clientX - rect.left) * 960) / rect.width,
      ((e.clientY - rect.top) * 648) / rect.height,
    ];
  }
  function scale(z: number, x = 480, y = 324) {
    let n = Math.min(3, Math.max(1, z));
    dx = x - ((x - dx) * n) / zoom;
    dy = y - ((y - dy) * n) / zoom;
    zoom = n;
    clamp();
  }
  function clamp() {
    dx = Math.min(0, Math.max(dx, 960 * (1 - zoom)));
    dy = Math.min(0, Math.max(dy, 648 * (1 - zoom)));
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    scale(zoom * (e.deltaY < 0 ? 1.12 : 0.89), ...local(e));
  };
  canvas.onpointerdown = (e) => {
    drag = local(e);
    moved = false;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      let [x, y] = local(e);
      if (Math.hypot(x - drag[0], y - drag[1]) > 3) {
        moved = true;
        dx += x - drag[0];
        dy += y - drag[1];
        drag = [x, y];
        clamp();
      }
    }
  };
  canvas.onpointerup = (e) => {
    drag = undefined;
    if (moved) return;
    let [a, d] = local(e),
      x = (a - dx) / zoom,
      y = (d - dy) / zoom;
    let hit=hits.find(h=>Math.abs(h.x-x)<h.w/2&&Math.abs(h.y-y)<18)
    select(hit?node(hit.i):index(y,rows,648)*24+index(x,columns,960))
  };
  return {
    scale,
    draw(s: State, p: number, layer: string, path: number[], grid: boolean) {
      if (s !== last) {
        start = performance.now();
        previous = last?.t == s.t - 1 ? last : undefined;
        last = s;
      }
      let time = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 10000
        : performance.now() - start;
      g.setTransform(2 * zoom, 0, 0, 2 * zoom, 2 * dx, 2 * dy);
      if(!base.naturalWidth)return
      g.drawImage(base,0,0,960,648)
      hits=[]
      if(document.body.classList.contains('welcome'))return
      const shade=g.createLinearGradient(0,0,0,648)
      shade.addColorStop(0,'#04132488');shade.addColorStop(.2,'#08253b12');shade.addColorStop(.8,'#08253b12');shade.addColorStop(1,'#04132499')
      g.fillStyle=shade;g.fillRect(0,0,960,648)
      
      for (let i of range(9))
        for (let q of area[i]) {
          let [x, y] = xy(q),
            v =
              layer == "Risque"
                ? s.risk[i]
                : layer == "Électricité"
                  ? 1 - s.e[i]
                  : layer == "Potable"
                    ? 1 - s.q[i]
                    : 0;
          const col=q%24,row=Math.floor(q/24),left=coordinate(col-.5,columns,960),top=coordinate(row-.5,rows,648),width=coordinate(col+.5,columns,960)-left,height=coordinate(row+.5,rows,648)-top
          if(layer=="Déchets")v=Math.min(1,s.trash[i]/2000)
          if(layer=="Terrain")v=s.sat[i]
          if(layer=="Drainage")v=s.obs[i]
          if (v || s.w[q] || s.debris[q]) {
            g.fillStyle = s.debris[q]
              ? "#563728bd"
              : v
                ? "rgba(212,46,21," + v * 0.8 + ")"
                : "rgba(0,109,193," +
                  Math.min(
                    0.79,
                    ((previous?.w[q] ?? s.w[q]) +
                      (s.w[q] - (previous?.w[q] ?? s.w[q])) *
                        Math.min(1, time / 800)) /
                      265,
                  ) +
                  ")";
            g.fillRect(left,top,width+.4,height+.4);
          }
          if (grid || p==q&&p!=node(zone(p))) {
            g.strokeStyle = p == q ? "#fff" : "#243f4b44";
            g.lineWidth = p == q ? 3 : 1;
            g.strokeRect(left,top,width,height);
          }
          if (s.fire[q]) {
            g.fillStyle = "#ed4724";
            g.beginPath();
            g.ellipse(x, y, 9, 6 + s.fire[q] * 15, 0, 0, 7);
            g.fill();
            g.fillStyle = "#ffce45";
            g.fillRect(x - 4, y - 6, 8, 12);
            g.fillStyle = "#36364377";
            g.beginPath();
            g.arc(x + ((time / 70) % 24), y - 15 - ((time / 70) % 24), 9, 0, 7);
            g.fill();
          }
        }
      for (let e of C.roads) {
        let [x, y] = point(from(e)),
          [a, d] = point(e % 10);
        if (!cap(s, e) || layer == "Trafic") {
          g.strokeStyle = !cap(s, e)
            ? "#b52d25"
            : s.queue[e] >= 30
              ? "#ef9a19"
              : "#007369";
          g.lineWidth = 6;
          g.setLineDash([9, 5]);
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(a, d);
          g.stroke();
          g.setLineDash([]);
        }
        if(layer=="Trafic"){
        g.fillStyle=cap(s,e)?"#07f6af":"#ff5049"
        g.beginPath();g.arc(x,y,5,0,7);g.fill()}
      }
      g.beginPath();
      for (let i of path) {
        let [x, y] = point(i);
        g.lineTo(x, y);
      }
      g.strokeStyle = "#073143";
      g.lineWidth = 8;
      g.stroke();
      g.strokeStyle = "#29ffcb";
      g.lineWidth = 4;
      g.setLineDash([10, 5]);
      g.stroke();
      g.setLineDash([]);
      for (let i of range(9)) {
        let [x,y]=labels[i],selected=zone(p)==i
        const danger=s.risk[i]>.1, accent=danger?'#ff7056':selected?'#ffb64d':'#70f1df'
        g.font="700 15px Manrope, system-ui";g.textAlign="left"
        const title=C.names[i]+(danger?'  !':''),w=g.measureText(title).width+52
        hits.push({x,y,w,i})
        g.save();g.translate(x,y)
        if(selected){
          g.strokeStyle=accent;g.lineWidth=2
          g.beginPath();g.ellipse(0,20,49+3*Math.sin(time/430),15,0,0,Math.PI*2);g.stroke()
          g.fillStyle='#ffb44133';g.fill()
        }
        g.shadowColor="#02131bcc";g.shadowBlur=14;g.shadowOffsetY=5
        g.fillStyle=selected?"#ffbe59":"#081929f2"
        g.beginPath();g.roundRect(-w/2,-17,w,34,10);g.fill()
        g.shadowColor='transparent';g.strokeStyle=selected?'#fff1be':danger?accent:'#ffffff66';g.lineWidth=1;g.stroke()
        g.beginPath();g.moveTo(-6,16);g.lineTo(0,23);g.lineTo(6,16);g.fill()
        if(signs[i].naturalWidth){g.filter=selected?'brightness(.12)':'none';g.drawImage(signs[i],-w/2+10,-10,19,19);g.filter='none'}
        g.fillStyle=selected?'#111c29':danger?accent:'white';g.fillText(title,-w/2+36,5)
        g.restore();g.textAlign='center'
        let badge = s.pump[i]
          ? "Pompe · " + s.pump[i]
          : s.cool[i]
            ? "Frais · " + s.cool[i]
            : s.gen[i]
              ? "Groupe · " + s.gen[i]
              : s.refuge[i]
                ? s.refuge[i] + " / 240"
                : i == 5 && s.beds < 36
                  ? s.beds + " lits"
                  : s.stable[i]
                    ? "Stabilisé"
                    : "";
        if (badge) {
          g.font = "bold 12px system-ui";
          let width = g.measureText(badge).width + 18;
          g.fillStyle = i == 5 && s.beds < 36 ? "#9d2c27" : "#075f5a";
          g.beginPath();
          g.roundRect(x - width / 2, y + 45, width, 20, 5);
          g.fill();
          g.fillStyle = "white";
          g.fillText(badge, x, y + 59);
        }
        if (s.rain[i]) {
          g.strokeStyle = "#f6fbff91";
          g.lineWidth = 1.4;
          g.beginPath();
          for (let n = 0; n < Math.round(s.rain[i] * 2); n++) {
            let u = x - 145 + ((n * 71) % 267),
              v = y - 100 + ((n * 41 + time / 12) % 188);
            g.moveTo(u, v);
            g.lineTo(u - 3, v + 8);
          }
          g.stroke();
        }
      }
      function location(state: State, id: number) {
        let [x, y] = point(state.pos[id]),
          job = state.jobs.find((j) => j.v == id);
        if (job?.travel) {
          let [u, v] = point(job.next),
            f = 1 - job.travel / job.duration;
          x += (u - x) * f;
          y += (v - y) * f;
        }
        return [x, y];
      }
      for (let id of range(fleet.length)) {
        let job = s.jobs.find((j) => j.v == id),
          [x, y] = location(s, id);
        if (previous) {
          let [a, b] = location(previous, id),
            f = Math.min(1, time / 900);
          x = a + (x - a) * f;
          y = b + (y - b) * f;
        }
        if (!job && (!previous || time > 900 || previous.pos[id] == s.pos[id]))
          continue;
        x += (id % 3) * 10;
        y += Math.floor(id / 3) * 4;
        g.fillStyle = "#132e3d";
        g.fillRect(x - 12, y - 7, 25, 15);
        g.fillStyle = job?.blocked ? "#f04529" : "#fff2d5";
        g.fillRect(x - 10, y - 6, 21, 11);
        g.fillStyle = "#154756";
        g.fillRect(x + 5, y - 5, 4, 9);
        g.font = "bold 10px system-ui";
        g.fillText(fleet[id][0], x - 4, y + 3);
      }
    },
  };
}
