'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MVM_REQUEST=api;})(typeof window==='object'?window:globalThis,function(){
  const storageKey='mvm-request-list-v2',metaKey='mvm-request-meta-v1',limit=999;
  const clean=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
  const quantity=v=>Math.max(1,Math.min(limit,Math.round(Number(v)||1)));
  function normalize(rows,products){
    if(!Array.isArray(rows))return [];
    const result=[],known=new Set(products.map(p=>p.id));
    for(const row of rows){
      if(!row||!known.has(row.id)||!Number.isInteger(row.quantity)||row.quantity<1||row.quantity>limit)continue;
      const prev=result.find(r=>r.id===row.id);
      if(prev){prev.quantity=Math.min(limit,prev.quantity+row.quantity);if(!prev.note)prev.note=clean(row.note,200);}
      else result.push({id:row.id,quantity:row.quantity,note:clean(row.note,200)});
    }return result;
  }
  function read(s,products){try{return normalize(JSON.parse(s?.getItem(storageKey)||'[]'),products);}catch{return [];}}
  function save(s,rows,products){const data=normalize(rows,products);try{if(!s)return false;s.setItem(storageKey,JSON.stringify(data));return true;}catch{return false;}}
  function meta(data){return {project:clean(data?.project,100),note:clean(data?.note,700)};}
  function readMeta(s){try{return meta(JSON.parse(s?.getItem(metaKey)||'{}'));}catch{return meta();}}
  function saveMeta(s,data){try{if(!s)return false;s.setItem(metaKey,JSON.stringify(meta(data)));return true;}catch{return false;}}
  function add(rows,id,n,products){const next=normalize(rows,products);if(!products.some(p=>p.id===id))return next;const row=next.find(r=>r.id===id);if(row)row.quantity=Math.min(limit,row.quantity+quantity(n));else next.push({id,quantity:quantity(n),note:''});return next;}
  function summary(rows){return {lines:rows.length,quantity:rows.reduce((n,r)=>n+r.quantity,0)};}
  function lines(rows,products){return normalize(rows,products).map(r=>({...r,product:products.find(p=>p.id===r.id)}));}
  function text(rows,products,details,date){
    const data=meta(details),entries=lines(rows,products),s=summary(entries);
    return ['MVM Yavaşlar – Fiyat talep listesi',date?'Tarih: '+date:'',data.project?'Proje: '+data.project:'','',...entries.map((r,i)=>`${i+1}. ${r.product.name} | ${r.product.pack} | ${r.quantity} adet${r.note?' | '+r.note:''}`),'',s.lines+' kalem / toplam '+s.quantity+' adet',data.note?'Genel not: '+data.note:'','Bu belge fiyat teklifi veya sipariş değildir. Güncel fiyat, stok ve ambalaj mağazadan teyit edilir.','Mağaza: 0242 227 25 75'].filter((v,i)=>v||i===3).join('\n');
  }
  // Neutralize spreadsheet formulas, escape quotes and use a Turkish-friendly delimiter.
  function cell(value){let v=String(value??'').replace(/[\r\n\t]+/g,' ');if(/^\s*[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';}
  function csv(rows,products,details,date){const data=meta(details);const records=[['Sıra','Ürün / ürün grubu','Marka','Katalog ambalajı','Talep adedi','Ürün notu','Proje','Genel not','Tarih','Belge türü'],...lines(rows,products).map((r,i)=>[i+1,r.product.name,r.product.brand,r.product.pack,r.quantity,r.note,data.project,data.note,date||'','Fiyat talebi - sipariş değildir'])];return '\uFEFF'+records.map(r=>r.map(cell).join(';')).join('\r\n');}
  return {storageKey,metaKey,limit,normalize,read,save,quantity,meta,readMeta,saveMeta,add,summary,lines,text,csv,cell};
});
