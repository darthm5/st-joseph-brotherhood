(()=>{
 const $=id=>document.getElementById(id), dialog=$('globalSearchDialog'),input=$('globalSearchInput'),results=$('globalSearchResults'),status=$('globalSearchStatus'),button=$('globalSearchOpen');
 const allowed=()=>!!currentSession?.user&&['approved','admin'].includes(accessState.mode);
 let seq=0,timer,recipeIndex;
 const scope=()=>[currentSession?.user?.id,accessSequence,accessState.mode,accessState.rank].join('|');
 const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
 const normalize=s=>String(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е');
 const matches=(q,...values)=>normalize(values.join(' ')).includes(normalize(q));
 // Read through the existing authenticated client: RLS remains authoritative.
 async function query(table,columns,fields,q,sort='id',extra=x=>x){
  const pattern='%'+q.replace(/[\\%_]/g,'\\$&')+'%';
  const rows=await Promise.all(fields.map(f=>extra(supabaseClient.from(table).select(columns).ilike(f,pattern)).order(sort).limit(12)));
  for(const r of rows)if(r.error)throw r.error;
  return [...new Map(rows.flatMap(r=>r.data||[]).map(r=>[r.id??r.item_id,r])).values()].slice(0,12);
 }
 const item=(page,title,detail,go)=>({page,title,detail,go});
 async function openPage(page,sub,action){const before=scope();if(!allowed()||!canVisit(page))return;await navigate(page,sub);if(before!==scope()||!canVisit(page)||readRoute().page!==page)return;await action();}
 function missing(){showToast('Запись больше недоступна или не загружена.');}
 function filter(id,value){const el=$(id);if(el){el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));}}
 async function recipeOpen(r){await openPage('crafts','calculator',async()=>{const before=scope();await window.craftReady2972?.();if(before!==scope()||readRoute().page!=='crafts'||!window.craftOpenRecipes2972)return missing();window.craftOpenRecipes2972();const root=$('craftEmbedded');root.querySelector(`#secs button[data-s="${CSS.escape(r.s)}"]`)?.click();const fav=$('craftFavoritesOnly');if(fav?.getAttribute('aria-pressed')==='true')fav.click();filter('q',r.n);const row=[...root.querySelectorAll('tr[data-tip]')].find(x=>x.dataset.tip===r.id);if(row){row.querySelector('[data-recipe-detail]')?.click();row.scrollIntoView({block:'center'});}else missing();});}
 async function search(){
  const token=++seq,session=scope(),q=input.value.trim();results.replaceChildren();if(!allowed()||q.length<2){status.textContent='Введите не менее двух символов.';return;}status.textContent='Поиск…';
  const groups=[];const add=(label,page,fn)=>{if(canVisit(page))groups.push({label,page,fn});};
  add('Участники','members',async()=>{const rows=await query('profiles','id,character_first_name,character_last_name',['character_first_name','character_last_name'],q,'id',x=>x.eq('membership_status','approved'));return rows.filter(r=>r.character_first_name&&r.character_last_name).map(r=>item('members',r.character_first_name+' '+r.character_last_name,'Личная грамота',()=>openPage('members','',()=>{const p=membersCache.find(x=>x.id===r.id);p?openMember(p):missing();})));});
  add('Рецепты','crafts',async()=>{if(!recipeIndex){const r=await fetch('crafting/search-index.json?v=2972');if(!r.ok)throw Error('index');recipeIndex=await r.json();}return recipeIndex.filter(r=>matches(q,r.n,r.en)).slice(0,12).map(r=>item('crafts',r.n,'Уровень '+r.l,()=>recipeOpen(r)));});
  add('Кладовая','storehouse',async()=>{const rows=await query('storage_items','id,name,section,category',['name'],q,'id');return rows.filter(r=>!marketOnlyItem(r)).map(r=>item('storehouse',r.name,r.category,()=>openPage('storehouse','',()=>{const x=storeItems.find(i=>i.id===r.id);if(!x)return missing();storeOpenPanel(null,false);storeSetSection(storeIsBlank(x.name)?'materials':x.section||'materials');$('storeOnlyAvailable').checked=false;filter('storeSearch',x.name);renderStoreCatalog();})));});
  add('Рынок','market',async()=>{const rows=await query('market_ad_items','id,item_name,market_ads!inner(id,title,status)',['item_name'],q,'id',x=>x.eq('market_ads.status','active').eq('closed_v2822',false));return rows.map(r=>item('market',r.item_name,r.market_ads?.title||'Объявление',()=>openPage('market','trade',()=>{const e=marketEntries().find(x=>x.it.id===r.id&&marketActive(x));e?marketDetail(e):missing();})));});
  add('Лавка','market',async()=>{const rows=await query('guild_shop','item_id,item_name,price',['item_name'],q,'item_id');return rows.map(r=>item('market',r.item_name,r.price+' гр.',()=>openPage('market','shop',()=>{$('shopCraft').value='all';filter('shopSearch',r.item_name);shopRender();})));});
  add('Поручения','work',async()=>{const rows=await query('work_tasks','id,title,status',['title','description'],q);return rows.map(r=>item('work',r.title,'Поручение',()=>openPage('work','',()=>{const t=workTasks.find(x=>x.id===r.id);if(!t)return missing();const d=$('work283Detail'),body=$('work283DetailBody');body.replaceChildren();workAction(body,'×',()=>d.close()).classList.add('work283-close');workDetailCard(body,t,['completed','cancelled'].includes(t.status)?'archive':t.assigned_to===currentSession?.user?.id?'mine':'board');for(const b of body.querySelectorAll('.treasury-actions button'))b.addEventListener('click',()=>d.close(),{capture:true});d.showModal();})));});
  add('Библиотека','info',async()=>{const rows=await query('guild_documents','id,title,category',['title','summary'],q);return rows.map(r=>item('info',r.title,'Публикация',()=>openPage('info','',()=>{if(!libDocuments.some(x=>x.id===r.id))return missing();libOpenCategory(r.category);libRead(r.id);})));});
  add('Календарь','calendar',async()=>{const rows=await query('guild_events','id,title,location',['title','location'],q);return rows.map(r=>item('calendar',r.title,r.location||'Событие',()=>openPage('calendar','',()=>{const e=calEvents.find(x=>x.id===r.id);e?calDetail(e):missing();})));});
  add('Летопись','chronicle',async()=>{const rows=await query('guild_chronicle','id,title',['title','summary'],q);return rows.map(r=>item('chronicle',r.title,'Запись летописи',()=>openPage('chronicle','',()=>{chronRecords.some(x=>x.id===r.id)?chronRead(r.id):missing();})));});
  const settled=await Promise.allSettled(groups.map(g=>g.fn()));if(token!==seq||session!==scope()||!dialog.open||!allowed())return;
  let count=0,errors=0;settled.forEach((r,i)=>{if(r.status==='rejected'){errors++;return;}if(!canVisit(groups[i].page)||!r.value.length)return;count+=r.value.length;const section=node('section','');section.append(node('h3',groups[i].label));for(const entry of r.value){const b=node('button','');b.type='button';b.className='gs-result';b.append(node('strong',entry.title),node('small',entry.detail||''));b.onclick=async()=>{if(session!==scope()||!allowed()||!canVisit(entry.page))return;dialog.close();try{await entry.go();}catch(e){showToast('Не удалось открыть результат.');}};section.append(b);}results.append(section);});status.textContent=(count?'Найдено: '+count:'Ничего не найдено')+(errors?' · Не удалось проверить разделов: '+errors:'')+' · До 12 результатов на раздел';
 }
 function reset(){seq++;clearTimeout(timer);results.replaceChildren();input.value='';status.textContent='Введите не менее двух символов.';if(dialog.open)dialog.close();button.hidden=!allowed();}
 function open(){if(!allowed())return;if(!dialog.open)dialog.showModal();input.focus();}
 button.onclick=open;$('globalSearchClose').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{seq++;clearTimeout(timer);results.replaceChildren();input.value='';status.textContent='Введите не менее двух символов.';});input.oninput=()=>{seq++;clearTimeout(timer);results.replaceChildren();status.textContent='';timer=setTimeout(search,350);};
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&allowed()){e.preventDefault();open();}});document.addEventListener('household-access-change',reset);reset();
})();
