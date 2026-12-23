const LS_KEY="robran_web_demo_v1",THEME_KEY="robran_theme",IS_HTTP=location.protocol==="http:"||location.protocol==="https:";function s(date,user,m,price,note=""){return{date,user,p1:"",s1:null,p2:"",s2:null,millions:m,price,note}}function t(date,user,p1,s1,p2,s2,m,price,note=""){return{date,user,p1,s1,p2,s2,millions:m,price,note}}const SEED={users:["محمد","علی","رضا"],prices:[1e3,1100,1200,1300,1500],target:5,threshold:.8,orders:[s("1405/09/20","محمد",2.5,1200,"سفارش فوری"),s("1405/09/20","محمد",1.5,1100),s("1405/09/20","علی",3,1100),s("1405/09/20","علی",2.5,1e3),s("1405/09/20","رضا",3,1300),s("1405/09/21","محمد",4,1100),s("1405/09/21","محمد",2,1200),s("1405/09/21","علی",5,1e3),s("1405/09/21","رضا",2.5,1200),s("1405/09/22","محمد",3.5,1200),s("1405/09/22","رضا",3,1100),s("1405/09/22","رضا",2.5,1300),s("1405/09/23","محمد",4,1200),s("1405/09/23","محمد",3,1300),s("1405/09/23","علی",6,1100),s("1405/09/23","رضا",4,1200),t("1405/09/23","محمد","علی",null,"رضا",null,6,1100,"سفارش تیمی ۳ نفره"),s("1405/09/24","محمد",5,1100),s("1405/09/24","علی",2,1e3),s("1405/09/24","رضا",3.5,1200,"پرداخت در دو مرحله"),s("1405/09/24","رضا",3,1200),t("1405/09/25","محمد","علی",null,"",null,6,1200,"سفارش تیمی"),s("1405/09/26","محمد",4.5,1300),s("1405/09/26","محمد",3.5,1200),s("1405/09/26","علی",5.5,1100),s("1405/09/26","رضا",5,1300),s("1405/09/27","محمد",2,1e3),s("1405/09/27","علی",4,1e3),s("1405/09/27","رضا",1.5,1100),s("1405/09/28","محمد",6.5,1200),s("1405/09/28","علی",4,1100,"تخفیف ۵٪"),s("1405/09/28","علی",3,1100),s("1405/09/28","رضا",5.5,1200),t("1405/09/28","علی","رضا",2.5,"",null,6,1200,"سفارش تیمی (تقسیم نابرابر)"),s("1405/09/29","محمد",5,1100),s("1405/09/29","علی",3.5,1e3),s("1405/09/30","محمد",4.5,1200),s("1405/09/30","علی",5,1100),s("1405/09/30","رضا",5,1200),s("1405/10/01","محمد",6,1200),s("1405/10/01","علی",4,1e3),s("1405/10/01","رضا",6,1300,"سفارش ویژه"),s("1405/10/02","محمد",6,1200,"سفارش امروز"),s("1405/10/02","علی",5,1100),s("1405/10/02","رضا",2.5,1200),t("1405/10/02","رضا","علی",null,"",null,5,1100,"سفارش تیمی")]};function seedState(){const st=JSON.parse(JSON.stringify(SEED));return st.orders=st.orders.map((o,i)=>Object.assign({id:"o"+(i+1)},o)),st}let mode="local",lastRev=null,state={users:[],prices:[],target:5,threshold:.8,orders:[]};const ui={page:"dashboard",month:null,ordersMonth:"ALL",ordersSearch:"",dailyMonth:"ALL",editingId:null,saving:!1};let DATA=null;function normalizeOrder(o,i){const num=v=>v==null||v===""||isNaN(Number(v))?null:Number(v),src=o&&typeof o=="object"?o:{};return{id:String(src.id||"o"+i+"_"+Date.now().toString(36)),date:String(src.date||""),user:String(src.user||""),p1:String(src.p1||""),s1:num(src.s1),p2:String(src.p2||""),s2:num(src.s2),millions:Number(src.millions)||0,price:Number(src.price)||0,note:String(src.note||"")}}function normalizeState(st){const src=st&&typeof st=="object"?st:{};return{users:Array.isArray(src.users)?src.users.map(String).filter(Boolean):[],prices:Array.isArray(src.prices)?src.prices.map(Number).filter(n=>n>0):[],target:Number(src.target)>0?Number(src.target):5,threshold:Number(src.threshold)>0?Number(src.threshold):.8,orders:Array.isArray(src.orders)?src.orders.map(normalizeOrder):[]}}function loadLocal(){try{const raw=localStorage.getItem(LS_KEY);if(raw){const st=JSON.parse(raw);if(st&&Array.isArray(st.orders)&&Array.isArray(st.users))return normalizeState(st)}}catch{}return normalizeState(seedState())}function saveLocal(){try{localStorage.setItem(LS_KEY,JSON.stringify(state))}catch{}}async function api(method,path,body){let res;try{res=await fetch(path,{method,headers:body?{"Content-Type":"application/json"}:void 0,body:body?JSON.stringify(body):void 0,cache:"no-store"})}catch{throw new Error("ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.")}let data=null;try{data=await res.json()}catch{}if(!data){const err=new Error("پاسخ سرور معتبر نیست ("+res.status+")");throw err.status=res.status,err.notJson=!0,err}if(!res.ok||data.ok===!1){const err=new Error(data&&data.error||"خطای سرور ("+res.status+")");throw err.status=res.status,err}return data}const Store={async load(){if(IS_HTTP)try{const d=await api("GET","/api/state");return mode="server",lastRev=d.rev||null,normalizeState(d.state)}catch(e){if(e.status===404||e.status===405||e.status===501||e.notJson)return mode="local",loadLocal();throw e}return mode="local",loadLocal()},async createOrder(rec){if(mode==="server"){const d=await api("POST","/api/orders",rec);return lastRev=d.rev||lastRev,normalizeOrder(d.order)}const o=normalizeOrder(Object.assign({id:"o"+Date.now().toString(36)+Math.floor(Math.random()*1e3)},rec));return state.orders.push(o),saveLocal(),o},async updateOrder(rec){if(mode==="server"){const d=await api("PUT","/api/orders",rec);return lastRev=d.rev||lastRev,normalizeOrder(d.order)}const i=state.orders.findIndex(x=>x.id===rec.id);return i>-1&&(state.orders[i]=normalizeOrder(Object.assign({},state.orders[i],rec))),saveLocal(),state.orders[i]},async deleteOrder(id){if(mode==="server"){lastRev=(await api("DELETE","/api/orders?id="+encodeURIComponent(id))).rev||lastRev;return}state.orders=state.orders.filter(x=>x.id!==id),saveLocal()},async saveSettings(next){const payload={users:next.users,prices:next.prices,target:next.target,threshold:next.threshold};if(mode==="server"){const d=await api("PUT","/api/settings",payload);lastRev=d.rev||lastRev;const s2=d.settings||{};return{users:s2.users||[],prices:(s2.prices||[]).map(Number),target:Number(s2.target)||5,threshold:Number(s2.threshold)||.8}}return saveLocal(),payload},async admin(action,payload){if(mode==="server"){const d=await api("POST","/api/admin",Object.assign({action},payload||{}));return lastRev=d.rev||lastRev,normalizeState(d.state)}return action==="reset"?state=normalizeState(seedState()):action==="clear"?state.orders=[]:action==="import"&&(state=normalizeState(payload&&payload.state)),saveLocal(),state},async pull(){if(mode!=="server")return null;const d=await api("GET","/api/state");return(d.rev||null)===lastRev?null:(lastRev=d.rev||null,normalizeState(d.state))}};function initTheme(){let t2="light";try{t2=localStorage.getItem(THEME_KEY)||"light"}catch{}document.documentElement.dataset.theme=t2==="dark"?"dark":"light"}function toggleTheme(){const next=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=next;try{localStorage.setItem(THEME_KEY,next)}catch{}toast(next==="dark"?"حالت تاریک فعال شد.":"حالت روشن فعال شد.")}const FA_D="۰۱۲۳۴۵۶۷۸۹",faD=x=>String(x).replace(/[0-9]/g,d=>FA_D[+d]),normDigits=s2=>String(s2??"").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))),nf=(n,d=1)=>{if(n==null||isNaN(n))return"—";const v=Math.round(Number(n)*Math.pow(10,d))/Math.pow(10,d);return faD(new Intl.NumberFormat("en-US",{maximumFractionDigits:d}).format(v))},pct=(x,d=0)=>x==null||isNaN(x)?"—":faD(new Intl.NumberFormat("en-US",{maximumFractionDigits:d,minimumFractionDigits:d}).format(x*100))+"٪",esc=s2=>String(s2??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]),sum=(arr,fn)=>arr.reduce((a,b)=>a+(fn?fn(b):b),0),MONTH_NAMES=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"],monthName=mk=>mk?MONTH_NAMES[+mk.slice(5,7)-1]+" "+faD(mk.slice(0,4)):"—",monthLength=mk=>{const m=+mk.slice(5,7);return m<=6?31:m<=11?30:29},dateToLabel=d=>faD(d);function todayJalali(){try{const parts=new Intl.DateTimeFormat("en-u-ca-persian-nu-latn",{year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date),get=t2=>(parts.find(p=>p.type===t2)||{}).value||"",y=get("year").replace(/\D/g,""),m=get("month").replace(/\D/g,""),d=get("day").replace(/\D/g,"");if(y&&m&&d)return`${y}/${m.padStart(2,"0")}/${d.padStart(2,"0")}`}catch{}return"1405/10/02"}const STATUS={high:{label:"بالای تارگت",color:"var(--good)"},near:{label:"نزدیک تارگت",color:"var(--warn)"},low:{label:"کم‌کاری",color:"var(--bad)"},none:{label:"—",color:"var(--muted-2)"}},USER_COLORS=["#E85002","var(--chart-dark)","#D9C3AB","#A7A7A7","#C10801","#FF8A3D","#8C6A4F","#646464"],AVATAR_COLORS=["linear-gradient(140deg,#FF9A52,#E85002)","#2b2b2a","#B79C7F","#C10801","#8f8f8f","#F16001"],userColor=name=>AVATAR_COLORS[Math.max(0,state.users.indexOf(name))%AVATAR_COLORS.length];function split(o){const H=Number(o.millions)||0,has1=!!(o.p1&&String(o.p1).trim()),has2=!!(o.p2&&String(o.p2).trim()),g1=has1&&o.s1!==null&&o.s1!==void 0&&o.s1!==""&&!isNaN(Number(o.s1)),g2=has2&&o.s2!==null&&o.s2!==void 0&&o.s2!==""&&!isNaN(Number(o.s2)),known=(g1?Number(o.s1):0)+(g2?Number(o.s2):0),blanks=(has1&&!g1?1:0)+(has2&&!g2?1:0),each=(H-known)/(1+blanks),sh1=has1?g1?Number(o.s1):each:0,sh2=has2?g2?Number(o.s2):each:0,host=H-sh1-sh2,shares={},add=(n,v)=>{n&&v>1e-9&&(shares[n]=(shares[n]||0)+v)};return add(o.user,host),has1&&add(o.p1,sh1),has2&&add(o.p2,sh2),{host,sh1,sh2,shares,team:has1||has2}}function buildData(){const days=new Map,monthKeys=new Set;for(const o of state.orders){if(!o.date||!/^\d{4}\/\d{2}\/\d{2}$/.test(o.date))continue;const mk=o.date.slice(0,7);monthKeys.add(mk);const sp=split(o),m=Number(o.millions)||0,pr=Number(o.price)||0;let d=days.get(o.date);d||(d={date:o.date,month:mk,orders:0,total:0,income:0,users:{},teamOrders:0},days.set(o.date,d)),d.orders++,d.total+=m,d.income+=m*pr,sp.team&&d.teamOrders++;for(const k of Object.keys(sp.shares))d.users[k]=(d.users[k]||0)+sp.shares[k]}const dayArr=[...days.values()].sort((a,b)=>a.date.localeCompare(b.date)).map(d=>{const activeUsers=Object.keys(d.users).filter(k=>d.users[k]>1e-9).length,target=activeUsers*state.target,ach=target>0?d.total/target:null;let status="none";return d.total>0&&(status=d.total>=target?"high":d.total>=target*state.threshold?"near":"low"),Object.assign({},d,{activeUsers,target,ach,status})});return{dayArr,dayMap:new Map(dayArr.map(d=>[d.date,d])),months:[...monthKeys].sort()}}function monthData(mk){const list=mk?state.orders.filter(o=>o.date.slice(0,7)===mk):[],dayArr=mk?DATA.dayArr.filter(d=>d.month===mk):[],total=sum(list,o=>Number(o.millions)||0),income=sum(list,o=>(Number(o.millions)||0)*(Number(o.price)||0));let teamOrders=0,teamMillions=0,teamIncome=0;for(const o of list)split(o).team&&(teamOrders++,teamMillions+=Number(o.millions)||0,teamIncome+=(Number(o.millions)||0)*(Number(o.price)||0));const activeDays=dayArr.filter(d=>d.total>0).length,targetMonth=sum(dayArr,d=>d.target),ach=targetMonth>0?total/targetMonth:null,usersStats=state.users.map(name=>{let tot=0,hostOrders=0,collabOrders=0,active=0,best=0,bestDate="",below=0,above=0;for(const o of list){const sp=split(o);sp.shares[name]&&(tot+=sp.shares[name]),o.user===name&&hostOrders++,(o.p1&&o.p1===name||o.p2&&o.p2===name)&&collabOrders++}for(const d of dayArr){const v=d.users[name]||0;v>1e-9&&(active++,v>best&&(best=v,bestDate=d.date),v>=state.target?above++:below++)}return{name,total:tot,hostOrders,collabOrders,activeDays:active,avg:active>0?tot/active:null,best,bestDate,below,above,ach:active>0?tot/(active*state.target):null}}),pmap=new Map;for(const o of list){const pr=Number(o.price)||0,m=Number(o.millions)||0,e=pmap.get(pr)||{price:pr,orders:0,millions:0,income:0};e.orders++,e.millions+=m,e.income+=m*pr,pmap.set(pr,e)}const priceStats=[...pmap.values()].sort((a,b)=>b.millions-a.millions).map(e=>Object.assign({},e,{avg:e.millions/e.orders,share:income>0?e.income/income:0})),dim=mk?monthLength(mk):0,rows=[];for(let d=1;d<=dim;d++){const date=mk+"/"+String(d).padStart(2,"0"),dd=DATA.dayMap.get(date)||null,target=(dd?dd.activeUsers:0)*state.target,totalD=dd?dd.total:0,incomeD=dd?dd.income:0;let status="none";totalD>0&&(status=totalD>=target?"high":totalD>=target*state.threshold?"near":"low"),rows.push({day:d,date,users:dd?dd.users:{},total:totalD,income:incomeD,orders:dd?dd.orders:0,target,ach:target>0?totalD/target:null,status})}return{list,dayArr,total,income,ordersCount:list.length,teamOrders,teamMillions,teamIncome,soloOrders:list.length-teamOrders,soloMillions:total-teamMillions,soloIncome:income-teamIncome,activeDays,targetMonth,avgDaily:activeDays>0?total/activeDays:null,ach,usersStats,priceStats,rows,dim}}const ICONS={dash:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',orders:'<path d="M6 2h12a1 1 0 0 1 1 1v18l-3-2-3 2-3-2-3 2V3a1 1 0 0 1 1-1z"/><path d="M9 8h6M9 12h6"/>',calendar:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',settings:'<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',plus:'<path d="M12 5v14M5 12h14"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13 7l4 4"/>',download:'<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>',upload:'<path d="M12 17V5M7 9l5-5 5 5M4 21h16"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.8 2.5 3 5.2"/>',coins:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',flame:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 .5-6 1-8.5z"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',tag:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1.5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',check:'<path d="M4 12l5 5L20 6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',refresh:'<path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7"/>',receipt:'<path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 7 7 0 1 0 20 14.5z"/>'};function ic(name,size=18){return`<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||""}</svg>`}function niceMax(v){if(!v||v<=0)return 4;const raw=v/4,exp=Math.floor(Math.log10(raw)),base=Math.pow(10,exp),f=raw/base,n=[1,1.25,1.5,2,2.5,3,4,5,6,7,8,10].find(c=>f<=c+1e-9)||10;return Math.round(n*base*4*100)/100}function axNum(v){const r=Math.round(v*100)/100;return nf(r,Number.isInteger(r)?0:Number.isInteger(r*10)?1:2)}function emptyState(text="داده‌ای برای نمایش وجود ندارد"){return`<div class="empty"><div class="big">◌</div>${esc(text)}</div>`}function dailyTrendSVG(M,W=400){const pw=W-42-8,ph=196,dim=M.dim||31,maxV=niceMax(Math.max(...M.rows.map(r=>Math.max(r.total,0)),1)),step=pw/dim;let out=`<svg viewBox="0 0 ${W} 240" class="chart-svg" preserveAspectRatio="xMidYMid meet"><defs>
    <pattern id="pOrange" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#F16001"/><rect width="2.4" height="6" fill="#FF9A52" opacity=".85"/></pattern>
  </defs>`;for(let i=0;i<=4;i++){const y=16+ph*i/4,val=maxV*(1-i/4);out+=`<line x1="42" y1="${y}" x2="${W-8}" y2="${y}" style="stroke:var(--grid)" stroke-width="1"/>`,out+=`<text x="34" y="${y+4}" text-anchor="end" class="ax">${axNum(val)}</text>`}const bw=Math.min(step*.6,22);return M.rows.forEach((r,i)=>{const cx=42+step*(i+.5),x=cx-bw/2,tip=`روز ${faD(r.day)} — ${nf(r.total,1)} میلیون`+(r.target>0?` | تارگت ${nf(r.target,1)} | ${STATUS[r.status].label}`:" | بدون فعالیت");if(r.total>0){const hAll=ph*r.total/maxV,darkVal=Math.min(r.total,r.target),hDark=ph*darkVal/maxV,hOver=Math.max(hAll-hDark,0),yAll=16+ph-hAll;out+=`<g class="bar"><title>${tip}</title>`,hDark>0&&(out+=`<rect x="${x}" y="${16+ph-hDark}" width="${bw}" height="${Math.max(hDark,1.5)}" rx="5" style="fill:var(--chart-dark)"/>`),hOver>.5&&(out+=`<rect x="${x}" y="${yAll}" width="${bw}" height="${hOver+1}" rx="5" fill="url(#pOrange)" stroke="#F16001" stroke-width="0.6"/>`),out+="</g>"}else out+=`<rect x="${x}" y="${16+ph-2}" width="${bw}" height="2" rx="1" style="fill:var(--card-3)"><title>${tip}</title></rect>`;(i+1)%2===1&&(out+=`<text x="${cx}" y="232" text-anchor="middle" class="ax">${faD(r.day)}</text>`)}),out+"</svg>"}function areaIncomeSVG(M,W=700){const pw=W-56-14,ph=194,dim=M.dim||31,maxV=niceMax(Math.max(...M.rows.map(r=>r.income),1)),step=pw/dim;let out=`<svg viewBox="0 0 ${W} 240" class="chart-svg"><defs>
    <linearGradient id="gAreaO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F16001" stop-opacity=".38"/><stop offset="1" stop-color="#F16001" stop-opacity=".02"/></linearGradient>
  </defs>`;for(let i=0;i<=4;i++){const y=18+ph*i/4,val=maxV*(1-i/4);out+=`<line x1="56" y1="${y}" x2="${W-14}" y2="${y}" style="stroke:var(--grid)"/>`,out+=`<text x="48" y="${y+4}" text-anchor="end" class="ax">${axNum(val)}</text>`}const pts=M.rows.map((r,i)=>[56+step*(i+.5),18+ph-(r.income>0?ph*r.income/maxV:0),r]),line=pts.map(p=>`${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),base=18+ph;return out+=`<polygon points="${56+step*.5},${base} ${line} ${56+step*(dim-.5)},${base}" fill="url(#gAreaO)"/>`,out+=`<polyline points="${line}" fill="none" stroke="#E85002" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`,pts.forEach((p,i)=>{p[2].income>0&&(out+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.6" style="fill:var(--card)" stroke="#E85002" stroke-width="2.2"><title>روز ${faD(p[2].day)} — ${nf(p[2].income,0)} تومان</title></circle>`),(i+1)%2===1&&(out+=`<text x="${p[0]}" y="232" text-anchor="middle" class="ax">${faD(p[2].day)}</text>`)}),out+"</svg>"}function vBarSVG(items,W=500){if(!items.length)return emptyState();const H=236,pl=44,pr=12,pt=24,pb=30,pw=W-pl-pr,ph=H-pt-pb,maxV=niceMax(Math.max(...items.map(i=>i.value||0),1)),step=pw/items.length,bw=Math.min(step*.36,46);let out=`<svg viewBox="0 0 ${W} ${H}" class="chart-svg"><defs>
    <linearGradient id="gBarO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A52"/><stop offset="1" stop-color="#E85002"/></linearGradient>
  </defs>`;for(let i=0;i<=4;i++){const y=pt+ph*i/4,val=maxV*(1-i/4);out+=`<line x1="${pl}" y1="${y}" x2="${W-pr}" y2="${y}" style="stroke:var(--grid)"/>`,out+=`<text x="${pl-8}" y="${y+4}" text-anchor="end" class="ax">${axNum(val)}</text>`}return items.forEach((it,i)=>{const cx=pl+step*(i+.5),h=it.value>0?ph*it.value/maxV:0,y=pt+ph-h;out+=`<rect x="${cx-bw/2}" y="${y}" width="${bw}" height="${Math.max(h,0)}" rx="7" fill="url(#gBarO)"><title>${esc(it.label)}: ${nf(it.value,1)}</title></rect>`,it.value>0&&(out+=`<text x="${cx}" y="${y-7}" text-anchor="middle" class="val">${nf(it.value,1)}</text>`),out+=`<text x="${cx}" y="${H-8}" text-anchor="middle" class="ax">${esc(it.label)}</text>`}),out+"</svg>"}function donutSVG(items,centerValue,centerLabel){const C=2*Math.PI*77,total=sum(items,i=>i.value),pos=items.filter(i=>i.value>0);let segs="";if(total<=0)segs='<circle cx="95" cy="95" r="77" fill="none" style="stroke:var(--card-3)" stroke-width="24"/>';else if(pos.length===1){const it=pos[0];segs=`<circle cx="95" cy="95" r="77" fill="none" style="stroke:${it.color}" stroke-width="24"><title>${esc(it.label)}: ${pct(1,0)}</title></circle>`}else{let off=0;for(const it of items){if(it.value<=0)continue;const frac=it.value/total,len=frac*C,dash=Math.max(len-2.2,.8);segs+=`<circle cx="95" cy="95" r="77" fill="none" style="stroke:${it.color}" stroke-width="24" stroke-dasharray="${dash.toFixed(2)} ${(C-dash).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 95 95)"><title>${esc(it.label)}: ${nf(it.value,1)} (${pct(frac,0)})</title></circle>`,off+=len}}return`<svg viewBox="0 0 190 190" class="donut-svg">${segs}<text x="95" y="97" text-anchor="middle" class="donut-val">${centerValue}</text><text x="95" y="114" text-anchor="middle" class="donut-lab">${centerLabel}</text></svg>`}function userBarsHTML(stats){if(!stats.filter(u=>u.total>0).length)return emptyState();const max=Math.max(...stats.map(u=>u.total),1e-4);return'<div class="hbars">'+stats.map((u,i)=>{const c=USER_COLORS[i%USER_COLORS.length],bg=i===0?"linear-gradient(90deg,#FF9A52,#E85002 70%,#C10801)":c;return`<div class="hrow"><div class="hname">${esc(u.name)}</div><div class="htrack"><div class="hfill" style="width:${(u.total/max*100).toFixed(1)}%;background:${bg}"></div></div><div class="hval">${nf(u.total,1)}</div></div>`}).join("")+'</div><div class="chart-note">مجموع سهم هر نفر از میلیون تحویلی (اصلی + همکاری)</div>'}function achievementHTML(stats){return stats.filter(u=>u.ach!=null).length?'<div class="achlist">'+stats.map(u=>{const a=u.ach,col=a==null?"var(--muted-2)":a>=1?"var(--good)":a>=state.threshold?"var(--warn)":"var(--bad)",w=a==null?0:Math.min(a,1.5)/1.5*100;return`<div class="achrow"><div class="hname">${esc(u.name)}</div><div class="achtrack"><div class="achfill" style="width:${w.toFixed(1)}%;background:${col}"></div><div class="achmark" title="تارگت ۱۰۰٪"></div></div><div class="hval" style="color:${col}">${a==null?"—":pct(a,0)}</div></div>`}).join("")+'</div><div class="chart-note">خط عمودی = تارگت ۱۰۰٪ • مقیاس تا ۱۵۰٪</div>':emptyState()}function renderRecentOrders(){const list=state.orders.slice().sort((a,b)=>(b.date||"").localeCompare(a.date||"")||String(b.id).localeCompare(String(a.id))).slice(0,6);return list.length?`<div style="overflow:auto"><table class="recent-table"><thead><tr>
      <th>سفارش</th><th>تاریخ</th><th>میلیون</th><th>مبلغ کل (تومان)</th><th>نوع</th><th></th>
    </tr></thead><tbody>`+list.map(o=>{const sp=split(o),total=(Number(o.millions)||0)*(Number(o.price)||0),partners=[o.p1&&`${o.p1} ${nf(sp.sh1,1)}`,o.p2&&`${o.p2} ${nf(sp.sh2,1)}`].filter(Boolean).join(" • ");return`<tr>
      <td><div class="ord-user"><span class="ord-av" style="background:${userColor(o.user)}">${esc(String(o.user||"?").slice(0,1))}</span><div><b>${esc(o.user)}</b><small>${sp.team?"تیمی • "+esc(partners):"سفارش تکی"}</small></div></div></td>
      <td class="muted">${faD(o.date)}</td>
      <td class="strong">${nf(o.millions,1)}</td>
      <td>${nf(total,0)}</td>
      <td>${sp.team?'<span class="sdot accent"></span><span style="color:var(--accent);font-weight:800">تیمی</span>':'<span class="sdot gray"></span><span class="muted">تکی</span>'}</td>
      <td class="c"><button class="icon-btn" onclick="editOrder('${o.id}')" title="ویرایش">${ic("edit",14)}</button></td>
    </tr>`}).join("")+"</tbody></table></div>":emptyState("هنوز سفارشی ثبت نشده است.")}function renderDashboard(){const mk=ui.month,M=monthData(mk),el=document.getElementById("page-dashboard");if(!mk||!M.ordersCount){_dashCharts=null,el.innerHTML=`<div class="card">${emptyState("برای این ماه سفارشی ثبت نشده است. از بخش «سفارش‌ها» اولین سفارش را ثبت کنید.")}</div>`;return}const st=M.ach==null?"none":M.ach>=1?"high":M.ach>=state.threshold?"near":"low",stLabel=st==="high"?"بالای تارگت":st==="near"?"نزدیک تارگت":st==="low"?"کم‌کاری":"—",avgPrice=M.total>0?M.income/M.total:null,bestDay=M.rows.reduce((a,b)=>b.total>(a?a.total:0)?b:a,null),goalPct=M.ach==null?0:Math.min(M.ach,1.5)/1.5*100,teamShare=M.total>0?M.teamMillions/M.total:0,priceItems=M.priceStats.map((p,i)=>({label:nf(p.price,0)+" تومان",value:p.millions,color:USER_COLORS[i%USER_COLORS.length]})),teamItems=[{label:"تیمی",value:M.teamMillions,color:"var(--accent)"},{label:"تکی",value:M.soloMillions,color:"var(--chart-dark)"}],avgItems=M.usersStats.filter(u=>u.avg!=null).map(u=>({label:u.name,value:u.avg}));el.innerHTML=`
  <div class="bento">
    <!-- ستون خلاصه -->
    <div class="colstack sp4">
      <div class="card summary-card">
        <div class="summary-top">
          <span class="kicker">کل میلیون تحویلی</span>
          <span class="tag-pill">${ic("calendar",13)} ${monthName(mk)}</span>
        </div>
        <div class="big-num">${nf(M.total,1)}<small>میلیون</small></div>
        <div class="delta-row">
          <span class="pill ${st}">${M.ach==null?"—":pct(M.ach,0)} ${stLabel}</span>
          <span>${faD(M.ordersCount)} سفارش در این ماه</span>
        </div>
        <div class="btn-row">
          <button class="btn dark" onclick="quickAdd()">${ic("plus",15)} ثبت سفارش</button>
          <button class="btn ghost" onclick="setPage('monthly')">گزارش ماهانه</button>
        </div>
        <div class="mini-grid">
          <div class="mini"><div class="m-top">${ic("receipt",12)} تعداد سفارش</div><div class="m-val">${faD(M.ordersCount)}</div><div class="m-sub">${M.teamOrders?faD(M.teamOrders)+" تیمی":"همه تکی"}</div></div>
          <div class="mini"><div class="m-top">${ic("calendar",12)} روزهای فعال</div><div class="m-val">${faD(M.activeDays)}</div><div class="m-sub">از ${faD(M.dim)} روز</div></div>
          <div class="mini"><div class="m-top">${ic("tag",12)} میانگین قیمت</div><div class="m-val">${nf(avgPrice,0)}</div><div class="m-sub">تومان هر میلیون</div></div>
        </div>
      </div>
      <div class="card goal-card">
        <div class="goal-head">
          <b>تحقق تارگت ماه</b>
          <span class="pill ${st}">${M.ach==null?"—":pct(M.ach,0)}</span>
        </div>
        <div class="progress"><i style="width:${goalPct.toFixed(1)}%"></i></div>
        <div class="goal-labels">
          <span>${nf(M.total,1)} میلیون از ${nf(M.targetMonth,1)} میلیون</span>
          <span>تارگت روزانه هر نفر: ${nf(state.target,1)} میلیون</span>
        </div>
      </div>
    </div>

    <!-- ۲×۲ کارت‌های آماری -->
    <div class="stat-grid sp4">
      <div class="stat-card highlight">
        <div class="s-top"><span class="s-label">درآمد کل ماه</span><span class="stat-ic">${ic("coins",16)}</span></div>
        <div class="s-val">${nf(M.income,0)}<small>تومان</small></div>
        <div class="s-sub"><span class="pill">${faD(M.ordersCount)} سفارش</span><span>میانگین هر سفارش ${nf(M.ordersCount?M.income/M.ordersCount:null,0)} تومان</span></div>
      </div>
      <div class="stat-card">
        <div class="s-top"><span class="s-label">میانگین روزانه</span><span class="stat-ic">${ic("chart",16)}</span></div>
        <div class="s-val">${nf(M.avgDaily,1)}<small>میلیون</small></div>
        <div class="s-sub"><span class="pill high">${faD(M.activeDays)} روز فعال</span></div>
      </div>
      <div class="stat-card">
        <div class="s-top"><span class="s-label">سفارش‌های تیمی</span><span class="stat-ic">${ic("users",16)}</span></div>
        <div class="s-val">${faD(M.teamOrders)}<small>سفارش</small></div>
        <div class="s-sub"><span class="pill violet">${nf(M.teamMillions,1)} میلیون • ${pct(teamShare,0)} فروش</span></div>
      </div>
      <div class="stat-card">
        <div class="s-top"><span class="s-label">بهترین روز ماه</span><span class="stat-ic">${ic("flame",16)}</span></div>
        <div class="s-val">${bestDay&&bestDay.total>0?nf(bestDay.total,1):"—"}<small>میلیون</small></div>
        <div class="s-sub">${bestDay&&bestDay.total>0?`<span class="pill blue">${faD(bestDay.date)}</span>`:'<span class="muted">بدون فعالیت</span>'}</div>
      </div>
    </div>

    <!-- نمودار روند روزانه -->
    <div class="chart-card sp4">
      <div class="card-head">
        <div><div class="card-title">${ic("chart")} روند فروش روزانه</div><div class="card-sub">میلیون تحویلی هر روز نسبت به تارگت تیم</div></div>
      </div>
      <div class="legend" style="margin-bottom:4px">
        <span><i style="background:var(--chart-dark)"></i>تا تارگت</span>
        <span><i style="background:#F16001"></i>مازاد بر تارگت</span>
      </div>
      <div class="chart-host" data-chart="trend"></div>
    </div>

    <!-- ردیف ۲ -->
    <div class="chart-card sp7">
      <div class="card-head">
        <div><div class="card-title">${ic("coins")} روند درآمد روزانه</div><div class="card-sub">مجموع مبلغ کل سفارش‌های هر روز (تومان)</div></div>
      </div>
      <div class="chart-host" data-chart="area"></div>
    </div>
    <div class="chart-card sp5">
      <div class="card-head">
        <div><div class="card-title">${ic("target")} درصد تحقق تارگت کاربران</div><div class="card-sub">نسبت میلیون تحویلی به تارگت روزهای فعال هر نفر</div></div>
      </div>
      ${achievementHTML(M.usersStats)}
    </div>

    <!-- ردیف ۳ -->
    <div class="chart-card sp4">
      <div class="card-head"><div><div class="card-title">${ic("users")} میلیون تحویلی هر کاربر</div><div class="card-sub">سهم کاربر اصلی + همکاری در سفارش‌های تیمی</div></div></div>
      ${userBarsHTML(M.usersStats)}
    </div>
    <div class="chart-card sp4">
      <div class="card-head"><div><div class="card-title">${ic("tag")} سهم قیمت‌ها از میلیون تحویلی</div><div class="card-sub">کدام قیمت هر میلیون بیشتر فروش داشته؟</div></div></div>
      <div class="donut-wrap">
        ${donutSVG(priceItems,nf(M.total,1),"میلیون")}
        <div class="dlegend">${M.priceStats.map((p,i)=>`<div class="li"><i style="background:${USER_COLORS[i%USER_COLORS.length]}"></i><span>${nf(p.price,0)} تومان</span><b>${pct(M.total>0?p.millions/M.total:0,0)}</b></div>`).join("")}</div>
      </div>
    </div>
    <div class="chart-card sp4">
      <div class="card-head"><div><div class="card-title">${ic("users")} سهم سفارش‌های تیمی</div><div class="card-sub">از کل میلیون تحویلی ماه</div></div></div>
      <div class="donut-wrap">
        ${donutSVG(teamItems,pct(teamShare,0),"سهم تیمی")}
        <div class="dlegend">
          <div class="li"><i style="background:var(--accent)"></i><span>تیمی</span><b>${nf(M.teamMillions,1)}</b></div>
          <div class="li"><i style="background:var(--chart-dark)"></i><span>تکی</span><b>${nf(M.soloMillions,1)}</b></div>
          <div class="li" style="color:var(--muted);font-size:10.5px"><span>${faD(M.teamOrders)} سفارش تیمی از ${faD(M.ordersCount)} سفارش</span></div>
        </div>
      </div>
    </div>

    <!-- ردیف ۴ -->
    <div class="chart-card sp5">
      <div class="card-head"><div><div class="card-title">${ic("chart")} میانگین میلیون روزانه هر کاربر</div><div class="card-sub">میانگین سهم روزهایی که فرد فعالیت داشته</div></div></div>
      <div class="chart-host" data-chart="avg"></div>
    </div>
    <div class="chart-card sp7">
      <div class="card-head">
        <div><div class="card-title">${ic("orders")} آخرین سفارش‌ها</div><div class="card-sub">۶ سفارش آخر ثبت‌شده</div></div>
        <button class="link-btn" onclick="setPage('orders')">مشاهده همه ←</button>
      </div>
      ${renderRecentOrders()}
    </div>
  </div>`,mountDashboardCharts(M,avgItems)}let _dashCharts=null;function mountDashboardCharts(M,avgItems){_dashCharts={M,avgItems};const root=document.getElementById("page-dashboard");root&&root.querySelectorAll(".chart-host").forEach(host=>{const w=Math.round(host.clientWidth||0);if(w<120)return;const kind=host.dataset.chart;kind==="trend"?host.innerHTML=dailyTrendSVG(M,w):kind==="area"?host.innerHTML=areaIncomeSVG(M,w):kind==="avg"&&(host.innerHTML=vBarSVG(avgItems,w))})}let _dashRszT=null;window.addEventListener("resize",()=>{clearTimeout(_dashRszT),_dashRszT=setTimeout(()=>{const page=document.getElementById("page-dashboard");_dashCharts&&page&&page.classList.contains("active")&&mountDashboardCharts(_dashCharts.M,_dashCharts.avgItems)},140)});function orderTypeBadge(o){return split(o).team?'<span class="badge team">تیمی</span>':'<span class="badge solo">تکی</span>'}function partnerChips(o){const sp=split(o);if(!sp.team)return'<span class="muted">—</span>';const parts=[];return o.p1&&parts.push(`<span class="chip">${esc(o.p1)} <b>${nf(sp.shares[o.p1],1)}</b></span>`),o.p2&&parts.push(`<span class="chip">${esc(o.p2)} <b>${nf(sp.shares[o.p2],1)}</b></span>`),parts.join("")}function renderOrders(){const el=document.getElementById("page-orders"),months=DATA.months,userOpts=sel=>state.users.map(u=>`<option value="${esc(u)}" ${u===sel?"selected":""}>${esc(u)}</option>`).join(""),partnerOpts=sel=>'<option value="">— بدون همکار —</option>'+state.users.map(u=>`<option value="${esc(u)}" ${u===sel?"selected":""}>${esc(u)}</option>`).join("");el.innerHTML=`
  <div class="orders-grid">
    <div class="card form-card">
      <div class="card-head"><div><div class="card-title" id="formTitle">${ic("plus")} ثبت سفارش جدید</div><div class="card-sub">هر سفارش یک ردیف؛ برای سفارش تیمی همکارها را اضافه کنید</div></div></div>
      <form id="orderForm" onsubmit="saveOrderForm(event)">
        <input type="hidden" id="f-id">
        <div class="row2">
          <div class="field"><label>تاریخ شمسی <span class="hint">(مثل 1405/10/02)</span></label><input class="inp" id="f-date" inputmode="numeric" placeholder="1405/10/02" autocomplete="off"></div>
          <div class="field"><label>میلیون (کل سفارش)</label><input class="inp" id="f-millions" inputmode="decimal" placeholder="مثلاً 6" autocomplete="off"></div>
        </div>
        <div class="row2">
          <div class="field"><label>کاربر (تحویل‌دهنده اصلی)</label><select class="inp" id="f-user">${userOpts(state.users[0]||"")}</select></div>
          <div class="field"><label>قیمت هر میلیون (تومان)</label><input class="inp" id="f-price" list="priceList" inputmode="decimal" placeholder="مثلاً 1200" autocomplete="off"><datalist id="priceList">${state.prices.map(p=>`<option value="${p}"></option>`).join("")}</datalist></div>
        </div>
        <div class="partner-box">
          <div class="ptitle">${ic("users",14)} همکار ۱ (اختیاری)</div>
          <div class="row2">
            <div class="field"><label>نام همکار ۱</label><select class="inp" id="f-p1" onchange="updatePreview()">${partnerOpts("")}</select></div>
            <div class="field"><label>سهم همکار ۱ <span class="hint">(خالی = خودکار)</span></label><input class="inp" id="f-s1" inputmode="decimal" placeholder="خودکار" autocomplete="off"></div>
          </div>
        </div>
        <div class="partner-box">
          <div class="ptitle">${ic("users",14)} همکار ۲ (اختیاری — برای سفارش ۳ نفره)</div>
          <div class="row2">
            <div class="field"><label>نام همکار ۲</label><select class="inp" id="f-p2" onchange="updatePreview()">${partnerOpts("")}</select></div>
            <div class="field"><label>سهم همکار ۲ <span class="hint">(خالی = خودکار)</span></label><input class="inp" id="f-s2" inputmode="decimal" placeholder="خودکار" autocomplete="off"></div>
          </div>
        </div>
        <div class="preview" id="splitPreview"></div>
        <div class="field"><label>یادداشت <span class="hint">(اختیاری)</span></label><input class="inp" id="f-note" placeholder="مثلاً سفارش فوری" autocomplete="off"></div>
        <div class="form-err" id="formError"></div>
        <div class="form-actions">
          <button type="submit" class="btn primary" id="btnSaveOrder">${ic("check",15)} ثبت سفارش</button>
          <button type="button" class="btn ghost" id="btnCancelEdit" style="display:none" onclick="resetForm()">انصراف از ویرایش</button>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <div><div class="card-title">${ic("orders")} لیست سفارش‌ها</div><div class="card-sub" id="ordersCount"></div></div>
      </div>
      <div class="list-tools">
        <select class="inp" id="ordersMonthFilter" onchange="ui.ordersMonth=this.value; renderOrders();">
          <option value="ALL">همه ماه‌ها</option>
          ${months.slice().reverse().map(m=>`<option value="${m}" ${ui.ordersMonth===m?"selected":""}>${monthName(m)}</option>`).join("")}
        </select>
        <input class="inp search" id="ordersSearch" placeholder="جستجو: نام، تاریخ، یادداشت..." value="${esc(ui.ordersSearch)}" oninput="ui.ordersSearch=this.value; renderOrdersTable();">
      </div>
      <div id="ordersTableWrap"></div>
    </div>
  </div>`;const dEl=document.getElementById("f-date");dEl.value||(dEl.value=todayJalali()),["f-millions","f-price","f-s1","f-s2","f-date","f-user"].forEach(id=>{document.getElementById(id).addEventListener("input",updatePreview)}),updatePreview(),renderOrdersTable()}function renderOrdersTable(){const wrap=document.getElementById("ordersTableWrap");if(!wrap)return;let list=state.orders.slice();ui.ordersMonth!=="ALL"&&(list=list.filter(o=>o.date.slice(0,7)===ui.ordersMonth));const q=(ui.ordersSearch||"").trim();if(q){const qn=normDigits(q);list=list.filter(o=>[o.date,o.user,o.p1,o.p2,o.note,String(o.price),String(o.millions)].join(" ").includes(qn))}list.sort((a,b)=>(b.date||"").localeCompare(a.date||"")||String(b.id).localeCompare(String(a.id)));const cnt=document.getElementById("ordersCount");if(cnt&&(cnt.textContent=`${faD(list.length)} سفارش • مجموع ${nf(sum(list,o=>Number(o.millions)||0),1)} میلیون • ${nf(sum(list,o=>(Number(o.millions)||0)*(Number(o.price)||0)),0)} تومان`),!list.length){wrap.innerHTML=emptyState("سفارشی با این فیلتر پیدا نشد.");return}wrap.innerHTML=`<div class="table-wrap tall"><table class="tbl">
    <thead><tr><th>تاریخ</th><th>کاربر</th><th>همکارها (سهم)</th><th>میلیون</th><th>قیمت هر میلیون</th><th>مبلغ کل</th><th>نوع</th><th>یادداشت</th><th>عملیات</th></tr></thead>
    <tbody>${list.map(o=>{const total=(Number(o.millions)||0)*(Number(o.price)||0);return`<tr>
        <td>${dateToLabel(o.date)}</td>
        <td class="strong">${esc(o.user)}</td>
        <td>${partnerChips(o)}</td>
        <td class="strong">${nf(o.millions,1)}</td>
        <td>${nf(o.price,0)}</td>
        <td>${nf(total,0)}</td>
        <td>${orderTypeBadge(o)}</td>
        <td class="r muted" style="max-width:170px;white-space:normal">${esc(o.note||"")}</td>
        <td><button class="icon-btn" title="ویرایش" onclick="editOrder('${o.id}')">${ic("edit",14)}</button> <button class="icon-btn del" title="حذف" onclick="removeOrder('${o.id}')">${ic("trash",14)}</button></td>
      </tr>`}).join("")}</tbody>
  </table></div>`}function readForm(){const g=id=>document.getElementById(id),num=v=>{const s2=normDigits(String(v??"").trim());if(s2==="")return null;const n=Number(s2);return isNaN(n)?null:n};return{id:g("f-id").value||null,date:normDigits(g("f-date").value.trim()),user:g("f-user").value,p1:g("f-p1").value,s1:num(g("f-s1").value),p2:g("f-p2").value,s2:num(g("f-s2").value),millions:num(g("f-millions").value),price:num(g("f-price").value),note:g("f-note").value.trim()}}function updatePreview(){const box=document.getElementById("splitPreview");if(!box)return;const o=readForm(),errEl=document.getElementById("formError");if(errEl&&(errEl.textContent=""),o.millions==null||o.millions<=0){box.innerHTML='<div class="pv-title">پیش‌نمایش تقسیم سهم</div><span class="muted" style="font-size:11.5px">میلیون کل سفارش را وارد کنید تا سهم هر نفر محاسبه شود.</span>';return}const sp=split(o),chips=[`<span class="pv-chip">${esc(o.user||"کاربر")} (اصلی) <b>${nf(sp.host,1)}</b></span>`];o.p1&&chips.push(`<span class="pv-chip">${esc(o.p1)} <b>${nf(sp.sh1,1)}</b></span>`),o.p2&&chips.push(`<span class="pv-chip">${esc(o.p2)} <b>${nf(sp.sh2,1)}</b></span>`);const total=o.price!=null?o.millions*o.price:null,warn=sp.host<-1e-9?'<div style="color:var(--bad-fg);font-size:11px;margin-top:6px">مجموع سهم همکاران از کل سفارش بیشتر است!</div>':"";box.innerHTML=`<div class="pv-title">پیش‌نمایش تقسیم سهم ${sp.team?"• سفارش تیمی":"• سفارش تکی"}</div>
    <div class="pv-chips">${chips.join("")}</div>
    <div class="pv-total">مبلغ کل: <b>${total==null?"—":nf(total,0)+" تومان"}</b>${o.price==null?' <span class="muted">(قیمت هر میلیون را وارد کنید)</span>':""}</div>${warn}`}function showFormError(msg){const e=document.getElementById("formError");e&&(e.textContent=msg),toast(msg)}function setBtnBusy(btn,busy,html){btn&&(btn.disabled=!!busy,btn.classList.toggle("busy",!!busy),html!=null&&(btn.innerHTML=html))}async function saveOrderForm(ev){if(ev.preventDefault(),ui.saving)return;const o=readForm();if(!/^\d{4}\/\d{2}\/\d{2}$/.test(o.date))return showFormError("تاریخ را به شکل 1405/10/02 وارد کنید.");const mm=+o.date.slice(5,7),dd=+o.date.slice(8,10);if(mm<1||mm>12||dd<1||dd>31)return showFormError("تاریخ واردشده معتبر نیست.");if(!o.user||!state.users.includes(o.user))return showFormError("کاربر را از لیست انتخاب کنید.");if(o.millions==null||o.millions<=0)return showFormError("میلیون (کل سفارش) باید بزرگ‌تر از صفر باشد.");if(o.price==null||o.price<=0)return showFormError("قیمت هر میلیون را به تومان وارد کنید.");if(o.p1&&o.p1===o.user)return showFormError("همکار ۱ نمی‌تواند همان کاربر اصلی باشد.");if(o.p2&&o.p2===o.user)return showFormError("همکار ۲ نمی‌تواند همان کاربر اصلی باشد.");if(o.p1&&o.p2&&o.p1===o.p2)return showFormError("همکار ۱ و همکار ۲ نباید یکی باشند.");if(o.s1!=null&&o.s1<0)return showFormError("سهم همکار ۱ نمی‌تواند منفی باشد.");if(o.s2!=null&&o.s2<0)return showFormError("سهم همکار ۲ نمی‌تواند منفی باشد.");if((o.s1||0)+(o.s2||0)>o.millions+1e-9)return showFormError("مجموع سهم همکاران از کل سفارش بیشتر است.");const rec={date:o.date,user:o.user,p1:o.p1,s1:o.p1?o.s1:null,p2:o.p2,s2:o.p2?o.s2:null,millions:o.millions,price:o.price,note:o.note},btn=document.getElementById("btnSaveOrder"),prevHtml=btn?btn.innerHTML:null;ui.saving=!0,setBtnBusy(btn,!0,"در حال ذخیره…");try{if(o.id){const saved=await Store.updateOrder(Object.assign({id:o.id},rec)),i=state.orders.findIndex(x=>x.id===o.id);i>-1&&(state.orders[i]=saved),toast("سفارش ویرایش شد.")}else{const saved=await Store.createOrder(rec);state.orders.push(saved),toast("سفارش جدید ثبت شد.")}}catch(e){return ui.saving=!1,setBtnBusy(btn,!1,prevHtml),showFormError(e.message||"ذخیره سفارش انجام نشد.")}ui.saving=!1,setBtnBusy(btn,!1,prevHtml),refreshData(),resetForm(!0),renderAll(),ui.editingId=null}function resetForm(keepDate=!1){const g=id=>document.getElementById(id);if(!g("orderForm"))return;const d=g("f-date").value;g("f-id").value="",["f-millions","f-s1","f-s2","f-price","f-note"].forEach(id=>{g(id).value=""}),g("f-p1").value="",g("f-p2").value="",g("f-date").value=keepDate&&d||todayJalali(),g("f-user").selectedIndex=0,ui.editingId=null,g("formTitle").innerHTML=`${ic("plus")} ثبت سفارش جدید`,g("btnSaveOrder").innerHTML=`${ic("check",15)} ثبت سفارش`,g("btnCancelEdit").style.display="none",g("formError").textContent="",updatePreview()}function editOrder(id){const o=state.orders.find(x=>x.id===id);if(!o)return;setPage("orders");const g=id2=>document.getElementById(id2);g("orderForm")||renderOrders(),ui.editingId=id,g("f-id").value=o.id,g("f-date").value=o.date,g("f-user").value=o.user,g("f-millions").value=o.millions,g("f-price").value=o.price,g("f-p1").value=o.p1||"",g("f-s1").value=o.s1!=null&&o.s1!==""?o.s1:"",g("f-p2").value=o.p2||"",g("f-s2").value=o.s2!=null&&o.s2!==""?o.s2:"",g("f-note").value=o.note||"",g("formTitle").innerHTML=`${ic("edit")} ویرایش سفارش`,g("btnSaveOrder").innerHTML=`${ic("check",15)} ذخیره تغییرات`,g("btnCancelEdit").style.display="inline-flex",updatePreview(),g("orderForm").scrollIntoView({behavior:"smooth",block:"start"})}function removeOrder(id){const o=state.orders.find(x=>x.id===id);o&&askConfirm("حذف سفارش",`سفارش ${dateToLabel(o.date)} — ${o.user} (${nf(o.millions,1)} میلیون) حذف شود؟`,"حذف کن").then(async ok=>{if(ok){try{await Store.deleteOrder(id)}catch(e){return toast(e.message||"حذف سفارش انجام نشد.")}state.orders=state.orders.filter(x=>x.id!==id),ui.editingId===id&&resetForm(!0),refreshData(),renderAll(),toast("سفارش حذف شد.")}})}function renderDaily(){const el=document.getElementById("page-daily"),months=DATA.months.slice().reverse(),days=DATA.dayArr.filter(d=>ui.dailyMonth==="ALL"||d.month===ui.dailyMonth),cnt={high:0,near:0,low:0};days.forEach(d=>{cnt[d.status]!=null&&cnt[d.status]++});const users=state.users;let rowsHtml="";for(const d of days){const userCells=users.map(u=>{const v=d.users[u]||0;return v<=1e-9?'<td class="cell-zero">—</td>':`<td class="${v>=state.target?"cell-high":"cell-low"}">${nf(v,1)}</td>`}).join("");rowsHtml+=`<tr>
      <td class="strong">${dateToLabel(d.date)}</td>
      <td class="muted">${monthName(d.month)}</td>
      <td>${faD(d.orders)}</td>
      <td class="strong">${nf(d.total,1)}</td>
      <td>${nf(d.income,0)}</td>
      <td>${faD(d.activeUsers)}</td>
      <td>${nf(d.target,1)}</td>
      <td>${pct(d.ach,0)}</td>
      <td><span class="badge ${d.status}">${STATUS[d.status].label}</span></td>
      ${userCells}
    </tr>`}const tot=k=>sum(days,d=>d[k]||0),totalRow=days.length?`<tr class="total"><td>جمع کل</td><td></td><td>${faD(tot("orders"))}</td><td>${nf(tot("total"),1)}</td><td>${nf(tot("income"),0)}</td><td></td><td>${nf(tot("target"),1)}</td><td>${pct(tot("target")>0?tot("total")/tot("target"):null,0)}</td><td></td>${users.map(u=>`<td>${nf(sum(days,d=>d.users[u]||0),1)}</td>`).join("")}</tr>`:"";el.innerHTML=`
    <div class="card">
      <div class="card-head">
        <div><div class="card-title">${ic("calendar")} عملکرد روزانه به تفکیک کاربر</div><div class="card-sub">سلول‌های سبز = بالای تارگت (${nf(state.target,1)} میلیون) • قرمز = زیر تارگت • خط تیره = بدون فعالیت</div></div>
        <select class="inp" style="width:auto" onchange="ui.dailyMonth=this.value; renderDaily();">
          <option value="ALL" ${ui.dailyMonth==="ALL"?"selected":""}>همه ماه‌ها</option>
          ${months.map(m=>`<option value="${m}" ${ui.dailyMonth===m?"selected":""}>${monthName(m)}</option>`).join("")}
        </select>
      </div>
      <div class="sumchips">
        <span class="pill blue">${faD(days.length)} روز فعال</span>
        <span class="pill high">${faD(cnt.high)} روز بالای تارگت</span>
        <span class="pill near">${faD(cnt.near)} روز نزدیک تارگت</span>
        <span class="pill low">${faD(cnt.low)} روز کم‌کاری</span>
      </div>
      ${days.length?`<div class="table-wrap"><table class="tbl">
        <thead><tr><th>تاریخ</th><th>ماه</th><th>تعداد سفارش</th><th>مجموع میلیون</th><th>درآمد (تومان)</th><th>کاربران فعال</th><th>تارگت تیم</th><th>تحقق</th><th>وضعیت</th>${users.map(u=>`<th>${esc(u)}</th>`).join("")}</tr></thead>
        <tbody>${rowsHtml}${totalRow}</tbody>
      </table></div>`:emptyState("هنوز سفارشی ثبت نشده است.")}
    </div>`}function renderMonthly(){const el=document.getElementById("page-monthly"),mk=ui.month,M=monthData(mk);if(!mk||!M.ordersCount){el.innerHTML=`<div class="card">${emptyState("برای این ماه سفارشی ثبت نشده است.")}</div>`;return}const st=M.ach==null?"none":M.ach>=1?"high":M.ach>=state.threshold?"near":"low",userRows=M.usersStats.map(u=>`<tr>
    <td class="strong">${esc(u.name)}</td>
    <td class="strong">${nf(u.total,1)}</td>
    <td>${u.hostOrders?faD(u.hostOrders):'<span class="muted">—</span>'}</td>
    <td>${u.collabOrders?`<span class="pill violet">${faD(u.collabOrders)}</span>`:'<span class="muted">—</span>'}</td>
    <td>${u.activeDays?faD(u.activeDays):'<span class="muted">—</span>'}</td>
    <td>${u.avg==null?'<span class="muted">—</span>':nf(u.avg,1)}</td>
    <td>${u.best?nf(u.best,1):'<span class="muted">—</span>'}</td>
    <td>${u.bestDate?dateToLabel(u.bestDate):'<span class="muted">—</span>'}</td>
    <td>${u.activeDays?u.below?`<span style="color:var(--bad-fg);font-weight:800">${faD(u.below)}</span>`:'<span class="muted">۰</span>':'<span class="muted">—</span>'}</td>
    <td>${u.activeDays?faD(u.above):'<span class="muted">—</span>'}</td>
    <td>${u.ach==null?'<span class="muted">—</span>':`<span class="pill ${u.ach>=1?"high":u.ach>=state.threshold?"near":"low"}">${pct(u.ach,0)}</span>`}</td>
  </tr>`).join(""),uTot={total:M.total,host:M.ordersCount,collab:sum(M.usersStats,u=>u.collabOrders),active:M.activeDays,avg:M.avgDaily,below:sum(M.usersStats,u=>u.below),above:sum(M.usersStats,u=>u.above)},priceRows=M.priceStats.map((p,i)=>`<tr>
    <td class="strong"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${USER_COLORS[i%USER_COLORS.length]};margin-left:6px"></i>${nf(p.price,0)} تومان</td>
    <td>${faD(p.orders)}</td>
    <td class="strong">${nf(p.millions,1)}</td>
    <td>${nf(p.income,0)}</td>
    <td>${nf(p.avg,1)}</td>
    <td>${pct(p.share,1)}</td>
  </tr>`).join(""),pTot={orders:M.ordersCount,millions:M.total,income:M.income},dayRows=M.rows.map(r=>{const userCells=state.users.map(u=>{const v=r.users[u]||0;return v<=1e-9?'<td class="cell-zero">—</td>':`<td class="${v>=state.target?"cell-high":"cell-low"}">${nf(v,1)}</td>`}).join("");return`<tr>
      <td class="muted">${faD(r.day)}</td>
      <td>${dateToLabel(r.date)}</td>
      ${userCells}
      <td class="strong">${r.total>0?nf(r.total,1):'<span class="muted">—</span>'}</td>
      <td>${r.target>0?nf(r.target,1):'<span class="muted">—</span>'}</td>
      <td>${r.ach==null?'<span class="muted">—</span>':pct(r.ach,0)}</td>
      <td>${r.status==="none"?'<span class="muted">—</span>':`<span class="badge ${r.status}">${STATUS[r.status].label}</span>`}</td>
    </tr>`}).join(""),dTot={total:M.total,target:M.targetMonth,ach:M.ach,users:state.users.map(u=>sum(M.rows,r=>r.users[u]||0))};el.innerHTML=`
    <div class="stat-strip">
      <div class="stat"><div class="l">کل میلیون تحویلی</div><div class="v">${nf(M.total,1)}</div></div>
      <div class="stat"><div class="l">درآمد کل (تومان)</div><div class="v">${nf(M.income,0)}</div></div>
      <div class="stat"><div class="l">تعداد سفارش</div><div class="v">${faD(M.ordersCount)} <small style="font-size:10.5px;color:var(--muted);font-weight:600">(${faD(M.teamOrders)} تیمی)</small></div></div>
      <div class="stat"><div class="l">روزهای فعال</div><div class="v">${faD(M.activeDays)}</div></div>
      <div class="stat"><div class="l">میانگین روزانه</div><div class="v">${nf(M.avgDaily,1)}</div></div>
      <div class="stat"><div class="l">تحقق تارگت</div><div class="v"><span class="pill ${st}">${pct(M.ach,0)}</span></div></div>
    </div>

    <div class="section-title">عملکرد کاربران در ${monthName(mk)}</div>
    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th>کاربر</th><th>جمع میلیون</th><th>تعداد سفارش (اصلی)</th><th>سفارش تیمی (همکار)</th><th>روزهای فعال</th><th>میانگین روزانه</th><th>بهترین روز</th><th>تاریخ بهترین روز</th><th>روزهای زیر تارگت</th><th>روزهای بالای تارگت</th><th>تحقق تارگت</th></tr></thead>
        <tbody>${userRows}
          <tr class="total"><td>جمع کل</td><td>${nf(uTot.total,1)}</td><td>${faD(uTot.host)}</td><td>${faD(uTot.collab)}</td><td>${faD(uTot.active)}</td><td>${nf(uTot.avg,1)}</td><td></td><td></td><td>${faD(uTot.below)}</td><td>${faD(uTot.above)}</td><td>${pct(M.ach,0)}</td></tr>
        </tbody>
      </table></div>
    </div>

    <div class="section-title">تحلیل فروش بر اساس قیمت هر میلیون</div>
    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th>قیمت هر میلیون (تومان)</th><th>تعداد سفارش</th><th>جمع میلیون</th><th>درآمد (تومان)</th><th>میانگین میلیون هر سفارش</th><th>سهم از درآمد</th></tr></thead>
        <tbody>${priceRows}
          <tr class="total"><td>جمع کل</td><td>${faD(pTot.orders)}</td><td>${nf(pTot.millions,1)}</td><td>${nf(pTot.income,0)}</td><td>${nf(pTot.millions/pTot.orders,1)}</td><td>۱۰۰٪</td></tr>
        </tbody>
      </table></div>
    </div>

    <div class="section-title">روند روزانه ${monthName(mk)} (روزهای ۱ تا ${faD(M.dim)})</div>
    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap tall"><table class="tbl">
        <thead><tr><th>روز</th><th>تاریخ</th>${state.users.map(u=>`<th>${esc(u)}</th>`).join("")}<th>مجموع میلیون</th><th>تارگت تیم</th><th>تحقق</th><th>وضعیت</th></tr></thead>
        <tbody>${dayRows}
          <tr class="total"><td>جمع ماه</td><td></td>${dTot.users.map(v=>`<td>${nf(v,1)}</td>`).join("")}<td>${nf(dTot.total,1)}</td><td>${nf(dTot.target,1)}</td><td>${pct(dTot.ach,0)}</td><td></td></tr>
        </tbody>
      </table></div>
    </div>`}function renderSettings(){const el=document.getElementById("page-settings");el.innerHTML=`
  <div class="settings-grid">
    <div class="card">
      <div class="card-head"><div><div class="card-title">${ic("target")} اهداف و قواعد</div><div class="card-sub">تغییرات بلافاصله روی همه گزارش‌ها اعمال می‌شود</div></div></div>
      <div class="kv"><label>تارگت روزانه هر نفر (میلیون)</label><input class="inp" id="setTarget" inputmode="decimal" value="${state.target}"></div>
      <div class="kv"><label>حد کم‌کاری (درصد تارگت)</label><input class="inp" id="setThreshold" inputmode="decimal" value="${Math.round(state.threshold*100)}"></div>
      <div class="chart-note" style="margin-top:10px">زیر این درصد از تارگت، روز «کم‌کاری» و بین آن تا ۱۰۰٪ «نزدیک تارگت» و از ۱۰۰٪ به بالا «بالای تارگت» محسوب می‌شود.</div>
      <div style="margin-top:12px"><button class="btn primary sm" onclick="applyGoals()">${ic("check",15)} ذخیره اهداف</button></div>
    </div>

    <div class="card">
      <div class="card-head"><div><div class="card-title">${ic("users")} کاربران تیم</div><div class="card-sub">کاربر جدید خودکار در همه گزارش‌ها، نمودارها و لیست‌ها اضافه می‌شود</div></div></div>
      <div class="chips">${state.users.map(u=>`<span class="tag">${esc(u)} <button title="حذف" onclick="removeUser('${esc(u)}')">×</button></span>`).join("")||'<span class="muted">کاربری وجود ندارد</span>'}</div>
      <div class="add-row"><input class="inp" id="newUser" placeholder="نام کاربر جدید"><button class="btn primary sm" onclick="addUser()">${ic("plus",15)} افزودن</button></div>
    </div>

    <div class="card">
      <div class="card-head"><div><div class="card-title">${ic("tag")} قیمت‌های پیشنهادی هر میلیون (تومان)</div><div class="card-sub">در فرم ثبت سفارش به‌صورت لیست پیشنهادی نمایش داده می‌شوند؛ قیمت دلخواه هم مجاز است</div></div></div>
      <div class="chips">${state.prices.map(p=>`<span class="tag">${nf(p,0)} تومان <button title="حذف" onclick="removePrice(${p})">×</button></span>`).join("")||'<span class="muted">قیمتی ثبت نشده</span>'}</div>
      <div class="add-row"><input class="inp" id="newPrice" inputmode="decimal" placeholder="مثلاً 1400"><button class="btn primary sm" onclick="addPrice()">${ic("plus",15)} افزودن</button></div>
    </div>

    <div class="card">
      <div class="card-head"><div><div class="card-title">${ic("download")} مدیریت داده‌ها</div><div class="card-sub">پشتیبان‌گیری، بازیابی و خروجی اکسل</div></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn sm" onclick="exportJSON()">${ic("download",15)} خروجی JSON</button>
        <button class="btn sm" onclick="document.getElementById('importFile').click()">${ic("upload",15)} ورود JSON</button>
        <button class="btn sm" onclick="exportCSV()">${ic("orders",15)} خروجی CSV سفارش‌ها</button>
        <button class="btn sm" onclick="resetDemo()">${ic("refresh",15)} بازنشانی داده نمونه</button>
        <button class="btn danger sm" onclick="clearOrders()">${ic("trash",15)} پاک کردن همه سفارش‌ها</button>
      </div>
      <div class="info-box" style="margin-top:14px" id="infoBox">
        ${mode==="server"?`<b>داده‌ها کجا ذخیره می‌شوند؟</b><br>
             این نسخه روی <b>Vercel</b> اجرا می‌شود و همهٔ سفارش‌ها و تنظیمات در دیتابیس <b>PostgreSQL</b> ذخیره می‌شوند؛ هر چیزی که ثبت کنید برای همهٔ اعضای تیم (روی موبایل و کامپیوتر) قابل مشاهده است و صفحه هر ۲۰ ثانیه یک‌بار به‌طور خودکار به‌روز می‌شود.`:`<b>این دمو چطور کار می‌کند؟</b><br>
             داده‌ها فقط در مرورگر خودتان (localStorage) ذخیره می‌شود؛ یعنی با رفرش از بین نمی‌روند ولی بین دستگاه‌ها مشترک نیستند. برای نسخهٔ چندنفره، پوشهٔ <b>robran-app</b> را روی Vercel با دیتابیس Postgres اجرا کنید تا داده‌ها در دیتابیس مشترک ذخیره شوند.`}
      </div>
    </div>
  </div>`}async function persistSettings(patch,okMsg){const next={users:patch.users||state.users.slice(),prices:patch.prices||state.prices.slice(),target:patch.target!=null?patch.target:state.target,threshold:patch.threshold!=null?patch.threshold:state.threshold};try{const saved=await Store.saveSettings(next);state.users=saved.users,state.prices=saved.prices,state.target=saved.target,state.threshold=saved.threshold}catch(e){return toast(e.message||"ذخیره تنظیمات انجام نشد."),!1}return refreshData(),renderAll(),okMsg&&toast(okMsg),!0}async function applyGoals(){const t2=Number(normDigits(document.getElementById("setTarget").value)),th=Number(normDigits(document.getElementById("setThreshold").value));if(!(t2>0))return toast("تارگت روزانه باید بزرگ‌تر از صفر باشد.");if(!(th>0&&th<=200))return toast("حد کم‌کاری را بین ۱ تا ۲۰۰ درصد وارد کنید.");await persistSettings({target:t2,threshold:th/100},"اهداف ذخیره شد.")}async function addUser(){const name=document.getElementById("newUser").value.trim();if(!name)return toast("نام کاربر را وارد کنید.");if(state.users.includes(name))return toast("این کاربر از قبل وجود دارد.");await persistSettings({users:state.users.concat(name)},"کاربر اضافه شد: "+name)}function removeUser(name){askConfirm("حذف کاربر",`کاربر «${name}» از لیست حذف شود؟ سفارش‌های ثبت‌شده با این نام باقی می‌مانند ولی در ستون‌های گزارش نمایش داده نمی‌شوند.`,"حذف کن").then(async ok=>{ok&&await persistSettings({users:state.users.filter(u=>u!==name)},"کاربر حذف شد.")})}async function addPrice(){const inp=document.getElementById("newPrice"),p=Number(normDigits(inp.value.trim()));if(!(p>0))return toast("قیمت را به عدد وارد کنید.");if(state.prices.includes(p))return toast("این قیمت از قبل وجود دارد.");await persistSettings({prices:state.prices.concat(p).sort((a,b)=>a-b)},"قیمت اضافه شد.")}async function removePrice(p){await persistSettings({prices:state.prices.filter(x=>x!==p)},"قیمت حذف شد.")}function exportJSON(){downloadFile("robran-backup.json",JSON.stringify(state,null,2),"application/json"),toast("فایل JSON دانلود شد.")}function exportCSV(){const lines=[["تاریخ","کاربر","همکار ۱","سهم همکار ۱","همکار ۲","سهم همکار ۲","میلیون کل","قیمت هر میلیون","مبلغ کل","یادداشت"].join(",")];state.orders.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).forEach(o=>{const sp=split(o),row=[o.date,o.user,o.p1||"",o.p1?sp.sh1:"",o.p2||"",o.p2?sp.sh2:"",o.millions,o.price,(Number(o.millions)||0)*(Number(o.price)||0),o.note||""];lines.push(row.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(","))}),downloadFile("robran-orders.csv","\uFEFF"+lines.join(`\r
`),"text/csv;charset=utf-8"),toast("فایل CSV دانلود شد (قابل باز شدن در اکسل).")}function downloadFile(name,content,type){const blob=new Blob([content],{type}),a=document.createElement("a");a.href=URL.createObjectURL(blob),a.download=name,document.body.appendChild(a),a.click(),setTimeout(()=>{URL.revokeObjectURL(a.href),a.remove()},400)}function applyReplacedState(st){state=st,refreshData(),ui.month=pickDefaultMonth(),ui.ordersMonth="ALL",ui.dailyMonth="ALL",ui.ordersSearch="",renderAll()}function resetDemo(){askConfirm("بازنشانی داده‌ها","همهٔ سفارش‌های فعلی حذف و داده‌های نمونه دوباره بارگذاری می‌شوند. مطمئن هستید؟","بله، بازنشانی کن").then(async ok=>{if(ok){try{applyReplacedState(await Store.admin("reset"))}catch(e){return toast(e.message||"بازنشانی انجام نشد.")}toast("داده‌های نمونه بازنشانی شد.")}})}function clearOrders(){askConfirm("پاک کردن همهٔ سفارش‌ها","همهٔ سفارش‌ها برای همیشه حذف می‌شوند (کاربران، قیمت‌ها و اهداف باقی می‌مانند). مطمئن هستید؟","بله، پاک کن").then(async ok=>{if(ok){try{applyReplacedState(await Store.admin("clear"))}catch(e){return toast(e.message||"پاک کردن انجام نشد.")}toast("همهٔ سفارش‌ها پاک شد.")}})}document.getElementById("importFile").addEventListener("change",ev=>{const f=ev.target.files[0];if(!f)return;const reader=new FileReader;reader.onload=async()=>{try{const st=JSON.parse(reader.result);if(!st||!Array.isArray(st.orders)||!Array.isArray(st.users))throw new Error("فایل JSON معتبر نیست.");applyReplacedState(await Store.admin("import",{state:st})),toast("داده‌ها با موفقیت وارد شد.")}catch(e){toast(e.message||"فایل JSON معتبر نیست.")}ev.target.value=""},reader.readAsText(f)});let toastTimer=null;function toast(msg){const t2=document.getElementById("toast");t2.textContent=msg,t2.className="show",clearTimeout(toastTimer),toastTimer=setTimeout(()=>{t2.className=""},2600)}let modalResolve=null;function askConfirm(title,text,okLabel){const bg=document.getElementById("modalBg");return document.getElementById("modalTitle").textContent=title,document.getElementById("modalText").textContent=text,document.getElementById("modalOk").textContent=okLabel||"تایید",document.getElementById("modalCancel").style.display="inline-flex",bg.classList.add("show"),new Promise(res=>{modalResolve=res})}function closeModal(val){document.getElementById("modalBg").classList.remove("show"),modalResolve&&(modalResolve(val),modalResolve=null)}document.getElementById("modalOk").addEventListener("click",()=>closeModal(!0)),document.getElementById("modalCancel").addEventListener("click",()=>closeModal(!1)),document.getElementById("modalBg").addEventListener("click",e=>{e.target.id==="modalBg"&&closeModal(!1)}),document.addEventListener("keydown",e=>{e.key==="Escape"&&closeModal(!1)});const PAGES={dashboard:{title:"داشبورد تحلیل عملکرد",sub:"شاخص‌های کلیدی و نمودارهای تحلیلی ماه انتخابی",icon:"dash",label:"داشبورد",short:"داشبورد"},orders:{title:"سفارش‌ها",sub:"ثبت، ویرایش و جستجوی سفارش‌های تکی و تیمی (تا ۳ نفر)",icon:"orders",label:"سفارش‌ها",short:"سفارش‌ها"},daily:{title:"گزارش روزانه",sub:"عملکرد هر روز به تفکیک کاربر با رنگ‌بندی نسبت به تارگت",icon:"calendar",label:"گزارش روزانه",short:"روزانه"},monthly:{title:"گزارش ماهانه",sub:"عملکرد کاربران، تحلیل قیمت‌ها و روند روزهای ماه",icon:"chart",label:"گزارش ماهانه",short:"ماهانه"},settings:{title:"تنظیمات",sub:"کاربران، قیمت‌ها، اهداف و مدیریت داده‌ها",icon:"settings",label:"تنظیمات",short:"تنظیمات"}};function setPage(page){PAGES[page]||(page="dashboard"),ui.page=page,location.hash.slice(1)!==page&&history.replaceState(null,"","#"+page),document.querySelectorAll(".page").forEach(p=>p.classList.remove("active")),document.getElementById("page-"+page).classList.add("active"),document.querySelectorAll("#pillnav button").forEach(b=>{const on=b.dataset.page===page;b.classList.toggle("active",on),on?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current")}),document.getElementById("pageTitle").textContent=PAGES[page].title,document.getElementById("pageSub").textContent=PAGES[page].sub,document.getElementById("btnQuickAdd").style.display=page==="orders"?"none":"inline-flex",document.getElementById("monthPick").style.display=page==="dashboard"||page==="monthly"?"flex":"none",renderAll(),window.scrollTo({top:0,behavior:"smooth"})}function quickAdd(){setPage("orders");const el=document.getElementById("f-millions");el&&(el.focus(),el.scrollIntoView({behavior:"smooth",block:"center"}))}function pickDefaultMonth(){const months=DATA.months;if(!months.length)return null;let best=months[months.length-1],bestN=-1;for(const m of months){const n=state.orders.filter(o=>(o.date||"").slice(0,7)===m).length;n>bestN&&(bestN=n,best=m)}return best}function refreshData(){DATA=buildData();const months=DATA.months;(!ui.month||!months.includes(ui.month))&&(ui.month=pickDefaultMonth()),ui.ordersMonth!=="ALL"&&!months.includes(ui.ordersMonth)&&(ui.ordersMonth="ALL"),ui.dailyMonth!=="ALL"&&!months.includes(ui.dailyMonth)&&(ui.dailyMonth="ALL"),renderTopbar()}function renderTopbar(){const sel=document.getElementById("monthSelect"),months=DATA.months;sel.innerHTML=months.length?months.slice().reverse().map(m=>`<option value="${m}" ${m===ui.month?"selected":""}>${monthName(m)} (${faD(m)})</option>`).join(""):'<option value="">—</option>';const ps=document.getElementById("profileSub");ps&&(ps.textContent=`${faD(state.users.length)} کاربر • ${faD(state.orders.length)} سفارش`)}function renderAll(){renderTopbar(),ui.page==="dashboard"&&renderDashboard(),ui.page==="orders"&&renderOrders(),ui.page==="daily"&&renderDaily(),ui.page==="monthly"&&renderMonthly(),ui.page==="settings"&&renderSettings()}const mqMobileNav=window.matchMedia("(max-width: 900px)");function syncNavHome(){const nav=document.getElementById("pillnav");if(nav)if(mqMobileNav.matches)nav.parentElement!==document.body&&document.body.appendChild(nav);else{const bar=document.querySelector(".topbar"),actions=bar&&bar.querySelector(".top-actions");bar&&nav.parentElement!==bar&&bar.insertBefore(nav,actions||null)}}function initChrome(){initTheme();const pn=document.getElementById("pillnav");pn.innerHTML=Object.keys(PAGES).map(k=>`<button data-page="${k}" title="${PAGES[k].label}">${ic(PAGES[k].icon,21)}<span class="lbl-l">${PAGES[k].label}</span><span class="lbl-s">${PAGES[k].short}</span></button>`).join(""),pn.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>setPage(b.dataset.page))),syncNavHome(),mqMobileNav.addEventListener?mqMobileNav.addEventListener("change",syncNavHome):mqMobileNav.addListener&&mqMobileNav.addListener(syncNavHome),document.getElementById("themeToggle").innerHTML=`<span class="ic-moon">${ic("moon",17)}</span><span class="ic-sun">${ic("sun",17)}</span>`,document.getElementById("rail").innerHTML=`
    <button class="rail-btn" title="تغییر تم روشن / تاریک" onclick="toggleTheme()"><span class="ic-moon">${ic("moon",17)}</span><span class="ic-sun">${ic("sun",17)}</span></button>
    <div class="rail-sep"></div>
    <button class="rail-btn accent" title="ثبت سفارش جدید" onclick="quickAdd()">${ic("plus",17)}</button>
    <button class="rail-btn" title="خروجی CSV سفارش‌ها" onclick="exportCSV()">${ic("download",17)}</button>
    <div class="rail-gap"></div>
    <button class="rail-btn" title="تنظیمات" onclick="setPage('settings')">${ic("settings",17)}</button>
    <button class="rail-btn" title="راهنما" onclick="setPage('settings'); setTimeout(()=>{const el=document.getElementById('infoBox'); if(el) el.scrollIntoView({behavior:'smooth', block:'center'});}, 120);">${ic("info",17)}</button>`,document.getElementById("btnQuickAdd").innerHTML=ic("plus",15)+"<span>ثبت سفارش</span>",document.getElementById("monthSelect").addEventListener("change",e=>{ui.month=e.target.value,renderAll()}),window.addEventListener("hashchange",()=>setPage(location.hash.slice(1)))}function setSync(status,text){const pill=document.getElementById("syncPill");if(!pill)return;pill.className="sync-pill "+status;const t2=document.getElementById("syncText"),labels={online:"متصل به دیتابیس",local:"حالت مرورگر",error:"قطع ارتباط",connecting:"در حال اتصال…"};t2&&(t2.textContent=text||labels[status]||"");const tips={online:"داده‌ها در دیتابیس ذخیره می‌شوند و بین همهٔ دستگاه‌ها مشترک‌اند",local:"داده‌ها فقط در همین مرورگر ذخیره می‌شوند (localStorage)",error:"ارتباط با سرور یا دیتابیس برقرار نشد؛ به‌طور خودکار دوباره تلاش می‌شود",connecting:"در حال بارگذاری داده‌ها از سرور"};pill.title=tips[status]||""}function hideBootLoad(){const el=document.getElementById("bootLoad");el&&(el.style.display="none")}function showBootError(msg){const el=document.getElementById("bootLoad");el&&(el.classList.add("error"),el.innerHTML=`<b>بارگذاری داده‌ها انجام نشد</b><span>${esc(msg)}</span><button class="btn primary sm" onclick="location.reload()">تلاش دوباره</button>`)}async function boot(){initChrome(),setSync("connecting");try{state=await Store.load()}catch(e){setSync("error"),showBootError(e.message||"خطای نامشخص");return}setSync(mode==="server"?"online":"local"),hideBootLoad(),refreshData(),setPage(location.hash.slice(1)||"dashboard"),startSync()}let _syncBusy=!1,_lastPull=Date.now();async function syncNow(){if(mode!=="server"||_syncBusy||ui.saving)return;const modal=document.getElementById("modalBg");if(!(modal&&modal.classList.contains("show"))){_syncBusy=!0,_lastPull=Date.now();try{const st=await Store.pull();setSync("online"),st&&(state=st,refreshData(),ui.page==="orders"?renderOrdersTable():renderAll(),toast("داده‌ها به‌روز شد."))}catch{setSync("error")}finally{_syncBusy=!1}}}function startSync(){mode==="server"&&(setInterval(()=>{document.visibilityState==="visible"&&syncNow()},2e4),document.addEventListener("visibilitychange",()=>{document.visibilityState==="visible"&&Date.now()-_lastPull>8e3&&syncNow()}),window.addEventListener("online",()=>syncNow()))}boot();
