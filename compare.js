'use strict';
(()=>{
  const $=id=>document.getElementById(id),{products,categories}=window.MVM_DATA,paints=window.MVM_PAINTS,C=window.MVM_CATALOG,e=C.escapeHTML;
  const storage=()=>{try{return window.localStorage;}catch{return null;}};
  const params=new URLSearchParams(location.search),explicit=params.get('urunler'),single=params.get('urun');
  let ids=C.readComparison(storage(),products);
  if(explicit!==null)ids=C.validSelection(explicit.split(','),products);
  else if(single&&products.some(p=>p.id===single))ids=C.validSelection([single,...ids],products);
  let activeCategory=products.find(p=>p.id===ids[0])?.category||categories[0].filter;
  let message='';
  $('compare-category').innerHTML=categories.map(c=>`<option value="${e(c.filter)}">${e(c.name)}</option>`).join('');
  const selectors=[1,2,3].map(n=>$('compare-product-'+n));
  function setSelection(newIds){
    ids=C.saveComparison(storage(),newIds,products);
    if(ids.length)activeCategory=products.find(p=>p.id===ids[0]).category;
    const url=C.compareURL(ids);
    if(location.pathname+location.search!==url)history.replaceState(null,'',url);
  }
  function render(){
    $('compare-category').value=activeCategory;
    const eligible=products.filter(p=>p.category===activeCategory).slice().sort((a,b)=>a.name.localeCompare(b.name,'tr'));
    selectors.forEach((select,index)=>{
      const current=ids[index]||'';
      select.innerHTML='<option value="">Ürün seçin</option>'+eligible.map(p=>`<option value="${e(p.id)}"${ids.includes(p.id)&&p.id!==current?' disabled':''}>${e(p.name)} · ${e(p.pack)}</option>`).join('');
      select.value=current;
      select.disabled=index>ids.length;
    });
    const chosen=ids.map(id=>products.find(p=>p.id===id));
    $('compare-status').textContent=message||(ids.length?ids.length+' / 3 ürün seçildi.':'Henüz ürün seçilmedi.');
    $('compare-reset').disabled=!ids.length;
    $('compare-share').disabled=ids.length<2;
    $('compare-share-fallback').hidden=true;
    $('compare-empty').hidden=ids.length>=2;
    $('compare-table-wrap').hidden=ids.length<2;
    $('compare-tip').hidden=ids.length<2;
    if(ids.length<2){$('compare-empty').querySelector('p').textContent=ids.length?'İkinci ürünü seçerek '+chosen[0].name+' ile karşılaştırın.':'Karşılaştırmaya başlamak için iki ürün seçin.';$('compare-table').replaceChildren();return;}
    const specs=chosen.map(p=>C.spec(p,paints));
    const mixed=new Set(specs.map(s=>s.family)).size>1;
    $('compare-tip').textContent=(mixed?'Seçilen ürünler farklı alt kategorilerde; birbirinin muadili olmayabilir. ':'')+(ids.length===3?'Üç ürün seçildi.':'İki ürün seçildi.')+' Küçük ekranlarda tabloyu yatay kaydırabilirsiniz.';
    const row=(label,values)=>'<tr><th scope="row">'+e(label)+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
    const textRow=(label,values)=>row(label,values.map(e));
    const head=chosen.map((p,i)=>`<th scope="col"><article class="compare-product"><img src="/assets/${e(p.image)}" alt="${e(p.reference||p.group?'Temsili kategori görseli':p.name)}" width="180" height="130"><span class="compare-image-note">${p.reference||p.group?'Temsili kategori görseli':'Katalog görseli'}</span><a class="compare-name" href="${e(p.url)}">${e(p.name)}</a><button type="button" class="compare-remove" data-compare-remove="${e(p.id)}" aria-label="${e(p.name)} ürününü karşılaştırmadan çıkar">Kaldır ×</button></article></th>`).join('');
    const details=chosen.map(p=>'<ul>'+p.facts.map(f=>'<li>'+e(f)+'</li>').join('')+'</ul>');
    const actions=chosen.map(p=>`<a class="cat-link" href="${e(p.url)}">Ürün detayları →</a><br><a class="cat-link" href="/teklif/?urun=${encodeURIComponent(p.id)}">Fiyat talebi hazırla →</a>`+(p.paint?`<br><a class="cat-link" href="/?boya=${encodeURIComponent(p.paint)}#boya-hesaplayici">Miktar hesapla →</a><br><a class="cat-link" href="${e(p.source)}">Üretici bilgisi ↗</a>`:''));
    $('compare-table').innerHTML='<thead><tr><th scope="col">Özellik</th>'+head+'</tr></thead><tbody>'+textRow('Marka',chosen.map(p=>p.brand))+textRow('Alt kategori / kullanım',specs.map(s=>s.family))+textRow('Katalog ambalajı',specs.map(s=>s.pack))+textRow('Ambalaj seçenekleri',specs.map(s=>s.packages))+(chosen.some(p=>p.paint)?textRow('Yaklaşık kaplama',specs.map(s=>s.coverage)):'')+row('Ürün bilgileri',details)+textRow('Katalog bilgisi',specs.map(s=>s.status))+row('İncele',actions)+'</tbody>';
  }
  $('compare-category').addEventListener('change',()=>{activeCategory=$('compare-category').value;message=ids.length?'Kategori değişti; önceki seçimler temizlendi.':'';setSelection([]);render();});
  selectors.forEach((select,index)=>select.addEventListener('change',()=>{const next=ids.slice();if(select.value)next[index]=select.value;else next.splice(index,1);message='';setSelection(next);render();}));
  $('compare-reset').addEventListener('click',()=>{message='Seçimler temizlendi.';setSelection([]);render();});
  $('compare-table').addEventListener('click',event=>{const button=event.target.closest('[data-compare-remove]');if(!button)return;message='Ürün karşılaştırmadan çıkarıldı.';setSelection(ids.filter(id=>id!==button.dataset.compareRemove));render();selectors[Math.min(ids.length,2)].focus();});
  $('compare-share').addEventListener('click',async()=>{if(ids.length<2)return;const url=location.origin+C.compareURL(ids);try{await navigator.clipboard.writeText(url);$('compare-status').textContent='Karşılaştırma bağlantısı kopyalandı.';}catch{$('compare-share-fallback').hidden=false;$('compare-share-text').value=url;$('compare-share-text').focus();$('compare-share-text').select();$('compare-status').textContent='Bağlantıyı seçerek kopyalayabilirsiniz.';}});
  setSelection(ids);render();
})();
