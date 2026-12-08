const ALLOWED_ORIGINS=new Set(["https://kingnathz21.github.io","https://headless-pscorxrsffp-nmorris210509-140d.wix-site-host.com"]);
const ADMIN_UID="E74UwZ3YJBRwCcYHipBWBdpaXT43";
const FIREBASE_PROJECT_ID="rflofficial";
function response(data,status,origin){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, PATCH, DELETE, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Vary":"Origin","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY"}});}
function decodePart(v){const s=v.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(s.padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0));}
let keysPromise;
async function verifyAdmin(request){
 const token=(request.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");if(!token)throw new Error("Please sign in with your email and password.");
 const p=token.split(".");if(p.length!==3)throw new Error("Invalid sign-in token.");
 const d=new TextDecoder(),h=JSON.parse(d.decode(decodePart(p[0]))),c=JSON.parse(d.decode(decodePart(p[1])));
 if(h.alg!=="RS256"||!h.kid)throw new Error("Invalid sign-in token.");
 if(!keysPromise)keysPromise=fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com").then(r=>r.json()).then(x=>x.keys||[]);
 let jwk=(await keysPromise).find(k=>k.kid===h.kid);if(!jwk){keysPromise=undefined;throw new Error("Signing keys updated; please retry.");}
 const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 const valid=await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decodePart(p[2]),new TextEncoder().encode(p[0]+"."+p[1]));
 const now=Math.floor(Date.now()/1000);
 if(!valid||c.aud!==FIREBASE_PROJECT_ID||c.iss!=="https://securetoken.google.com/"+FIREBASE_PROJECT_ID||typeof c.sub!=="string"||c.exp<=now||c.iat>now+300)throw new Error("Sign-in expired. Please sign in again.");
 if(c.sub!==ADMIN_UID)throw new Error("This account is not authorised.");
}
async function readBody(r){if(!(r.headers.get("Content-Type")||"").includes("application/json"))throw new Error("Send JSON data.");const raw=await r.text();if(raw.length>100000)throw new Error("Request too large.");return JSON.parse(raw||"{}");}
function clean(v,n=500){return String(v??"").trim().slice(0,n);}
function normalise(b){
 const name=clean(b.name,160);if(!name)throw new Error("An item name is required.");
 const lists=Array.isArray(b.listTypes)?[...new Set(b.listTypes)].filter(x=>["main","christmas"].includes(x)):[b.listType].filter(x=>["main","christmas"].includes(x));
 if(!lists.length)throw new Error("Select one or both wishlists.");
 const price=b.price===""||b.price==null?null:Number(b.price);if(price!==null&&(!Number.isFinite(price)||price<0||price>1000000))throw new Error("Enter a valid price.");
 return {lists,name,wishlist:clean(b.wishlist,80)||"General",category:clean(b.category,80)||"Other",brand:clean(b.brand,120),store:clean(b.store,120),description:clean(b.description,1000),notes:clean(b.notes,1000),discountCode:typeof b.discountCode==='string'?clean(b.discountCode,100):null,image:clean(b.image,1500),link:clean(b.link,1500),dateAdded:clean(b.dateAdded,30)||new Date().toISOString().slice(0,10),price,quantity:Math.max(1,Math.min(99,Math.floor(Number(b.quantity)||1))),priority:["High","Medium","Low"].includes(b.priority)?b.priority:"Medium",purchased:b.purchased===true};
}
const fields="id,group_id AS groupId,list_type AS listType,name,wishlist,category,brand,store,description,notes,discount_code AS discountCode,image,link,date_added AS dateAdded,price,original_price AS originalPrice,price_checked_at AS priceCheckedAt,quantity,priority,purchased,archived,(SELECT GROUP_CONCAT(list_type) FROM wishlist_items AS related WHERE related.group_id=wishlist_items.group_id) AS listTypesCsv";
async function listItems(env,list){
 const q=list==="archived"?"SELECT "+fields+" FROM wishlist_items WHERE archived=1 GROUP BY group_id ORDER BY updated_at DESC":"SELECT "+fields+" FROM wishlist_items WHERE list_type=? AND archived=0 ORDER BY purchased ASC,created_at DESC";
 const r=list==="archived"?await env.WISHLIST_DB.prepare(q).all():await env.WISHLIST_DB.prepare(q).bind(list).all();
 return r.results.map(x=>({...x,purchased:x.purchased===1,archived:x.archived===1,listTypes:(x.listTypesCsv||x.listType||"").split(",").filter(Boolean)}));
}
async function insertItem(env,item,gid,list){return env.WISHLIST_DB.prepare("INSERT INTO wishlist_items(group_id,list_type,name,wishlist,category,brand,store,description,notes,discount_code,image,link,date_added,price,original_price,quantity,priority,purchased) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(gid,list,item.name,item.wishlist,item.category,item.brand,item.store,item.description,item.notes,item.discountCode??'',item.image,item.link,item.dateAdded,item.price,item.price,item.quantity,item.priority,item.purchased?1:0).run();}


const retailerDomains = ["amazon.co.uk","amazon.com","amzn.eu","amzn.to","samsung.com","currys.co.uk","ikea.com","boohooman.com","jdsports.co.uk","footlocker.co.uk","argos.co.uk","xbox.com","corsair.com","steampowered.com","apple.com","johnlewis.com","very.co.uk","ebay.co.uk","nike.com","adidas.co.uk","adidas.com","asos.com","next.co.uk","tesco.com","smythstoys.com","game.co.uk","overclockers.co.uk","scan.co.uk","ugreen.com","tapo.com","tp-link.com","gigabyte.com","novatech.co.uk","box.co.uk","ao.com","richersounds.com","sportsdirect.com","theperfumeshop.com","boots.com","superdrug.com","hm.com","zara.com","uniqlo.com","hollisterco.com","abercrombie.com","marksandspencer.com","wayfair.co.uk","dunelm.com","b-and-q.com","diy.com","robertdyas.co.uk","lego.com","sony.co.uk","playstation.com","microsoft.com","nintendo.com","logitech.com","razer.com","steelseries.com","newegg.com","aliexpress.com","etsy.com","ebay.com"];
function safeUrl(raw){
 let u;try{u=new URL(raw);}catch{throw new Error("Enter a valid product URL.");}
 const host=u.hostname.toLowerCase();
 if(u.protocol!=="https:"||u.username||u.password||u.port||!retailerDomains.some(d=>host===d||host.endsWith("."+d)))throw new Error("This retailer is not supported for automatic lookup. Enter its details manually.");
 u.hash="";return u;
}
function imageUrl(v,base){
 if(Array.isArray(v)){for(const x of v){const found=imageUrl(x,base);if(found)return found;}return "";}
 if(v&&typeof v==="object")return imageUrl(v.url||v.contentUrl||v["@id"],base);
 if(typeof v!=="string"||!v.trim())return "";
 try{const u=new URL(v,base);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}
}
function priceFromOffer(value){
 if(value==null||value==="")return null;
 const raw=String(value).trim().replace(/^£\s*/,"").replace(/,/g,"");
 if(!/^\d+(?:\.\d{1,2})?$/.test(raw))return null;
 const n=Number(raw);return Number.isFinite(n)&&n>=0&&n<1000000?n:null;
}
function gbpPrice(value,currency,base){
 const cur=String(currency||"").trim().toUpperCase();
 const uk=/(^|\.)[^.]+\.co\.uk$/i.test(new URL(base).hostname)||new URL(base).pathname.toLowerCase().startsWith("/uk/");
 if(cur&&cur!=="GBP")return null;
 if(!cur&&!String(value??"").includes("£")&&!uk)return null;
 return priceFromOffer(value);
}
function collectProducts(node,out,depth=0){
 if(!node||typeof node!=="object"||depth>20||out.length>=25)return;
 if(Array.isArray(node)){for(const n of node)collectProducts(n,out,depth+1);return;}
 const types=[node["@type"]].flat().filter(Boolean).map(t=>String(t).split(/[\/#]/).pop().toLowerCase());
 if(types.includes("product"))out.push(node);
 for(const [k,v] of Object.entries(node))if(["@graph","mainEntity","mainEntityOfPage","itemListElement","item","hasVariant","isVariantOf"].includes(k))collectProducts(v,out,depth+1);
}
function offerPrice(node,base,inherited=""){
 if(!node)return null;
 if(Array.isArray(node)){for(const item of node){const p=offerPrice(item,base,inherited);if(p!==null)return p;}return null;}
 if(typeof node!=="object")return null;
 const currency=node.priceCurrency||inherited;
 const p=gbpPrice(node.price??node.lowPrice,currency,base);
 if(p!==null)return p;
 return offerPrice(node.priceSpecification,base,currency)??offerPrice(node.offers,base,currency);
}
async function fetchRetailer(raw){
 let u=safeUrl(raw instanceof URL?raw.href:raw);
 const signal=AbortSignal.timeout(10000);
 for(let i=0;i<5;i++){
  const r=await fetch(u.href,{headers:{"User-Agent":"Mozilla/5.0 (compatible; NathanWishlist/2.0)","Accept":"text/html,application/xhtml+xml","Accept-Language":"en-GB,en;q=0.9"},redirect:"manual",signal});
  if([301,302,303,307,308].includes(r.status)){const location=r.headers.get("Location");await r.body?.cancel();if(!location)throw new Error("Retailer redirect has no destination.");u=safeUrl(new URL(location,u).href);continue;}
  if(!r.ok){await r.body?.cancel();throw new Error("Retailer returned "+r.status+". Enter any missing details manually.");}
  if(!/html/i.test(r.headers.get("Content-Type")||"")){await r.body?.cancel();throw new Error("The link did not return a product page.");}
  const reader=r.body.getReader(),decoder=new TextDecoder();let total=0,html="";
  try{while(total<2000000){const {value,done}=await reader.read();if(done)break;const part=value.subarray(0,2000000-total);total+=part.length;html+=decoder.decode(part,{stream:true});}html+=decoder.decode();}finally{await reader.cancel().catch(()=>{});}
  return {html,base:u.href};
 }
 throw new Error("Too many retailer redirects.");
}
async function extractProduct(html,base){
 const meta=new Map(),products=[],props=new Map();let title="",amazonImage="",amazonPrice="",h1="";
 const parser=new HTMLRewriter()
 .on("meta",{element(e){const key=(e.getAttribute("property")||e.getAttribute("name")||e.getAttribute("itemprop")||"").toLowerCase();const value=e.getAttribute("content");if(key&&value&&!meta.has(key))meta.set(key,value);}})
 .on("[itemprop]",{element(e){const key=(e.getAttribute("itemprop")||"").toLowerCase();const v=e.getAttribute("content")||e.getAttribute("href")||e.getAttribute("src")||e.getAttribute("value");if(key&&v&&!props.has(key))props.set(key,v);}})
 .on("title",{text(t){title+=t.text;}})
 .on("h1",{text(t){if(h1.length<300)h1+=t.text;}})
 .on('script[type="application/ld+json"]',{element(){this.buf="";},text(t){this.buf=(this.buf||"")+t.text;if(t.lastInTextNode){try{collectProducts(JSON.parse(this.buf),products);}catch{}this.buf="";}}})
 .on("img#landingImage, img#imgBlkFront",{element(e){amazonImage=e.getAttribute("data-old-hires")||e.getAttribute("src")||amazonImage;}})
 .on("#corePrice_feature_div .a-offscreen, #corePriceDisplay_desktop_feature_div .a-offscreen",{text(t){if(amazonPrice.length<70&&!amazonPrice.trim())amazonPrice+=t.text;}});
 await parser.transform(new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8"}})).arrayBuffer();
 const cleanText=(v,n)=>typeof v==="string"?v.replace(/\s+/g," ").trim().slice(0,n):"";
 const m=k=>meta.get(k)||"";
 const canonical=base;
 // Prefer a Product node matching the requested URL over recommendations.
 const product=products.find(p=>{try{return p.url&&new URL(p.url,base).pathname===new URL(base).pathname;}catch{return false;}})||products[0]||{};
 const structuredPrice=offerPrice(product.offers,base);
 const metaPrice=gbpPrice(m("product:price:amount")||m("og:price:amount"),m("product:price:currency")||m("og:price:currency"),base);
 const microPrice=gbpPrice(props.get("price")||m("price"),props.get("pricecurrency")||m("pricecurrency"),base);
 const amazon=/^([a-z0-9-]+\.)*amazon\.co\.uk$/.test(new URL(base).hostname);
 const price=structuredPrice??metaPrice??microPrice??(amazon?gbpPrice(amazonPrice,"GBP",base):null);
 const image=imageUrl(product.image,base)||imageUrl(m("og:image:secure_url")||m("og:image")||m("twitter:image")||m("twitter:image:src")||props.get("image")||amazonImage,base);
 const name=cleanText(product.name,160)||cleanText(m("og:title")||m("twitter:title")||h1||title,160);
 const description=cleanText(product.description||m("og:description")||m("description"),1000);
 const blocked=/captcha|robot check|access denied|just a moment|verify you are human/i.test(name);
 if(blocked)return {success:true,title:"",image:"",description:"",price:null,store:new URL(base).hostname.replace(/^www\./,""),missing:["title","image","price"],warning:"Retailer blocked automated lookup."};
 return {success:true,title:name,image,description,price,store:new URL(base).hostname.replace(/^www\./,""),missing:[!name&&"title",!image&&"image",price===null&&"price"].filter(Boolean),canonical};
}
async function previewProduct(u){const {html,base}=await fetchRetailer(u);return extractProduct(html,base);}
async function fetchCurrentPrice(rawUrl){return (await previewProduct(safeUrl(rawUrl))).price;}

async function refreshPrices(env,list,force=false){
 const rows=await env.WISHLIST_DB.prepare("SELECT group_id AS groupId,MAX(link) AS link,MAX(price) AS price,MAX(CASE WHEN image<>'' THEN 1 ELSE 0 END) AS hasImage FROM wishlist_items WHERE list_type=? AND archived=0 AND purchased=0 AND link<>'' AND (?=1 OR price_checked_at IS NULL OR datetime(price_checked_at)<=datetime('now','-12 hours')) GROUP BY group_id ORDER BY MIN(COALESCE(price_checked_at,'1970-01-01')) ASC LIMIT 8").bind(list,force?1:0).all();
 const updates=[];let checked=0,updated=0,notFound=0,failed=0,imagesFilled=0;
 for(let offset=0;offset<rows.results.length;offset+=3){
  const batch=await Promise.all(rows.results.slice(offset,offset+3).map(async item=>{
   let details=null;try{details=await previewProduct(safeUrl(item.link));}catch(e){console.warn("Wishlist lookup failed",e.message);}
   checked++;
   const checkedAt=new Date().toISOString(),current=details?.price??null;
   const image=!item.hasImage&&details?.image?details.image.slice(0,1500):"";
   if(image)imagesFilled++;
   if(current!==null&&(item.price===null||Math.abs(Number(item.price)-current)>0.009))updated++;
   if(!details)failed++;else if(current===null)notFound++;
   return env.WISHLIST_DB.prepare("UPDATE wishlist_items SET original_price=COALESCE(original_price,price,?),price=COALESCE(?,price),image=CASE WHEN (image IS NULL OR image='') AND ?<>'' THEN ? ELSE image END,price_checked_at=? WHERE group_id=?").bind(current,current,image,image,checkedAt,item.groupId);
  }));updates.push(...batch);
 }
 if(updates.length)await env.WISHLIST_DB.batch(updates);
 return {success:true,list,checked,updated,imagesFilled,notFound,failed,skipped:0};
}
export default {async scheduled(event,env){if(!env.WISHLIST_DB)return;for(const list of ["main","christmas"]){try{await refreshPrices(env,list,false);}catch(e){console.warn("Scheduled wishlist refresh failed:",e.message);}}},async fetch(request,env){
 const origin=request.headers.get("Origin")||"";if(!ALLOWED_ORIGINS.has(origin))return new Response("Origin not allowed",{status:403});
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, PATCH, DELETE, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Max-Age":"86400","Vary":"Origin"}});
 const url=new URL(request.url),path=url.pathname;
 try{
  if(path==="/api/product-preview"&&request.method==="GET"){if(origin!=="https://kingnathz21.github.io"){try{await verifyAdmin(request);}catch(e){return response({success:false,error:e.message},401,origin);}}return response(await previewProduct(safeUrl(url.searchParams.get("url")||"")),200,origin);}
  if(!env.WISHLIST_DB)return response({success:false,error:"Wishlist database is not configured."},503,origin);
  if(path==="/api/health"&&request.method==="GET"){await env.WISHLIST_DB.prepare("SELECT 1").first();return response({success:true,database:"connected"},200,origin);}
  if(path==="/api/items"&&request.method==="GET"){const list=url.searchParams.get("list");if(!["main","christmas"].includes(list))return response({success:false,error:"Choose main or christmas."},400,origin);const items=await listItems(env,list);return response({success:true,items},200,origin);}
  if(path==="/api/prices/refresh"&&request.method==="POST"){const body=await readBody(request),list=body.list;if(!["main","christmas"].includes(list))return response({success:false,error:"Choose main or christmas."},400,origin);return response(await refreshPrices(env,list,false),200,origin);}
  if(path.startsWith("/api/admin/")){
   try{await verifyAdmin(request);}catch(e){return response({success:false,error:e.message},401,origin);}
   if(path==="/api/admin/prices/refresh"&&request.method==="POST"){const body=await readBody(request),list=body.list;if(!["main","christmas"].includes(list))return response({success:false,error:"Choose main or christmas."},400,origin);return response(await refreshPrices(env,list,true),200,origin);}
   if(path==="/api/admin/items"&&request.method==="GET"){const list=url.searchParams.get("list");if(!["main","christmas","archived"].includes(list))return response({success:false,error:"Choose a valid list."},400,origin);return response({success:true,items:await listItems(env,list)},200,origin);}
   if(path==="/api/admin/items"&&request.method==="POST"){const item=normalise(await readBody(request)),gid=crypto.randomUUID();for(const list of item.lists)await insertItem(env,item,gid,list);return response({success:true,groupId:gid},201,origin);}
   if(path==="/api/admin/import-existing"&&request.method==="POST"){const body=await readBody(request),source=Array.isArray(body.items)?body.items.slice(0,100):[];let imported=0,skipped=0;for(const raw of source){const item=normalise({...raw,listType:"main"});const exists=await env.WISHLIST_DB.prepare("SELECT id FROM wishlist_items WHERE list_type='main' AND name=? AND link=? LIMIT 1").bind(item.name,item.link).first();if(exists){skipped++;continue;}await insertItem(env,item,crypto.randomUUID(),"main");imported++;}return response({success:true,imported,skipped},200,origin);}
   const m=path.match(/^\/api\/admin\/items\/(\d+)(?:\/(archive|restore))?$/);
   if(m){const id=Number(m[1]),action=m[2]||"",row=await env.WISHLIST_DB.prepare("SELECT group_id,discount_code AS discountCode FROM wishlist_items WHERE id=?").bind(id).first();if(!row)return response({success:false,error:"Item not found."},404,origin);
    if((action==="archive"||action==="restore")&&request.method==="POST"){const v=action==="archive"?1:0;await env.WISHLIST_DB.prepare("UPDATE wishlist_items SET archived=?,updated_at=CURRENT_TIMESTAMP WHERE group_id=?").bind(v,row.group_id).run();return response({success:true},200,origin);}
    if(request.method==="PATCH"){const item=normalise(await readBody(request));item.discountCode=item.discountCode??row.discountCode??"";await env.WISHLIST_DB.prepare("UPDATE wishlist_items SET name=?,wishlist=?,category=?,brand=?,store=?,description=?,notes=?,discount_code=?,image=?,link=?,date_added=?,price=?,quantity=?,priority=?,purchased=?,updated_at=CURRENT_TIMESTAMP WHERE group_id=?").bind(item.name,item.wishlist,item.category,item.brand,item.store,item.description,item.notes,item.discountCode,item.image,item.link,item.dateAdded,item.price,item.quantity,item.priority,item.purchased?1:0,row.group_id).run();for(const list of item.lists){const exists=await env.WISHLIST_DB.prepare("SELECT id FROM wishlist_items WHERE group_id=? AND list_type=?").bind(row.group_id,list).first();if(!exists)await insertItem(env,item,row.group_id,list);}await env.WISHLIST_DB.prepare("DELETE FROM wishlist_items WHERE group_id=? AND list_type NOT IN ("+item.lists.map(()=>"?").join(",")+")").bind(row.group_id,...item.lists).run();return response({success:true},200,origin);}
    if(request.method==="DELETE"){await env.WISHLIST_DB.prepare("DELETE FROM wishlist_items WHERE group_id=?").bind(row.group_id).run();return response({success:true},200,origin);}
   }
  }
  return response({success:false,error:"Not found."},404,origin);
 }catch(e){return response({success:false,error:e.message||"Request failed."},400,origin);}
}};
