(function(){
'use strict';
const A=window.__adm,U=window.PortfolioCredentials;
if(!A||!U)return;
const sb=A.sb,view={id:'credentials',title:'Credentials',icon:'download',order:65};
const sel='id,title,issuer,issued_on,verify_url,file_path,published';
let root,form,list,status,busy=false,refreshId=0;
const make=(tag,cls,text)=>A.el(tag,cls,text);
const note=(text,error=false)=>{status.classList.toggle('adm-error',error);status.textContent=text;};
const storage=()=>sb.storage.from(U.bucket);
function lock(on){busy=on;[...form.elements,...list.querySelectorAll('button')].forEach(node=>node.disabled=on);}
async function load(keepStatus=false){
  const id=++refreshId;list.replaceChildren();
  if(!keepStatus)note('Loading certificates…');
  try{
    const {data,error}=await sb.from('credentials').select(sel).order('created_at',{ascending:false});
    if(id!==refreshId)return;if(error)throw error;
    if(!keepStatus)note('');
    if(!data.length)list.append(make('p','','No credentials yet. Saved drafts stay private.'));
    for(const row of data){
      const card=make('article','credential-card'), b=make('button','btn btn--sm'+(row.published?'':' btn--solid'),row.published?'Unpublish':'Publish');
      b.type='button';b.setAttribute('aria-label',(row.published?'Unpublish: ':'Publish: ')+row.title);
      card.append(make('h3','',row.title),make('p','',row.issuer+' · '+(row.published?'Published':'Private draft')),b);
      b.disabled=busy;
      b.addEventListener('click',async()=>{
        if(busy)return;
        const publish=!row.published;
        const ok=await A.confirm({title:publish?'Publish this credential?':'Unpublish this credential?',body:publish?'Its details, issuer link and any uploaded file become public. Confirm the file contains only information you want visitors to download.':'Visitors will no longer see it or be able to start a new download.',ok:publish?'Publish':'Unpublish'});
        if(!ok||busy)return;lock(true);
        try{const {error}=await sb.from('credentials').update({published:publish}).eq('id',row.id).select('id').single();if(error)throw error;note(publish?'Credential published.':'Credential is private again.');await load(true);}
        catch{note('Could not change publication status. Please try again.',true);}
        finally{lock(false);}
      });
      list.append(card);
    }
  }catch(error){if(id===refreshId)note(error?.code==='PGRST205'||error?.code==='42P01'?'Credentials storage is not set up yet. Apply the credentials database migration first.':'Could not load credentials.',true);}
}
view.mount=(node)=>{
  root=node;root.innerHTML='<header class="adm-head"><h1>Credentials</h1><p>Add certificates to the About page. Drafts stay private until you publish.</p></header><form class="credential-form"><div class="adm-field"><label for="cred-title">Certificate title</label><input id="cred-title" required maxlength="140" name="credentialTitle"></div><div class="adm-field"><label for="cred-issuer">Issuer</label><input id="cred-issuer" required maxlength="100" name="issuer"></div><div class="adm-field"><label for="cred-date">Issue date (optional)</label><input id="cred-date" type="date" name="issuedOn"></div><div class="adm-field"><label for="cred-url">Issuer verification link (optional)</label><input id="cred-url" type="url" maxlength="1500" placeholder="https://" name="verify"></div><div class="adm-field"><label for="cred-file">Certificate file (optional)</label><input id="cred-file" type="file" name="certificate" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"><small>PDF, JPG, or PNG, up to 5 MB. Remove any private details before publishing.</small></div><button class="btn btn--solid" type="submit">Save private draft</button></form><p class="credential-status" role="status"></p><div class="credential-list" aria-label="Saved credentials"></div>';
  form=root.querySelector('form');list=root.querySelector('.credential-list');status=root.querySelector('[role="status"]');
  form.addEventListener('submit',async(e)=>{
    e.preventDefault();if(busy)return;
    const f=form.elements,title=f.credentialTitle.value.trim(),issuer=f.issuer.value.trim(),typed=f.verify.value.trim(),verify=U.issuerLink(typed),file=f.certificate.files[0],ext=U.fileExt(file);
    if(!title||!issuer){note('Enter a title and issuer.',true);return}
    if(typed&&!verify){note('Enter a valid HTTPS issuer link.',true);f.verify.focus();return}
    if(file&&!ext){note('Use a PDF, JPG, or PNG no larger than 5 MB.',true);f.certificate.focus();return}
    if(!file&&!verify){note('Add a certificate file or an issuer verification link.',true);return}
    let path=null, uploaded=false;
    lock(true);note('Saving private draft…');
    try{
      if(file){path=crypto.randomUUID()+'.'+ext;const {error}=await storage().upload(path,file,{contentType:file.type,upsert:false,cacheControl:'0'});if(error)throw error;uploaded=true;}
      const {error}=await sb.from('credentials').insert({title,issuer,issued_on:f.issuedOn.value||null,verify_url:verify,file_path:path,published:false});
      if(error)throw error;
      form.reset();note('Saved as a private draft. Nothing has been published.');await load(true);
    }catch{if(uploaded)try{await storage().remove([path]);}catch{}note('Could not save the draft. Your form entries are still here.',true);}
    finally{lock(false);}
  });
};
view.show=()=>{if(!busy)load();};
A.register(view);
})();