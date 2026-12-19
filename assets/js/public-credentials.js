(async function(){
'use strict';
const root=document.getElementById('credentials'), cfg=window.SITE_CONFIG, utils=window.PortfolioCredentials;
if(!root||!utils||!cfg?.supabaseUrl||!window.supabase)return;
const client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'portfolio-public-credentials'}});
const items=root.querySelector('.credential-list');
function el(tag,cls,label){const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n}
try{
  const {data,error}=await client.from('credentials').select('title,issuer,issued_on,verify_url,file_path').eq('published',true).order('issued_on',{ascending:false,nullsFirst:false}).limit(60);
  if(error||!data?.length)return;
  for(const row of data){
    const verify=utils.issuerLink(row.verify_url),download=typeof row.file_path==='string'&&/^[0-9a-f-]{36}\.(pdf|jpg|png)$/.test(row.file_path);
    if(!verify&&!download)continue;
    const card=el('article','credential-card');card.append(el('h3','',row.title));
    const issued=row.issued_on?new Date(row.issued_on+'T12:00:00Z').toLocaleDateString('en',{month:'short',year:'numeric',timeZone:'UTC'}):'';
    card.append(el('p','',row.issuer+(issued?' · '+issued:'')));
    const actions=el('div','credential-actions'), status=el('p','credential-status');status.setAttribute('role','status');
    if(download){const b=el('button','btn btn--sm btn--solid','Download certificate');b.type='button';b.setAttribute('aria-label','Download certificate: '+row.title);b.addEventListener('click',async()=>{b.disabled=true;status.textContent='Starting download…';try{await utils.saveDownload(client,row);status.textContent='Download started.'}catch{status.textContent='Download unavailable. Please try again.'}finally{b.disabled=false}});actions.append(b)}
    if(verify){const a=el('a','btn btn--sm','Verify with issuer');a.href=verify;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','Verify with issuer: '+row.title);actions.append(a)}
    card.append(actions,status);items.append(card);
  }
  root.hidden=!items.children.length;
}catch{/* Leave the section hidden if data is unavailable. */}
})();