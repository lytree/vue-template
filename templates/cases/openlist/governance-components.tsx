import type { Component, VNodeChild } from 'vue'
import { CircleAlert } from '@lucide/vue'

export type GovernanceScenario = '正常'|'加载中'|'空列表'|'请求失败'

export function GovernanceIconAction(p:{icon:Component; label:string; run:()=>void; disabled?:boolean}){
 const I=p.icon as any
 return <button type="button" class="ol-case-icon" title={p.label} aria-label={p.label} onClick={p.run} disabled={p.disabled}><I size={16}/></button>
}
export function GovernanceField(p:{label:string; model:string; change:(v:string)=>void;placeholder?:string}){
 return <label class="ol-case-field"><span>{p.label}</span><input aria-label={p.label} value={p.model} placeholder={p.placeholder||''} onInput={e=>p.change((e.target as HTMLInputElement).value)}/></label>
}
export function GovernanceSelect(p:{label:string; model:string; options:string[];change:(v:string)=>void}){
 return <label class="ol-governance-select"><span>{p.label}</span><select aria-label={p.label} value={p.model} onChange={e=>p.change((e.target as HTMLSelectElement).value)}>{p.options.map(o=><option key={o} value={o}>{o}</option>)}</select></label>
}
export function GovernanceDataTable(p:{headers:string[];rows:VNodeChild}){
 return <div class="ol-case-tablewrap ol-governance-table"><table><thead><tr>{p.headers.map((x,i)=><th key={i} scope="col">{x}</th>)}</tr></thead><tbody>{p.rows}</tbody></table></div>
}
export function GovernanceChips(p:{values:string[]}){
 return <div class="ol-governance-chips">{p.values.length?p.values.map(x=><span class="ol-case-tag" key={x}>{x}</span>):<small>—</small>}</div>
}
export function GovernanceResult(p:{scenario:GovernanceScenario;count:number;query:string;reset:()=>void;content:()=>VNodeChild}){
 if(p.scenario==='正常'&&p.count>0)return p.content()
 return <div class="ol-case-status" role="status">{p.scenario==='加载中'?<progress aria-label="加载中"/>:<CircleAlert size={24}/>}<strong>{p.scenario==='加载中'?'正在加载合成记录':p.scenario==='请求失败'?'无法加载合成记录':p.query?'暂无匹配结果':'暂无记录'}</strong><small>仅演示状态，不访问接口</small>{p.scenario!=='加载中'&&<button type="button" onClick={p.reset}>{p.scenario==='请求失败'?'重试':'清除筛选'}</button>}</div>
}
