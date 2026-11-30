/* v2.9.8: read-only administrative logical export. */
const backup298Tables = ['profiles','treasury_transactions','treasury_requests','storage_items','storage_transactions','storage_requests','storage_craft_batches','storage_manual_batch_tokens_2763','guild_property','guild_cart_loans','guild_shop','guild_shop_history','market_ads','market_ad_items','market_deals_v2823','market_reactions_v2822','work_tasks','work_reports','guild_events','guild_event_attendees','guild_documents','guild_chronicle','guild_decrees','guild_decree_officers','guild_rank_descriptions','guild_award_types','guild_award_grants','guild_map_markers','guild_map_routes','guild_gallery','guild_admin_audit'];
async function backup298Hash(payload){
 if(!globalThis.crypto?.subtle) throw Error('Для проверки SHA-256 требуется HTTPS.');
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload))),x=>x.toString(16).padStart(2,'0')).join('');
}
function backup298Validate(data){
 if(!data||![1,2].includes(data.schema_version)||!Number.isFinite(Date.parse(data.created_at))||!data.tables||Array.isArray(data.tables)||typeof data.tables!=='object'||!Array.isArray(data.missing_tables))throw Error('Неверный формат данных.');
 const names=Object.keys(data.tables), missing=data.missing_tables;
 const expected=data.schema_version===1?backup298Tables.filter(n=>n!=='market_ad_items'):backup298Tables;
 if(new Set([...names,...missing]).size!==expected.length||names.length+missing.length!==expected.length||[...names,...missing].some(n=>!expected.includes(n)))throw Error('Неверный перечень таблиц.');
 for(const n of names)if(!Array.isArray(data.tables[n])||data.tables[n].some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('Неверные записи: '+n);
 return data;
}
function adminBackup298(panel){
 const uid=currentSession?.user?.id;
 const active=()=>panel.isConnected&&currentSession?.user?.id===uid&&adminTab==='backup'&&!adminPanel.hidden;
 const status=element('p','members-message','');status.setAttribute('role','status');
 const summary=element('div','backup298-summary');
 const download=element('button','primary-button','Скачать резервную копию JSON');download.type='button';
 const verify=element('input');verify.type='file';verify.accept='.json,application/json';verify.setAttribute('aria-label','Выберите резервную копию для проверки');
 const actions=element('div','backup298-actions');actions.append(download);
 panel.append(element('h2','','Резервное копирование'),element('p','','Логический экспорт записей братства. Файл содержит внутренние данные: храните его в защищённом месте. Изображения, аккаунты Discord, личные данные калькулятора, прошения, уведомления и голосования не копируются.'),actions,status,element('h3','','Проверить существующую копию'),verify,summary);
 function report(data){summary.replaceChildren();summary.append(element('p','','Дата копии: '+new Date(data.created_at).toLocaleString('ru-RU')));const list=element('div','backup298-grid');for(const [name,rows] of Object.entries(data.tables))list.append(element('span','',name+': '+rows.length));summary.append(list);if(data.schema_version===1)summary.append(element('p','members-message','Старая копия: позиции рынка не включены.'));if(data.missing_tables.length)summary.append(element('p','members-message','Отсутствующие таблицы: '+data.missing_tables.join(', ')));}
 download.onclick=async()=>{if(!active()||!confirm('Скачать внутренние данные братства на это устройство?'))return;download.disabled=true;verify.disabled=true;summary.replaceChildren();status.textContent='Создаём копию…';try{const {data,error}=await supabaseClient.rpc('guild_backup_export_v299');if(error)throw error;if(!active())return;backup298Validate(data);const payload=JSON.stringify(data);const sha256=await backup298Hash(payload);if(!active())return;const file=new Blob([JSON.stringify({format:'st-joseph-backup',sha256,payload})],{type:'application/json'});const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download='brotherhood-backup-'+data.created_at.replace(/[^0-9T]/g,'-')+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);report(data);status.textContent=data.missing_tables.length?'Копия создана с пропусками.':'Копия создана. SHA-256 рассчитан.';}catch(e){if(active())status.textContent='Ошибка экспорта: '+e.message;}finally{download.disabled=false;verify.disabled=false;}};
 verify.onchange=async()=>{const file=verify.files?.[0];if(!file||!active())return;download.disabled=true;verify.disabled=true;summary.replaceChildren();status.textContent='Проверяем файл…';try{const envelope=JSON.parse(await file.text());if(envelope.format!=='st-joseph-backup'||typeof envelope.payload!=='string'||! /^[a-f0-9]{64}$/.test(envelope.sha256))throw Error('Неверный формат файла.');if(await backup298Hash(envelope.payload)!==envelope.sha256)throw Error('Контрольная сумма не совпадает.');const data=backup298Validate(JSON.parse(envelope.payload));if(!active())return;report(data);status.textContent='Контрольная сумма и структура совпадают. '+(data.missing_tables.length?'Есть пропущенные таблицы.':'');}catch(e){if(active())status.textContent='Проверка не пройдена: '+e.message;}finally{verify.value='';verify.disabled=false;download.disabled=false;}};
}
