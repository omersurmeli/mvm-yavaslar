'use strict';
(()=>{
  const $=id=>document.getElementById(id),{products,categories,brands}=window.MVM_DATA,paints=window.MVM_PAINTS,C=window.MVM_CATALOG,R=window.MVM_REQUEST,e=C.escapeHTML;
  const storage=()=>{try{return window.localStorage;}catch{return null;}};
  let rows=R.read(storage(),products),details=R.readMeta(storage()),selected=new URLSearchParams(location.search).get('urun')||'';
  const date=()=>new Intl.DateTimeFormat('tr-TR',{dateStyle:'medium'}).format(new Date());
  const status=msg=>{$('request-status').textContent=msg;};
  const saved=ok=>{$('request-storage').textContent=ok?'':'Tarayıcıda kalıcı kayıt mümkün değil. Sayfadan ayrılmadan önce listenizi kopyalayın veya indirin.';};
  function save(){saved(R.save(storage(),rows,products));}
  function saveDetails(){details=R.meta({project:$('request-project').value,note:$('request-note').value});saved(R.saveMeta(storage(),details));}
  $('request-project').value=details.project;$('request-note').value=details.note;
  $('request-category').innerHTML='<option value="Tümü">Tüm kategoriler</option>'+categories.map(c=>`<option value="${e(c.filter)}">${e(c.name)}</option>`).join('');
  function options(){
    const available=C.filter(products,paints,brands,{category:$('request-category').value,query:$('request-search').value,sort:'az'});
    $('request-product').innerHTML='<option value="">Ürün seçin</option>'+available.map(p=>`<option value="${e(p.id)}">${e(p.name)} · ${e(p.pack)}</option>`).join('');
    if(!available.some(p=>p.id===selected))selected='';
    $('request-product').value=selected;productInfo(available.length);
  }
  function productInfo(count){const p=products.find(p=>p.id===selected);$('request-add').disabled=!p;$('request-product-info').textContent=p?`${p.brand} · ${p.pack}${p.group?' · Model ve ölçüyü ürün notunda belirtin.':''}`:count===0?'Aramanızla eşleşen ürün bulunamadı.':'Ürün seçin ve talep adedini girin.';}
  $('request-search').addEventListener('input',options);$('request-category').addEventListener('change',options);
  $('request-product').addEventListener('change',()=>{selected=$('request-product').value;productInfo($('request-product').options.length-1);});
  $('request-add').addEventListener('click',()=>{const n=Number($('request-qty').value);if(!selected||!Number.isInteger(n)||n<1||n>999){status('1–999 arasında tam sayı girin.');$('request-qty').focus();return;}if(n+(rows.find(r=>r.id===selected)?.quantity||0)>999){status('Bir ürün için en fazla 999 adet talep edilebilir.');return;}rows=R.add(rows,selected,n,products);save();render();status(products.find(p=>p.id===selected).name+' listeye eklendi.');$('request-qty').value='1';});
  function render(){
    $('request-rows').innerHTML=R.lines(rows,products).map(({product:p,quantity,note})=>`<article class="request-row"><img src="/assets/${e(p.image)}" width="64" height="64" alt="" loading="lazy"><div><h3><a href="${e(p.url)}">${e(p.name)}</a></h3><p class="request-muted">${e(p.pack)} · ${e(p.brand)}</p></div><label>Adet<input type="number" inputmode="numeric" min="1" max="999" value="${quantity}" aria-label="${e(p.name)} adet" data-qty="${e(p.id)}"></label><button type="button" class="request-remove" data-remove="${e(p.id)}" aria-label="${e(p.name)} ürününü kaldır">Kaldır ×</button><label class="request-row-note">Ürün notu<input type="text" maxlength="200" value="${e(note)}" data-note="${e(p.id)}" aria-label="${e(p.name)} ürün notu" placeholder="Renk, ölçü, model…"></label></article>`).join('');updateSummary();
  }
  function updateSummary(){const s=R.summary(rows);$('request-lines').textContent=s.lines;$('request-total').textContent=s.quantity;$('request-empty').hidden=!!s.lines;for(const id of ['request-clear','request-copy','request-csv','request-print'])$(id).disabled=!s.lines;$('request-copy-fallback').hidden=true;}
  $('request-rows').addEventListener('input',event=>{const id=event.target.dataset.note;if(!id)return;const r=rows.find(r=>r.id===id);if(r){r.note=event.target.value.slice(0,200);save();}});
  $('request-rows').addEventListener('change',event=>{const id=event.target.dataset.qty;if(!id)return;const row=rows.find(r=>r.id===id);if(!row)return;row.quantity=R.quantity(event.target.value);event.target.value=row.quantity;save();updateSummary();});
  $('request-rows').addEventListener('click',event=>{const b=event.target.closest('[data-remove]');if(!b)return;rows=rows.filter(r=>r.id!==b.dataset.remove);save();render();status('Ürün listeden kaldırıldı.');$('request-product').focus();});
  for(const id of ['request-project','request-note'])$(id).addEventListener('input',saveDetails);
  $('request-clear').addEventListener('click',()=>{if(!window.confirm('Listedeki tüm ürünler ve proje notları temizlensin mi?'))return;rows=[];$('request-project').value='';$('request-note').value='';save();saveDetails();render();status('Liste temizlendi.');$('request-product').focus();});
  $('request-copy').addEventListener('click',async()=>{if(!rows.length)return;const text=R.text(rows,products,details,date());try{await navigator.clipboard.writeText(text);status('Talep metni kopyalandı.');}catch{$('request-copy-fallback').hidden=false;$('request-copy-text').value=text;$('request-copy-text').focus();$('request-copy-text').select();status('Metni seçerek kopyalayabilirsiniz.');}});
  $('request-csv').addEventListener('click',()=>{if(!rows.length)return;const blob=new Blob([R.csv(rows,products,details,date())],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='MVM-Yavaslar-Fiyat-Talep.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status('CSV indirme başlatıldı.');});
  function preparePrint(){const s=R.summary(rows);$('print-date').textContent=date();$('print-project').textContent=details.project?'Proje: '+details.project:'';$('print-note').textContent=details.note?'Genel not: '+details.note:'';$('print-total').textContent=s.lines+' kalem / toplam '+s.quantity+' adet';$('print-rows').innerHTML=R.lines(rows,products).map(({product:p,quantity,note})=>`<tr><td>${e(p.name)}</td><td>${e(p.pack)}</td><td>${quantity}</td><td>${e(note)}</td></tr>`).join('');}
  $('request-print').addEventListener('click',()=>{if(rows.length){preparePrint();window.print();}});
  window.addEventListener('beforeprint',preparePrint);
  window.addEventListener('storage',event=>{if(event.key===R.storageKey){rows=R.read(storage(),products);render();}if(event.key===R.metaKey){details=R.readMeta(storage());$('request-project').value=details.project;$('request-note').value=details.note;}});
  options();render();
})();
