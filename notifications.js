(()=>{
 const el=id=>document.getElementById('notice293'+id), dialog=el('Dialog');
 const allowed=()=>['approved','admin'].includes(accessState.mode)&&!!currentSession?.user?.id;
 const labels={profile:'Братство',treasury:'Казна',storehouse:'Кладовая',work:'Работа',calendar:'Календарь'};
 let limit=30,seq=0,busy=false;
 const sections=()=>Object.keys(labels).filter(s=>canVisit(s));
 function reset(){++seq;el('Bell').hidden=!allowed();el('Count').textContent='';el('List').replaceChildren();el('Filter').value='all';el('Section').value='all';el('Group').checked=false;el('More').hidden=true;if(dialog.open)dialog.close();}
 function options(){const old=el('Section').value;el('Section').replaceChildren(new Option('Все разделы','all'),...sections().map(s=>new Option(labels[s],s)));el('Section').value=sections().includes(old)?old:'all';}
 async function mark(uid,id,value,section){if(busy||!allowed()||currentSession.user.id!==uid||(section&&!canVisit(section)))return false;busy=true;try{let q=supabaseClient.from('guild_notifications').update({read_at:value}).eq('recipient',uid).in('section',sections());if(id!==null)q=q.eq('id',id);else q=q.is('read_at',null);const r=await q;if(r.error)throw r.error;return allowed()&&currentSession.user.id===uid;}catch(e){if(allowed()&&currentSession.user.id===uid)el('Status').textContent='Ошибка: '+e.message;return false;}finally{busy=false;}}
 async function refresh(){
  el('Bell').hidden=!allowed();if(!allowed())return;
  const uid=currentSession.user.id,n=++seq,visible=sections();
  const valid=()=>n===seq&&allowed()&&currentSession.user.id===uid;
  try{
   const count=await supabaseClient.from('guild_notifications').select('id',{count:'exact',head:true}).eq('recipient',uid).in('section',visible).is('read_at',null);
   if(!valid())return;if(count.error)throw count.error;
   el('Count').textContent=count.count?String(count.count):'';el('Bell').setAttribute('aria-label',`Уведомления: ${count.count||0} непрочитанных`);
   if(!dialog.open)return;
   options();const filter=el('Filter').value,section=el('Section').value;
   let q=supabaseClient.from('guild_notifications').select('id,section,message,created_at,read_at').eq('recipient',uid).in('section',visible);
   if(section!=='all')q=q.eq('section',section);if(filter==='unread')q=q.is('read_at',null);if(filter==='read')q=q.not('read_at','is',null);
   const r=await q.order('id',{ascending:false}).range(0,limit);
   if(!valid()||!dialog.open)return;if(r.error)throw r.error;
   const items=r.data.slice(0,limit).filter(i=>canVisit(i.section));el('Status').textContent=items.length?`Показано: ${items.length} · Непрочитанных: ${count.count||0}`:'Нет уведомлений по выбранным фильтрам.';el('List').replaceChildren();el('More').hidden=r.data.length<=limit||limit>=900;if(limit>=900&&r.data.length>limit)el('Status').textContent+=' · Уточните фильтр для более старых записей.';el('All').disabled=!count.count;
   function render(item){const card=document.createElement('article');card.className='notice293Item'+(item.read_at?'':' unread');const title=document.createElement('strong');title.textContent=labels[item.section]+(item.read_at?'':' · Новое');const msg=document.createElement('span');msg.textContent=item.message;const time=document.createElement('small');time.textContent=new Date(item.created_at).toLocaleString('ru-RU');const actions=document.createElement('div');actions.className='notice293Actions';const button=(text,fn)=>{const b=document.createElement('button');b.type='button';b.className='secondary-button';b.textContent=text;b.onclick=fn;return b;};actions.append(button('Открыть раздел',async()=>{if(busy||!allowed()||currentSession.user.id!==uid||!canVisit(item.section))return;if(!item.read_at&&!await mark(uid,item.id,new Date().toISOString(),item.section))return;if(allowed()&&currentSession.user.id===uid&&canVisit(item.section)){dialog.close();navigate(item.section);refresh();}}),button(item.read_at?'Отметить непрочитанным':'Прочитано',async()=>{if(await mark(uid,item.id,item.read_at?null:new Date().toISOString(),item.section))refresh();}));card.append(title,msg,time,actions);el('List').append(card);}
   if(el('Group').checked){for(const s of visible){const group=items.filter(i=>i.section===s);if(!group.length)continue;const h=document.createElement('h3');h.textContent=labels[s];el('List').append(h);group.forEach(render);}}else items.forEach(render);
  }catch(e){if(valid()&&dialog.open)el('Status').textContent='Ошибка загрузки: '+e.message;}
 }
 el('Bell').onclick=()=>{if(!allowed()||dialog.open)return;limit=30;el('Status').textContent='Загрузка…';dialog.showModal();refresh();};
 el('Close').onclick=()=>dialog.close();el('More').onclick=()=>{limit=Math.min(900,limit+30);refresh();};
 for(const id of ['Filter','Section','Group'])el(id).onchange=()=>{limit=30;el('List').replaceChildren();el('More').hidden=true;el('Status').textContent='Загрузка…';refresh();};
 el('All').onclick=async()=>{if(!allowed()||busy)return;if(await mark(currentSession.user.id,null,new Date().toISOString()))refresh();};
 document.addEventListener('household-access-change',()=>{reset();if(allowed())refresh();});window.notice293Refresh=refresh;reset();if(allowed())refresh();
})();
