// Team-phase scheduler. The original Engine remains responsible for damage, jobs,
// equipment, pathfinding, items, status effects, reactions and victory conditions.
import { Engine, KO_TURNS, stat, canUse } from './rules.js';
export class TeamEngine extends Engine {
  constructor(map, opts={}) {
    super(map, opts); this.teamTurns=true; this.phaseTeam='A'; this.phaseRound=1; this.phaseSeen=new Set();
  }
  ordered(team=this.phaseTeam, seen=this.phaseSeen) {
    return this.units.filter(u=>u.team===team && !u.removed && !seen.has(u.id))
      .sort((a,b)=>Number(a.ko)-Number(b.ko) || (stat(b,'spd')+b.ct*.12)-(stat(a,'spd')+a.ct*.12) || a.id.localeCompare(b.id,undefined,{numeric:true}));
  }
  advance() {
    if(this.over || this.checkVictory().over) return null;
    const charge=this.units.find(u=>u.charging&&!u.ko&&!u.removed);
    if(charge) { charge.charging.left=0; return {kind:'charge',unit:charge}; }
    for(let guard=0;guard<Math.max(20,this.units.length*4);guard++) {
      const u=this.ordered()[0];
      if(!u) {
        this.phaseTeam=this.phaseTeam==='A'?'B':'A'; if(this.phaseTeam==='A') this.phaseRound++;
        this.phaseSeen.clear();
        if(this.phaseRound>200) { this.stallTurns=this.stallLimit;this.checkVictory();return null; }
        continue;
      }
      if(u.ko) {
        this.phaseSeen.add(u.id);u.ct=0;u.koTurns++;
        if(u.koTurns>=KO_TURNS){u.removed=true;u.statuses={};return {kind:'crystal',unit:u};}
        return {kind:'countdown',unit:u,left:KO_TURNS-u.koTurns};
      }
      if(u.statuses.stop) {
        this.phaseSeen.add(u.id);u.statuses.stop-=Math.ceil(100/Math.max(1,stat(u,'spd')));if(u.statuses.stop<=0)delete u.statuses.stop;continue;
      }
      return {kind:'turn',unit:u}; // consumed by beginTurn, not advance: rewind can replay this exact choice
    }
    return null;
  }
  beginTurn(u) {
    this.phaseSeen.add(u.id);this.tick++;const ev=super.beginTurn(u);this.round=this.phaseRound;return ev;
  }
  canMove(u){return !u.ko&&!u.removed&&super.canMove(u);}
  canAct(u){return !u.ko&&!u.removed&&super.canAct(u);}
  act(u,id,target){if(!this.canAct(u)||!canUse(u,id).ok)return [];return super.act(u,id,target);}
  forecast(n=8) {
    const out=[];let team=this.phaseTeam,seen=new Set(this.phaseSeen),round=this.phaseRound;
    if(this.activeUnit&&!this.activeUnit.ko)out.push({unit:this.activeUnit,tick:0});
    for(let i=0;i<Math.max(n*3,8)&&out.length<n;i++) {
      const list=this.ordered(team,seen).filter(u=>!u.ko);
      for(const unit of list){if(out.length>=n)break;out.push({unit,tick:round-this.phaseRound});}
      team=team==='A'?'B':'A';if(team==='A')round++;seen=new Set();
      if(!this.alive().length)break;
    }
    return out;
  }
  snapshot(){return {...super.snapshot(),teamPhase:{team:this.phaseTeam,round:this.phaseRound,seen:[...this.phaseSeen]}};}
  restore(s){const r=super.restore(s);this.phaseTeam=s.teamPhase?.team||'A';this.phaseRound=s.teamPhase?.round||Math.max(1,s.round);this.phaseSeen=new Set(s.teamPhase?.seen||[]);return r;}
}
