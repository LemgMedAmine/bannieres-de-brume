"use strict";
class Navigation {
  constructor(map) {
    this.map=map;this.cell=50;this.cols=Math.ceil(map.width/this.cell);this.rows=Math.ceil(map.height/this.cell);
    this.walkable=new Uint8Array(this.cols*this.rows);this.searches=0;
    const n=this.walkable.length;this.costs=new Float64Array(n);this.parents=new Int32Array(n);this.closed=new Uint8Array(n);this.heap=[];this.scores=[];
    for(let y=0;y<this.rows;y++) for(let x=0;x<this.cols;x++) this.walkable[y*this.cols+x]=!map.isBlocked((x+.5)*this.cell,(y+.5)*this.cell,20);
  }
  index(point) {return Math.max(0,Math.min(this.rows-1,Math.floor(point.y/this.cell)))*this.cols+Math.max(0,Math.min(this.cols-1,Math.floor(point.x/this.cell)));}
  center(index) {return {x:(index%this.cols+.5)*this.cell,y:(Math.floor(index/this.cols)+.5)*this.cell};}
  nearest(index) {
    if(this.walkable[index]) return index;
    const p=this.center(index);let best=-1,dist=Infinity;
    for(let i=0;i<this.walkable.length;i++) if(this.walkable[i]) {const c=this.center(i),d=(c.x-p.x)**2+(c.y-p.y)**2;if(d<dist){best=i;dist=d;}}
    return best;
  }
  push(node,score){
    const heap=this.heap,scores=this.scores;let i=heap.length;heap.push(node);scores.push(score);
    while(i>0){const parent=(i-1)>>1;if(scores[parent]<=score)break;heap[i]=heap[parent];scores[i]=scores[parent];i=parent;}heap[i]=node;scores[i]=score;
  }
  pop(){
    const heap=this.heap,scores=this.scores,result=heap[0],node=heap.pop(),score=scores.pop();
    if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&scores[child+1]<scores[child])child++;if(scores[child]>=score)break;heap[i]=heap[child];scores[i]=scores[child];i=child;}heap[i]=node;scores[i]=score;}return result;
  }
  findPath(from,to) {
    this.searches++;
    const endPoint=this.map.nearestFree(to.x,to.y,20);
    if(this.map.lineClear(from,endPoint,20)) return [endPoint];
    const start=this.nearest(this.index(from)),goal=this.nearest(this.index(endPoint));
    if(start<0||goal<0)return [];
    const g=this.costs,parent=this.parents,closed=this.closed;
    g.fill(Infinity);parent.fill(-1);closed.fill(0);this.heap.length=0;this.scores.length=0;
    const gx=goal%this.cols,gy=Math.floor(goal/this.cols);
    const heuristic=i=>{const dx=Math.abs(i%this.cols-gx),dy=Math.abs(Math.floor(i/this.cols)-gy);return Math.max(dx,dy)+.41421356237*Math.min(dx,dy);};
    g[start]=0;this.push(start,heuristic(start));
    while(this.heap.length){
      const current=this.pop();if(current===goal)break;if(closed[current])continue;closed[current]=1;
      const cx=current%this.cols,cy=Math.floor(current/this.cols);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=this.cols||ny>=this.rows)continue;
        const next=ny*this.cols+nx;if(!this.walkable[next]||closed[next])continue;
        if(dx&&dy&&(!this.walkable[cy*this.cols+nx]||!this.walkable[ny*this.cols+cx]))continue;
        const cost=g[current]+(dx&&dy?Math.SQRT2:1);
        if(cost<g[next]){parent[next]=current;g[next]=cost;this.push(next,cost+heuristic(next));}
      }
    }
    if(start!==goal&&parent[goal]===-1)return [];
    const reverse=[];let current=goal;while(current!==start&&current>=0){reverse.push(this.center(current));current=parent[current];}
    reverse.reverse();reverse.push(endPoint);
    const path=[];let anchor=from;
    for(let i=0;i<reverse.length;i++){
      let next=i;while(next+1<reverse.length&&this.map.lineClear(anchor,reverse[next+1],20))next++;
      path.push(reverse[next]);anchor=reverse[next];i=next;
    }
    return path;
  }
}
