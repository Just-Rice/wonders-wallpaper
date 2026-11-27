// node tools/pixdiff.js a.png b.png [diff.png]
// Compares two screenshots of the same size. Prints: pixels differing at all, pixels differing by more than 8 (of 255)
// in any channel, the largest difference, and the mean difference. With a third name, writes a picture of where they differ.
const fs=require('fs'),zlib=require('zlib');
function decode(file){const b=fs.readFileSync(file);let p=8,w,h,ct,idat=[];
  while(p<b.length){const len=b.readUInt32BE(p),type=b.toString('ascii',p+4,p+8),d=b.subarray(p+8,p+8+len);
    if(type==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);ct=d[9];if(d[8]!==8||d[12])throw new Error(file+': only 8-bit non-interlaced PNGs');}
    if(type==='IDAT')idat.push(d);if(type==='IEND')break;p+=12+len;}
  const bpp=ct===6?4:ct===2?3:ct===0?1:ct===4?2:0;if(!bpp)throw new Error(file+': colour type '+ct);
  const raw=zlib.inflateSync(Buffer.concat(idat)),st=w*bpp,out=Buffer.alloc(w*h*4);let prev=Buffer.alloc(st),cur=Buffer.alloc(st);
  for(let y=0;y<h;y++){const f=raw[y*(st+1)],row=raw.subarray(y*(st+1)+1,(y+1)*(st+1));
    for(let i=0;i<st;i++){const a=i>=bpp?cur[i-bpp]:0,up=prev[i],c=i>=bpp?prev[i-bpp]:0;let v=row[i];
      if(f===1)v+=a;else if(f===2)v+=up;else if(f===3)v+=(a+up)>>1;else if(f===4){const q=a+up-c,pa=Math.abs(q-a),pb=Math.abs(q-up),pc=Math.abs(q-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?up:c;}
      cur[i]=v&255;}
    for(let x=0;x<w;x++){const o=(y*w+x)*4,i=x*bpp;if(bpp>=3){out[o]=cur[i];out[o+1]=cur[i+1];out[o+2]=cur[i+2];}else{out[o]=out[o+1]=out[o+2]=cur[i];}out[o+3]=255;}
    [prev,cur]=[cur,prev];}
  return{w,h,px:out};}
function encode(file,w,h,px){const st=w*4,raw=Buffer.alloc((st+1)*h);for(let y=0;y<h;y++){raw[y*(st+1)]=0;px.copy(raw,y*(st+1)+1,y*st,(y+1)*st);}
  const crcT=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcT[n]=c>>>0;}
  const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t,'ascii'),d]);let c=~0;for(const x of td)c=crcT[(c^x)&255]^(c>>>8);const cb=Buffer.alloc(4);cb.writeUInt32BE((~c)>>>0);return Buffer.concat([l,td,cb]);};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=6;
  fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));}
const A=decode(process.argv[2]),B=decode(process.argv[3]);
if(A.w!==B.w||A.h!==B.h){console.log('different sizes',A.w+'x'+A.h,B.w+'x'+B.h);process.exit(1);}
let any=0,big=0,max=0,sum=0;const D=process.argv[4]?Buffer.alloc(A.w*A.h*4):null;
for(let i=0;i<A.px.length;i+=4){const d=Math.max(Math.abs(A.px[i]-B.px[i]),Math.abs(A.px[i+1]-B.px[i+1]),Math.abs(A.px[i+2]-B.px[i+2]));
  if(d){any++;sum+=d;if(d>8)big++;if(d>max)max=d;}
  if(D){const g=(A.px[i]+A.px[i+1]+A.px[i+2])/12|0;D[i]=d?255:g;D[i+1]=d>8?0:d?200:g;D[i+2]=d?0:g;D[i+3]=255;}}
if(D)encode(process.argv[4],A.w,A.h,D);
console.log(JSON.stringify({any,big,max,mean:any?+(sum/any).toFixed(2):0,of:A.w*A.h}));
