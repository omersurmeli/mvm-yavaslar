'use strict';
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.MVM_CATALOG=api;
})(typeof window==='undefined'?globalThis:window,()=>{
  const normalize=value=>String(value??'').toLocaleLowerCase('tr-TR').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const familyLabels={dyoflex:'Çatı yalıtımı','isonem-l':'Su yalıtımı',jelbeton:'Zemin kaplaması',batarya:'Musluk ve batarya','el-aletleri':'El aletleri ve ölçüm',elektrik:'Priz, anahtar ve kablo','boya-yardimci':'Boya yardımcıları',boru:'Boru ve bağlantı parçaları',kimyasal:'Yapı kimyasalları',sarjli:'Elektrikli el aletleri',bahce:'Bahçe ve sulama'};
  const paintFor=(p,paints)=>paints.find(item=>item.id===p.paint);
  const family=(p,paints)=>paintFor(p,paints)?.category||familyLabels[p.id]||p.category;
  const matchesBrand=(p,brand,brands)=>!brand||p.brand.split('·').some(name=>normalize(name)===normalize(brands.find(b=>b[3]===brand)?.[0]||''));
  function filter(products,paints,brands,{category='Tümü',subcategory='',brand='',query='',sort='featured'}={}){
    const tokens=normalize(query).split(/\s+/).filter(Boolean);
    const visible=products.filter(p=>{
      if(category!=='Tümü'&&p.category!==category)return false;
      if(subcategory&&family(p,paints)!==subcategory)return false;
      if(!matchesBrand(p,brand,brands))return false;
      const text=normalize([p.name,p.brand,p.desc,p.pack,p.category,family(p,paints),...(p.facts||[])].join(' '));
      return tokens.every(token=>text.includes(token));
    });
    if(sort==='az'||sort==='za')visible.sort((a,b)=>a.name.localeCompare(b.name,'tr')*(sort==='az'?1:-1));
    return visible;
  }
  function validSelection(ids,products){
    if(!Array.isArray(ids))return [];
    const selected=[];
    for(const id of ids){
      const p=products.find(p=>p.id===id);
      if(!p||selected.includes(id))continue;
      if(selected.length&&products.find(p=>p.id===selected[0]).category!==p.category)continue;
      selected.push(id);
      if(selected.length===3)break;
    }
    return selected;
  }
  function toggleSelection(ids,id,products){
    const current=validSelection(ids,products);
    if(current.includes(id))return {ids:current.filter(x=>x!==id),ok:true};
    const p=products.find(p=>p.id===id);
    if(!p)return {ids:current,ok:false,message:'Ürün bulunamadı.'};
    if(current.length>=3)return {ids:current,ok:false,message:'En fazla 3 ürün karşılaştırabilirsiniz. Önce bir ürünü çıkarın.'};
    if(current.length&&products.find(p=>p.id===current[0]).category!==p.category)return {ids:current,ok:false,message:'Aynı ana kategoriden ürün seçin veya karşılaştırma listesini temizleyin.'};
    return {ids:[...current,id],ok:true};
  }
  const storageKey='mvm-compare-v1';
  function readComparison(storage,products){
    try{return validSelection(JSON.parse(storage.getItem(storageKey)||'[]'),products);}catch{return [];}
  }
  function saveComparison(storage,ids,products){
    const result=validSelection(ids,products);
    try{storage.setItem(storageKey,JSON.stringify(result));}catch{}
    return result;
  }
  function compareURL(ids){
    return '/karsilastir/'+(ids.length?'?urunler='+encodeURIComponent(ids.join(',')):'');
  }
  const format=value=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(value);
  function coverage(p,paints){
    const x=paintFor(p,paints);
    if(!x)return 'Teknik kaplama verisi yok';
    const range=v=>v.map(format).join('–')+' m²/'+x.unit;
    return range(x.coverage)+' ('+(x.baseCoats===2?'2 kat':'1 kat')+')'+(x.alternate?' · Diğer astarla '+range(x.alternate):'');
  }
  function spec(p,paints){
    const x=paintFor(p,paints);
    return {family:family(p,paints),pack:p.pack,packages:x?x.packs.map(format).join(' / ')+' '+x.unit:p.group?'Ürün grubuna göre değişir':p.pack,coverage:coverage(p,paints),status:p.reference?'Üretici seçeneği · stok teyidi gerekir':p.group?'Ürün grubu · model ve stok teyidi gerekir':'Ürün kaydı · stok teyidi gerekir'};
  }
  return {normalize,escapeHTML,paintFor,family,matchesBrand,filter,validSelection,toggleSelection,storageKey,readComparison,saveComparison,compareURL,spec,coverage};
});
