(function(root){
'use strict';
const types={'application/pdf':'pdf','image/png':'png','image/jpeg':'jpg'},bucket='portfolio-credentials';
function issuerLink(value){const s=String(value||'').trim();if(!s)return null;if(s.length>1500||/\s/.test(s))return null;try{const u=new URL(s);return u.protocol==='https:'&&u.hostname&&!u.username&&!u.password?u.href:null}catch{return null}}
function fileExt(file){return file&&file.size>0&&file.size<=5242880&&Object.hasOwn(types,file.type)?types[file.type]:null}
function filename(title,path){const slug=String(title).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'certificate';return slug+'.'+String(path).split('.').pop()}
async function saveDownload(client,row){const {data,error}=await client.storage.from(bucket).download(row.file_path);if(error||!data)throw new Error('Download unavailable');const u=URL.createObjectURL(data),a=document.createElement('a');a.href=u;a.download=filename(row.title,row.file_path);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),10000)}
root.PortfolioCredentials=Object.freeze({issuerLink,fileExt,filename,bucket,saveDownload});
})(globalThis);