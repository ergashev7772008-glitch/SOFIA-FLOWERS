import {list,del,head} from '@vercel/blob';
import {handleUpload} from '@vercel/blob/client';
import type {Express,RequestHandler} from 'express';
import {requireAdmin} from './admin.ts';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';

const prefix='shop/stories/';
const day=86400000;
const mime:Record<string,string>={jpg:'image/jpeg',png:'image/png',webp:'image/webp',mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm'};
const valid=(path:string)=>/^shop\/stories\/[a-f0-9-]{36}\.(jpg|png|webp|mp4|mov|webm)$/.test(path);
const safe=(fn:RequestHandler):RequestHandler=>(req,res,next)=>{
  res.set('Cache-Control','private, no-store');
  Promise.resolve(fn(req,res,next)).catch(next);
};
export function storyRoutes(app:Express){
  app.post('/api/admin/story-token',requireAdmin,safe(async(req,res)=>{
    if(req.body?.type!=='blob.generate-client-token'){res.sendStatus(400);return;}
    const result=await handleUpload({
      request:req,body:req.body,
      onBeforeGenerateToken:async path=>{
        if(!valid(path))throw Error('Invalid story');
        return {allowedContentTypes:[mime[path.split('.').pop()!]],maximumSizeInBytes:50*1024*1024,
          addRandomSuffix:false,validUntil:Date.now()+15*60000};
      }
    });
    res.json(result);
  }));
  app.get('/api/stories',safe(async(_req,res)=>{
    if(!process.env.BLOB_READ_WRITE_TOKEN){res.json([]);return;}
    const {blobs}=await list({prefix,limit:1000});
    const cutoff=Date.now()-day;
    const rows=blobs.filter(b=>valid(b.pathname));
    const expired=rows.filter(b=>b.uploadedAt.getTime()<=cutoff);
    if(expired.length)await del(expired.map(b=>b.url)).catch(()=>{});
    res.json(rows.filter(b=>b.uploadedAt.getTime()>cutoff)
      .sort((a,b)=>a.uploadedAt.getTime()-b.uploadedAt.getTime())
      .map(b=>({id:b.pathname.slice(prefix.length),created:b.uploadedAt.getTime(),
        video:mime[b.pathname.split('.').pop()!].startsWith('video/')})));
  }));
  app.delete('/api/admin/stories/:id',requireAdmin,safe(async(req,res)=>{
    const path=prefix+req.params.id;
    if(!valid(path)){res.sendStatus(400);return;}
    await del(path);res.sendStatus(204);
  }));
  app.get('/api/stories/:id',safe(async(req,res)=>{
    const path=prefix+req.params.id;
    if(!valid(path)){res.sendStatus(404);return;}
    const info=await head(path);
    if(info.uploadedAt.getTime()+day<=Date.now()){res.sendStatus(410);return;}
    const headers=new Headers({Authorization:'Bearer '+process.env.BLOB_READ_WRITE_TOKEN});
    const range=req.get('Range');
    if(range && /^bytes=\d*-\d*$/.test(range))headers.set('Range',range);
    const file=await fetch(info.url,{headers,redirect:'error',cache:'no-store'});
    if(!file.ok||!file.body){res.sendStatus(file.status);return;}
    res.status(file.status).set({'Content-Type':mime[path.split('.').pop()!],'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'});
    for(const name of ['content-length','content-range']){
      const value=file.headers.get(name);
      if(value)res.set(name,value);
    }
    if(req.method==='HEAD'){await file.body.cancel();res.end();return;}
    await pipeline(Readable.fromWeb(file.body as any),res).catch(()=>res.destroy());
  }));
}
