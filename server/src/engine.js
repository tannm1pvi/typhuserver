// TỰ SINH TỪ index.html, đừng sửa ở đây. Chạy "npm run sync" để cập nhật.

let RNG=Math.random; // thay được để chơi thử với cùng chuỗi xúc xắc
/* ===== LUẬT CHƠI + AI: không đụng tới giao diện ===== */
// Hai chế độ: std = luật chuẩn 40 ô, quick = bàn nhanh 32 ô
const P=(g,n,price,r)=>({k:'land',g,n,price,r}),X=(k,n,price,ic)=>({k,n,ic,price}),KC=d=>({k:'card',d,n:d?'Khí vận':'Cơ hội'}),GO={k:'go',n:'Xuất phát'},JAIL={k:'jail',n:'Nhà tù'},REST={k:'rest',n:'Quán nghỉ'},GOJ={k:'goj',n:'Vào tù'},TAX=(n,amt)=>({k:'tax',n,amt});
const MODES={
quick:{cash:1200,top:4,GR:[{n:'Tây Bắc',c:'#8a5636',h:50,s:0},{n:'Tây Nguyên',c:'#2f9e55',h:50,s:1},{n:'Miền Tây',c:'#e0912a',h:100,s:2},{n:'Cố đô miền Trung',c:'#7d4bb3',h:100,s:3},{n:'Biển xanh',c:'#1c87cf',h:150,s:4},{n:'Đô thị lớn',c:'#cf2f4b',h:200,s:5}],
 C:[GO,P(0,'Hà Giang',60),KC(0),P(0,'Sa Pa',70),X('st','Ga Hà Nội',150,'train'),P(0,'Điện Biên',80),TAX('Thuế',120),P(1,'Kon Tum',100),JAIL,P(1,'Pleiku',110),P(1,'Đà Lạt',130),KC(0),X('st','Cái Lân',150,'ship'),P(2,'Cà Mau',150),P(2,'Cần Thơ',160),P(2,'Phú Quốc',180),
  REST,P(3,'Vinh',200),KC(0),P(3,'Huế',210),X('st','Cam Ranh',150,'plane'),P(3,'Hội An',230),P(4,'Hạ Long',250),P(4,'Nha Trang',260),GOJ,P(4,'Đà Nẵng',280),P(5,'Hồ Gươm',330),KC(0),X('st','Tân Sơn Nhất',150,'plane'),P(5,'Thủ Thiêm',350),TAX('Phí xa xỉ',100),P(5,'Bến Thành',400)]},
std:{cash:1500,top:5,houses:32,hotels:12,GR:[{n:'Tây Bắc',c:'#8a5636',h:50,s:0},{n:'Tây Nguyên',c:'#2f9e55',h:50,s:1},{n:'Miền Tây',c:'#e0912a',h:100,s:2},{n:'Bắc Trung Bộ',c:'#12919a',h:100,s:6},{n:'Miền di sản',c:'#7d4bb3',h:150,s:3},{n:'Biển xanh',c:'#1c87cf',h:150,s:4},{n:'Nghỉ dưỡng',c:'#d65a93',h:200,s:7},{n:'Đô thị lớn',c:'#cf2f4b',h:200,s:5}],
 C:[GO,P(0,'Hà Giang',60,[2,10,30,90,160,250]),KC(1),P(0,'Điện Biên',60,[4,20,60,180,320,450]),TAX('Thuế thu nhập',200),X('st','Ga Hà Nội',200,'train'),P(1,'Kon Tum',100,[6,30,90,270,400,550]),KC(0),P(1,'Pleiku',100,[6,30,90,270,400,550]),P(1,'Buôn Mê',120,[8,40,100,300,450,600]),
  JAIL,P(2,'Cà Mau',140,[10,50,150,450,625,750]),X('ut','Điện lực',150,'bolt'),P(2,'Bến Tre',140,[10,50,150,450,625,750]),P(2,'Cần Thơ',160,[12,60,180,500,700,900]),X('st','Cái Lân',200,'ship'),P(3,'Thanh Hóa',180,[14,70,200,550,750,950]),KC(1),P(3,'Vinh',180,[14,70,200,550,750,950]),P(3,'Đồng Hới',200,[16,80,220,600,800,1000]),
  REST,P(4,'Ninh Bình',220,[18,90,250,700,875,1050]),KC(0),P(4,'Huế',220,[18,90,250,700,875,1050]),P(4,'Hội An',240,[20,100,300,750,925,1100]),X('st','Cam Ranh',200,'plane'),P(5,'Quy Nhơn',260,[22,110,330,800,975,1150]),P(5,'Hạ Long',260,[22,110,330,800,975,1150]),X('ut','Nước sạch',150,'drop'),P(5,'Nha Trang',280,[24,120,360,850,1025,1200]),
  GOJ,P(6,'Đà Lạt',300,[26,130,390,900,1100,1275]),P(6,'Đà Nẵng',300,[26,130,390,900,1100,1275]),KC(1),P(6,'Phú Quốc',320,[28,150,450,1000,1200,1400]),X('st','Tân Sơn Nhất',200,'plane'),KC(0),P(7,'Hồ Gươm',350,[35,175,500,1100,1300,1500]),TAX('Thuế xa xỉ',100),P(7,'Bến Thành',400,[50,200,600,1400,1700,2000])]}};
const SALARY=200,FINE=50,MUL=[1,5,14,30,42];
let MD,GR,C,N,GI,ST,UT,TOP,JP;
function setMode(m){MD=m;({GR,C,top:TOP}=MODES[m]);N=C.length;GI=GR.map((_,g)=>C.flatMap((c,i)=>c.g===g?[i]:[]));ST=C.flatMap((c,i)=>c.k==='st'?[i]:[]);UT=C.flatMap((c,i)=>c.k==='ut'?[i]:[]);JP=C.indexOf(JAIL)}
setMode('std');
const CARDS=[{x:'Video du lịch của bạn lên xu hướng, nhận 100.',m:100},{x:'Bán được mẻ cà phê đầu mùa, nhận 80.',m:80},{x:'Trúng lô tô hội chợ, nhận 50.',m:50},{x:'Hoàn cọc tiền thuê nhà, nhận 120.',m:120},
 {x:'Xe thủng lốp giữa đèo, trả 40.',m:-40},{x:'Đãi cả đoàn ăn hải sản, trả 90.',m:-90},{x:'Bão làm tốc mái: trả 30 cho mỗi căn nhà.',fix:[30,120]},
 {x:'Vé giờ chót: bay thẳng tới Đà Lạt.',to:10},{x:'Chợ đêm gọi tên: đi tới Bến Thành.',to:31},{x:'Quay lại điểm Xuất phát.',to:0},{x:'Vượt đèn đỏ rồi cãi lại: vào tù.',jail:1},{x:'Có luật sư quen: giữ thẻ này để ra tù miễn phí.',free:1}];
// Luật chuẩn: hai bộ thẻ, mỗi bộ 16 lá, rút lần lượt
const DECK=[[{x:'Mừng khai trương chợ mới: đi tới Bến Thành.',to:39},{x:'Về lại điểm Xuất phát.',to:0},{x:'Theo đoàn famtrip: đi tới Hội An.',to:24},{x:'Đặc sản gọi mời: đi tới Cà Mau.',to:11},{x:'Lỡ chuyến: đi tới bến gần nhất. Bến có chủ thì trả gấp đôi.',near:'st'},{x:'Đổi tuyến gấp: đi tới bến gần nhất. Bến có chủ thì trả gấp đôi.',near:'st'},{x:'Sự cố hạ tầng: tới Điện lực hoặc Nước sạch gần nhất. Có chủ thì trả 10 lần xúc xắc.',near:'ut'},{x:'Ngân hàng chia lãi, nhận 50.',m:50},
 {x:'Có luật sư quen: giữ thẻ này để ra tù miễn phí.',free:1},{x:'Quên hành lý, lùi lại 3 ô.',back:3},{x:'Vượt đèn đỏ rồi cãi lại: vào tù.',jail:1},{x:'Sửa sang toàn bộ: 25 mỗi nhà, 100 mỗi khách sạn.',fix:[25,100]},{x:'Chạy quá tốc độ, phạt 15.',m:-15},{x:'Tàu đêm khởi hành: đi tới Ga Hà Nội.',to:5},{x:'Bạn làm trưởng đoàn, bao mỗi người 50.',each:-50},{x:'Căn nhà cho thuê sinh lời, nhận 150.',m:150}],
[{x:'Về lại điểm Xuất phát.',to:0},{x:'Ngân hàng tính nhầm có lợi cho bạn, nhận 200.',m:200},{x:'Đi khám sức khỏe, trả 50.',m:-50},{x:'Bán cổ phiếu có lời, nhận 50.',m:50},{x:'Được ân xá: giữ thẻ này để ra tù miễn phí.',free:1},{x:'Bị bắt quả tang trốn vé: vào tù.',jail:1},{x:'Quỹ du lịch đáo hạn, nhận 100.',m:100},{x:'Hoàn thuế, nhận 20.',m:20},
 {x:'Sinh nhật bạn, mỗi người mừng 10.',each:10},{x:'Bảo hiểm đáo hạn, nhận 100.',m:100},{x:'Đóng viện phí, trả 100.',m:-100},{x:'Đóng học phí, trả 50.',m:-50},{x:'Tiền công tư vấn, nhận 25.',m:25},{x:'Đóng góp làm đường: 40 mỗi nhà, 115 mỗi khách sạn.',fix:[40,115]},{x:'Giải nhì thi ảnh đẹp, nhận 10.',m:10},{x:'Được thừa kế, nhận 100.',m:100}]];
// Mỗi mức độ khó là một bộ tham số
const LV=[{n:'Dễ',buy:.6,trade:.08,fair:0,bid:.7,build:.35},{n:'Vừa',buy:1,trade:.2,fair:.4,bid:.95,build:.8},{n:'Khó',buy:1,trade:.45,fair:.7,bid:1.1,build:1},{n:'Cao thủ',buy:1,trade:.45,fair:.7,bid:1.1,build:1}];
const NAMES=['Bạn','Cô Sen','Chú Lân','Dì Mây'],rnd=n=>Math.floor(RNG()*n),shuffle=a=>{for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
function newGame(n,level,limit,mode='std',names=NAMES){setMode(mode);const G={mode,dk:mode==='std'?DECK.map(d=>shuffle(d.map((_,i)=>i))):null,aq:[],ps:Array.from({length:n+1},(_,i)=>({n:names[i],ai:i?level:null,cash:MODES[mode].cash,pos:0,jail:0,free:0,fd:[],out:0})),own:Array(N).fill(null),lv:Array(N).fill(0),mo:Array(N).fill(0),
 turn:0,phase:'roll',dice:[3,4],dbl:0,again:false,round:1,limit,debt:null,auc:null,offer:null,card:null,tried:false,cool:{},no:{},win:null,note:'',log:[],tr:[],place:null};
 if(mode==='std'){let l=G.ps.map((_,i)=>i),v;do{v=l.map(()=>2+rnd(6)+rnd(6));l.forEach((i,k)=>say(G,`${G.ps[i].n} tung ${v[k]} chọn người đi đầu`));const m=Math.max(...v);l=l.filter((_,k)=>v[k]===m)}while(l.length>1);G.turn=l[0];G.note=G.ps[l[0]].n+' tung'+' cao nhất nên đi đầu.'}
 return G}
const say=(G,x)=>{if(G.sim)return;G.log.unshift(x);G.log.length>60&&G.log.pop()};
const actor=G=>G.offer?G.offer.to:G.place?G.place.w:G.auc?G.auc.act[G.auc.k]:G.turn;
const owns=(G,w)=>{const l=[];for(let i=0;i<N;i++)if(G.own[i]===w)l.push(i);return l};
const full=(G,g)=>{const o=G.own[GI[g][0]];return o!==null&&GI[g].every(i=>G.own[i]===o)};
const built=(G,i)=>C[i].k==='land'&&GI[C[i].g].some(j=>G.lv[j]);
const rentOf=(i,l)=>C[i].r?C[i].r[l]:Math.round(C[i].price*.09)*MUL[l];
function rent(G,i,x){const c=C[i],o=G.own[i];if(o===null||G.mo[i])return 0;
 if(c.k==='st')return 25*2**(ST.filter(j=>G.own[j]===o).length-1)*(x?2:1);
 if(c.k==='ut')return(G.dice[0]+G.dice[1])*(x||UT.every(j=>G.own[j]===o)?10:4);
 return rentOf(i,G.lv[i])*(!G.lv[i]&&full(G,c.g)?2:1)}
// kho nhà của ngân hàng (chỉ giới hạn ở luật chuẩn)
const stock=G=>{const m=MODES[MD];if(!m.houses)return[1e9,1e9];let a=m.houses,b=m.hotels;for(const l of G.lv)l===5?b--:a-=l;return[a,b]};
const fee=(G,l)=>MD==='std'?l.reduce((s,i)=>s+(G.mo[i]?Math.ceil(C[i].price*.05):0),0):0; // nhận đất cầm cố: trả ngay 10%
const worth=(G,w)=>G.ps[w].cash+owns(G,w).reduce((s,i)=>s+C[i].price*(G.mo[i]?.5:1)+(C[i].k==='land'?G.lv[i]*GR[C[i].g].h:0),0);
// ô được phép nhận thêm một bậc nhà: đủ nhóm, không cầm cố, xây đều
const fits=(G,w,i)=>{const c=C[i];return c.k==='land'&&G.own[i]===w&&full(G,c.g)&&G.lv[i]<TOP&&GI[c.g].every(j=>!G.mo[j]&&G.lv[j]>=G.lv[i])};
const kind=(G,i)=>G.lv[i]===TOP-1?1:0; // 0 = cần nhà, 1 = cần khách sạn
const spots=(G,w,k)=>C.flatMap((c,i)=>fits(G,w,i)&&kind(G,i)===k?[i]:[]);
const can={
 build:(G,w,i)=>fits(G,w,i)&&(MD==='std'?/roll|end|buy/:/roll|end/).test(G.phase)&&stock(G)[kind(G,i)]>0&&G.ps[w].cash>=GR[C[i].g].h,
 sell:(G,w,i)=>G.own[i]===w&&G.lv[i]>0&&GI[C[i].g].every(j=>G.lv[j]<=G.lv[i]),
 mort:(G,w,i)=>G.own[i]===w&&!G.mo[i]&&!built(G,i),
 free:(G,w,i)=>G.own[i]===w&&!!G.mo[i]&&G.ps[w].cash>=redeem(G,i)};
// mo = 2: vừa nhận đất cầm cố và đã trả 10%, chuộc ngay thì khỏi trả 10% lần nữa
const redeem=(G,i)=>G.mo[i]===2?C[i].price/2:Math.ceil(C[i].price*.55);
function done(G){G.phase=G.again?'roll':'end'}
function toJail(G){const p=G.ps[G.turn];p.pos=JP;p.jail=1;G.again=false;G.tr.push({p:G.turn,to:JP,jump:1});say(G,p.n+' vào tù');G.phase='end'}
function charge(G,amt,to,why){const p=G.ps[G.turn];
 if(p.cash<amt){G.debt={amt,to,why};G.phase='debt';say(G,`${p.n} thiếu tiền trả ${amt} (${why})`);return}
 p.cash-=amt;if(to==='all'){const q=G.ps.filter(z=>z!==p&&!z.out);q.forEach(z=>z.cash+=amt/q.length)}else if(to!==null)G.ps[to].cash+=amt;say(G,`${p.n} trả ${amt}${to==='all'?' cho cả bàn':to!==null?' cho '+G.ps[to].n:''} (${why})`);done(G)}
function goTo(G,to,x){const p=G.ps[G.turn];if(to<=p.pos){p.cash+=SALARY;say(G,`${p.n} qua Xuất phát, nhận ${SALARY}`)}p.pos=to;G.tr.push({p:G.turn,to});land(G,x)}
function land(G,x){const p=G.ps[G.turn],i=p.pos,c=C[i];
 if(c.price){const o=G.own[i];if(o===null)G.phase='buy';else if(o!==G.turn&&!G.mo[i]){if(x&&c.k==='ut'){G.dice=[1+rnd(6),1+rnd(6)];say(G,`${p.n} tung lại để tính tiền: ${G.dice[0]} + ${G.dice[1]}`)}charge(G,rent(G,i,x),o,'thuê '+c.n)}else done(G)}
 else if(c.k==='tax')charge(G,c.amt,null,c.n);
 else if(c.k==='goj')toJail(G);
 else if(c.k==='card'){let d;if(G.dk){const n=G.dk[c.d].shift();d=DECK[c.d][n];if(d.free)p.fd.push([c.d,n]);else G.dk[c.d].push(n)}else d=CARDS[rnd(CARDS.length)];G.card=d.x;G.cn=c.n;say(G,`${p.n} rút ${c.n}: ${d.x}`);
  if(d.jail)toJail(G);else if(d.to!==undefined)goTo(G,d.to);else if(d.near){let j=i;do j=(j+1)%N;while(C[j].k!==d.near);goTo(G,j,true)}
  else if(d.back){p.pos=(i-d.back+N)%N;G.tr.push({p:G.turn,to:p.pos,back:1});land(G)}
  else if(d.free){p.free++;done(G)}
  else if(d.each>0){G.ps.forEach(q=>{if(q!==p&&!q.out){let a;while(q.cash<d.each&&(a=raise(G,G.ps.indexOf(q))))act(G,a);const m=Math.min(q.cash,d.each);q.cash-=m;p.cash+=m}});done(G)}
  else if(d.each)charge(G,-d.each*(G.ps.filter(q=>!q.out).length-1),'all','thẻ '+c.n);
  else if(d.m>0){p.cash+=d.m;done(G)}
  else{const m=d.fix?owns(G,G.turn).reduce((s,j)=>s+(G.lv[j]===TOP?d.fix[1]:G.lv[j]*d.fix[0]),0):-d.m;m?charge(G,m,null,'thẻ '+c.n):done(G)}}
 else done(G)}
function finish(G){G.phase='over';G.win=G.ps.map((p,i)=>i).filter(i=>!G.ps[i].out).sort((a,b)=>worth(G,b)-worth(G,a))[0];say(G,G.ps[G.win].n+' thắng ván này')}
function next(G){let t=G.turn;do t=(t+1)%G.ps.length;while(G.ps[t].out);if(t<=G.turn){G.round++;if(G.limit&&G.round>G.limit){G.round=G.limit;return finish(G)}}
 Object.assign(G,{turn:t,phase:'roll',again:false,dbl:0,tried:false,card:null,note:''})}
function startAuc(G,i,first,q){const n=G.ps.length,ac=[];for(let k=0;k<n;k++){const z=(first+k)%n;if(!G.ps[z].out)ac.push(z)}G.auc={i,bid:0,lead:null,act:ac,k:0,q};G.phase='auction';say(G,'Đấu giá '+C[i].n)}
// Nhiều người cùng xây được mà kho không đủ: đấu giá từng căn
function rivals(G,w,k){return MD==='std'?G.ps.flatMap((p,q)=>q!==w&&!p.out&&spots(G,q,k).some(i=>p.cash>=GR[C[i].g].h)?[q]:[]):[]}
function put(G,w,i,cost){G.ps[w].cash-=cost;G.lv[i]++;say(G,`${G.ps[w].n} xây ${G.lv[i]===TOP?'khách sạn':'nhà thứ '+G.lv[i]} ở ${C[i].n}${cost===GR[C[i].g].h?'':' với giá '+cost}`)}
function aucNext(G){const a=G.auc;if(a.b!==undefined){if(a.act.length>1)return void(a.k%=a.act.length);G.auc=null;G.phase=a.ph;
  if(a.lead===a.by)put(G,a.by,a.i,a.bid);else{G.place={w:a.lead,b:a.b,cost:a.bid};say(G,`${G.ps[a.lead].n} thắng đấu giá ${a.b?'khách sạn':'căn nhà'}: ${a.bid}`)}return}
 if(!a.act.length||(a.act.length===1&&a.lead===a.act[0])){
  if(a.lead!==null){G.ps[a.lead].cash-=a.bid;G.own[a.i]=a.lead;say(G,`${G.ps[a.lead].n} thắng đấu giá ${C[a.i].n}: ${a.bid}`)}else say(G,C[a.i].n+' không ai mua');
  G.auc=null;if(G.aq?.length)startAuc(G,G.aq.shift(),G.turn,1);else if(a.q)G.phase='roll';else done(G)}else a.k%=a.act.length}
// Mọi thay đổi đều đi qua hàm này. Trả về false nếu nước đi không hợp lệ.
// a.w: luật chuẩn cho mọi người xây, bán, cầm cố, chuộc, rủ trao đổi cả ngoài lượt mình
const ANY=/^(build|sell|mort|free|offer)$/;
function act(G,a){const any=MD==='std'&&ANY.test(a.t),w=any&&a.w!==undefined?a.w:actor(G),p=G.ps[w],i=a.i;if(!p||p.out||G.phase==='over')return false;
 const mine=!G.offer&&!G.place&&(!G.auc||(any&&/mort|sell/.test(a.t)&&G.auc.b===undefined));if(!any||a.w===undefined)G.tr=[];
 switch(a.t){
 case'roll':{if(!mine||G.phase!=='roll')return false;const d=[1+rnd(6),1+rnd(6)],s=d[0]+d[1],two=d[0]===d[1];G.dice=d;G.rd=d;G.mo.forEach((m,j)=>{if(m===2)G.mo[j]=1});G.card=null;G.note='';say(G,`${p.n} tung ${d[0]} + ${d[1]}`);
  if(p.jail){G.again=false;if(!two&&p.jail<3){p.jail++;say(G,p.n+' chưa ra được tù');G.phase='end';return true}
   if(!two){if(p.cash<FINE){G.debt={amt:FINE,to:null,why:'tiền phạt ra tù',mv:s};G.phase='debt';return true}p.cash-=FINE;say(G,`${p.n} nộp phạt ${FINE} và ra tù`)}p.jail=0}
  else{G.again=two;if(two&&++G.dbl===3){say(G,p.n+' đổ đôi ba lần liền');toJail(G);return true}}
  const to=(p.pos+s)%N;goTo(G,to);return true}
 case'pay':if(!mine||G.phase!=='roll'||!p.jail||p.cash<FINE)return false;p.cash-=FINE;p.jail=0;say(G,`${p.n} trả ${FINE} để ra tù`);return true;
 case'pass':if(!mine||G.phase!=='roll'||!p.jail||!p.free)return false;p.free--;p.jail=0;const f=p.fd?.shift();if(f)G.dk[f[0]].push(f[1]);say(G,p.n+' dùng thẻ ra tù');return true;
 case'buy':if(!mine||G.phase!=='buy'||p.cash<C[p.pos].price)return false;p.cash-=C[p.pos].price;G.own[p.pos]=w;say(G,`${p.n} mua ${C[p.pos].n}: ${C[p.pos].price}`);done(G);return true;
 case'skip':if(!mine||G.phase!=='buy')return false;startAuc(G,p.pos,w+1);return true;
 case'bid':if(!G.auc||!(a.n>G.auc.bid)||a.n>p.cash||a.n%1)return false;G.auc.bid=a.n;G.auc.lead=w;G.auc.k++;aucNext(G);return true;
 case'fold':if(!G.auc)return false;G.auc.act.splice(G.auc.k,1);aucNext(G);return true;
 case'build':if(!mine||!can.build(G,w,i))return false;{const k=kind(G,i),rv=rivals(G,w,k);if(rv.length&&stock(G)[k]<rv.length+1){G.auc={b:k,by:w,i,bid:GR[C[i].g].h,lead:w,act:[...rv,w],k:0,ph:G.phase};G.phase='auction';say(G,`Kho chỉ còn ${stock(G)[k]} ${k?'khách sạn':'nhà'}, đem đấu giá`)}else put(G,w,i,GR[C[i].g].h);return true}
 case'place':if(!G.place||!fits(G,w,i)||kind(G,i)!==G.place.b)return false;put(G,w,i,G.place.cost);G.place=null;return true;
 case'sell':if(!mine||!can.sell(G,w,i))return false;if(MD==='std'&&G.lv[i]===5&&stock(G)[0]<4){GI[C[i].g].forEach(j=>{p.cash+=G.lv[j]*GR[C[i].g].h/2;G.lv[j]=0});say(G,`Ngân hàng hết nhà, ${p.n} bán cả nhóm ${GR[C[i].g].n}`);return true}p.cash+=GR[C[i].g].h/2;G.lv[i]--;say(G,`${p.n} bán bớt nhà ở ${C[i].n}`);return true;
 case'mort':if(!mine||!can.mort(G,w,i))return false;p.cash+=C[i].price/2;G.mo[i]=1;say(G,`${p.n} cầm cố ${C[i].n}`);return true;
 case'free':if(!mine||!can.free(G,w,i))return false;p.cash-=redeem(G,i);G.mo[i]=0;say(G,`${p.n} chuộc ${C[i].n}`);return true;
 case'settle':{if(G.phase!=='debt'||p.cash<G.debt.amt)return false;const d=G.debt;G.debt=null;if(d.mv){p.cash-=d.amt;p.jail=0;say(G,`${p.n} nộp phạt ${d.amt} và ra tù`);goTo(G,(p.pos+d.mv)%N);return true}charge(G,d.amt,d.to,d.why);return true}
 case'quit':{if(G.phase!=='debt')return false;let to=G.debt.to;const all=owns(G,w);if(to==='all')to=null;all.forEach(j=>{if(C[j].g!==undefined)p.cash+=G.lv[j]*GR[C[j].g].h/2;G.lv[j]=0;G.own[j]=to;if(to===null)G.mo[j]=0});
  if(to!==null){const q=G.ps[to];q.cash+=p.cash;q.cash-=Math.min(q.cash,fee(G,all));if(MD==='std')all.forEach(j=>{if(G.mo[j])G.mo[j]=2});q.free+=p.free;q.fd=(q.fd||[]).concat(p.fd||[])}else (p.fd||[]).forEach(f=>G.dk[f[0]].push(f[1]));
  p.cash=0;p.out=1;p.jail=p.free=0;p.fd=[];G.debt=null;G.offer=null;say(G,p.n+' phá sản');if(G.ps.filter(q=>!q.out).length===1)finish(G);else{next(G);if(to===null&&MD==='std'&&all.length&&G.phase!=='over'){G.aq=all;startAuc(G,G.aq.shift(),G.turn,1)}}return true}
 case'offer':{if(!mine||(MD!=='std'&&!/roll|end/.test(G.phase))||!okOffer(G,w,a))return false;G.offer={from:w,to:a.to,give:a.give,get:a.get,cash:a.cash,gc:a.gc||0,tc:a.tc||0};if(p.ai!==null){G.tried=true;if(G.ps[a.to].ai===null)G.cool[w]=G.round+4;G.no[key(G.offer)]=G.round+10}return true}
 case'yes':{const o=G.offer;if(!o)return false;p.ok=(p.ok||0)+1;G.offer=null;if(!okOffer(G,o.from,o)){G.note='Trao đổi không còn hợp lệ.';return true}
  o.give.forEach(j=>G.own[j]=o.to);o.get.forEach(j=>G.own[j]=o.from);G.ps[o.from].cash-=o.cash;G.ps[o.to].cash+=o.cash;G.ps[o.from].cash-=fee(G,o.get);G.ps[o.to].cash-=fee(G,o.give);if(MD==='std')[...o.give,...o.get].forEach(j=>{if(G.mo[j])G.mo[j]=2});const mv=(x,y,n)=>{for(;n-->0;){x.free--;y.free++;y.fd.push(x.fd.shift())}};mv(G.ps[o.from],G.ps[o.to],o.gc);mv(G.ps[o.to],G.ps[o.from],o.tc);G.note=`${p.n} đồng ý trao đổi.`;say(G,`${G.ps[o.from].n} và ${p.n} trao đổi: ${offText(G,o)}`);return true}
 case'no':if(!G.offer)return false;p.nah=(p.nah||0)+1;G.note=`${p.n} từ chối trao đổi.`;say(G,`${p.n} từ chối ${G.ps[G.offer.from].n}`);G.offer=null;return true;
 case'end':if(!mine||G.phase!=='end')return false;next(G);if(MD==='std')G.ps.forEach((q,z)=>{let b;while(q.ai>0&&!q.out&&z!==G.turn&&!G.auc&&!G.place&&G.phase==='roll'&&(b=aiBuild(G,z))!==undefined&&act(G,{t:'build',i:b,w:z}));});return true}
 return false}
const key=o=>[o.from,o.to,o.give,o.get].join('|');
const offText=(G,o)=>{const l=(x,m,f)=>[...x.map(i=>C[i].n),...(f?[f+' thẻ ra tù']:[]),...(m>0?[m+' tiền']:[])].join(', ')||'không gì';return l(o.give,o.cash,o.gc)+' đổi lấy '+l(o.get,-o.cash,o.tc)};
function okOffer(G,w,a){const q=G.ps[a.to];return q&&!q.out&&a.to!==w&&(a.give.length||a.get.length||a.gc||a.tc)&&(MD==='std'||!(a.gc||a.tc))&&(a.gc||0)<=G.ps[w].free&&(a.tc||0)<=q.free&&a.cash%1===0&&a.give.every(i=>G.own[i]===w&&!built(G,i))&&a.get.every(i=>G.own[i]===a.to&&!built(G,i))&&G.ps[w].cash>=a.cash+fee(G,a.get)&&q.cash>=-a.cash+fee(G,a.give)}

/* ----- AI ----- */
// Điểm tài sản: có 2/3 nhóm thì quý hơn, đủ nhóm thì quý gấp rưỡi trở lên
function score(G,w,own){let s=0;GI.forEach(l=>{const m=l.filter(i=>own[i]===w),k=m.length===l.length?2.3:m.length===l.length-1?(l.length===2?1.1:1.25):1;m.forEach(i=>s+=C[i].price*(k-(G.mo[i]?.5:0)))});
 const t=ST.filter(i=>own[i]===w);t.forEach(i=>s+=C[i].price*(1+.15*(t.length-1)-(G.mo[i]?.5:0)));const u=UT.filter(i=>own[i]===w);u.forEach(i=>s+=150*(.85+.2*(u.length-1)-(G.mo[i]?.5:0)));return s}
function value(G,i,w){const o=[...G.own];o[i]=w;let v=score(G,w,o)-score(G,w,G.own);
 G.ps.forEach((p,q)=>{if(q!==w&&!p.out&&C[i].k==='land'&&GI[C[i].g].filter(j=>G.own[j]===q).length===GI[C[i].g].length-1)v=Math.max(v,C[i].price*1.5)});return v} // chặn đối thủ đủ nhóm
// Tiền dự phòng. Mức Khó: tính tiền thuê kỳ vọng của lượt tới theo xác suất 2 xúc xắc
function reserve(G,w){const l=G.ps[w].ai;if(l<2)return l?150:60;let e=0,mx=0;for(let s=2;s<=12;s++){const j=(G.ps[w].pos+s)%N,r=G.own[j]!==w?rent(G,j):0;e+=r*(6-Math.abs(s-7))/36;mx=Math.max(mx,r)}return 60+e*1.6+mx*.25}
// điểm của riêng một nhóm (g là số nhóm, 'st' là bến, 'ut' là điện nước), để trao đổi chỉ phải tính lại nhóm có thay đổi
function part(G,w,own,g){const l=g==='st'?ST:g==='ut'?UT:GI[g];let n=0,p=0,m=0;for(const i of l)if(own[i]===w){n++;p+=C[i].price;if(G.mo[i])m+=C[i].price}if(!n)return 0;
 return g==='st'?p*(1+.15*(n-1))-m*.5:g==='ut'?150*n*(.85+.2*(n-1))-m*.5:p*(n===l.length?2.3:n===l.length-1?(l.length===2?1.1:1.25):1)-m*.5}
function gains(G,o){const own=[...G.own],cd=40*((o.tc||0)-(o.gc||0)),gs=[];for(const i of o.give)own[i]=o.to;for(const i of o.get)own[i]=o.from;for(const l of[o.give,o.get])for(const i of l){const g=C[i].g??C[i].k;if(!gs.includes(g))gs.push(g)}
 let a=cd-o.cash,b=o.cash-cd;for(const g of gs){a+=part(G,o.from,own,g)-part(G,o.from,G.own,g);b+=part(G,o.to,own,g)-part(G,o.to,G.own,g)}return[a,b]}
function raise(G,w=G.turn){const l=owns(G,w),c=l.filter(i=>can.mort(G,w,i)).sort((a,b)=>C[a].price-C[b].price),loose=c.find(i=>C[i].g===undefined||!full(G,C[i].g));
 if(loose!==undefined)return{t:'mort',i:loose,w};const h=l.filter(i=>can.sell(G,w,i)).sort((a,b)=>C[a].price-C[b].price)[0];if(h!==undefined)return{t:'sell',i:h,w};return c.length?{t:'mort',i:c[0],w}:null}
function findTrade(G,w){const me=G.ps[w],spare=me.cash-reserve(G,w)*.6;let best=null;const mine=[null,...owns(G,w).filter(i=>!built(G,i))];
 G.ps.forEach((q,to)=>{if(to===w||q.out||(q.ai===null&&(G.cool[w]||0)>G.round))return;
  owns(G,to).filter(i=>!built(G,i)).forEach(t=>mine.forEach(g=>{const o={from:w,to,give:g===null?[]:[g],get:[t],cash:0},[a,b]=gains(G,o),sum=a+b;if(sum<70||(G.no[key(o)]||0)>G.round)return;
   o.cash=Math.round((sum/2-b)/10)*10;if(o.cash>spare||-o.cash>q.cash-50||!okOffer(G,w,o))return;if(!best||sum>best.sum)best={sum,o}}))});return best&&{t:'offer',...best.o}}
const roi=(G,i)=>(rentOf(i,G.lv[i]+1)-rentOf(i,G.lv[i]))/GR[C[i].g].h;
function aiBuild(G,w){const p=G.ps[w],res=reserve(G,w),b=owns(G,w).filter(i=>can.build(G,w,i)&&p.cash-GR[C[i].g].h>=res&&!(p.ai>=2&&MD==='std'&&G.lv[i]===4&&stock(G)[0]<8));return p.ai>=2?b.sort((x,y)=>roi(G,y)-roi(G,x))[0]:b[0]}
function ai(G){const w=actor(G),p=G.ps[w],L=LV[p.ai??2],res=reserve(G,w);
 if(G.offer){if(G.sim&&RNG()>p.will)return{t:'no'};const[a,b]=gains(G,G.offer);return{t:b>=5&&b>=a*L.fair-10?'yes':'no'}}
 if(G.place)return{t:'place',i:spots(G,w,G.place.b).sort((x,y)=>roi(G,y)-roi(G,x))[0]};
 if(G.auc?.b!==undefined){const A=G.auc,z=spots(G,w,A.b).sort((x,y)=>roi(G,y)-roi(G,x))[0],h=GR[C[z].g].h,max=Math.min(h*.5+roi(G,z)*h*.5,p.cash-res),n=A.bid+10;return n<=max?{t:'bid',n}:{t:'fold'}}
 if(G.auc){const A=G.auc,max=Math.min(value(G,A.i,w)*L.bid,p.cash-res*.5),n=A.bid+Math.max(10,Math.round(C[A.i].price/100)*10);return n<=max?{t:'bid',n}:{t:'fold'}}
 if(G.phase==='roll'){if(p.jail){const early=C.filter((c,i)=>c.price&&G.own[i]===null).length>6;if(early||p.ai<2){if(p.free)return{t:'pass'};if(p.cash>FINE+res)return{t:'pay'}}}return{t:'roll'}}
 if(G.phase==='buy'){const c=C[p.pos],v=value(G,p.pos,w),key=v>=c.price*1.4;
  if(p.cash>=c.price&&(key||(p.cash-c.price>=res*.6&&RNG()<L.buy)))return{t:'buy'};
  if(key&&p.ai>=2&&p.cash<c.price){const m=owns(G,w).filter(i=>can.mort(G,w,i)&&C[i].g!==c.g&&(C[i].g===undefined||!full(G,C[i].g)));if(p.cash+m.reduce((s,i)=>s+C[i].price/2,0)>=c.price+50)return{t:'mort',i:m[0]}}
  return{t:'skip'}}
 if(G.phase==='debt')return p.cash>=G.debt.amt?{t:'settle'}:raise(G)||{t:'quit'};
 if(!G.tried){G.tried=true;if(RNG()<(G.sim?.12:L.trade)){const o=findTrade(G,w);if(o)return o}}
 if(RNG()<L.build){const b=aiBuild(G,w);if(b!==undefined)return{t:'build',i:b}}
 const f=owns(G,w).find(i=>can.free(G,w,i)&&p.cash-redeem(G,i)>res+150);if(f!==undefined)return{t:'free',i:f};
 return{t:'end'}}

/* ----- CAO THỦ: Monte Carlo ----- */
// Với mỗi nước có thể đi: chép ván cờ, đi thử nước đó, cho cả bàn chơi tiếp bằng AI mức Khó, rồi xem mình đứng ở đâu.
// will: tỉ lệ chịu trao đổi của từng người, học từ những lần họ đồng ý hoặc từ chối trong ván này.
// Bộ thẻ được xào lại trong mỗi ván thử nên máy không biết trước thẻ nào sắp ra.
const HOR=14; // số vòng chơi thử tối đa
function seeded(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function copy(G){return{...G,sim:1,limit:G.limit,log:[],tr:[],note:'',cool:{},no:{...G.no},own:[...G.own],lv:[...G.lv],mo:[...G.mo],aq:[...(G.aq||[])],dk:G.dk&&G.dk.map(d=>[...d]),
 ps:G.ps.map(p=>({...p,ai:2,will:((p.ok||0)+1)/((p.ok||0)+(p.nah||0)+(p.ai===null?2:1)),fd:[...(p.fd||[])]})),debt:G.debt&&{...G.debt},offer:G.offer&&{...G.offer},auc:G.auc&&{...G.auc,act:[...G.auc.act]},place:G.place&&{...G.place}}}
// Thế mạnh cuối ván thử, quy ra xác suất thắng gần đúng (0 đến 1)
function outlook(G,w){if(G.ps[w].out)return 0;if(G.phase==='over')return G.win===w?1:0;let sum=0,me=0;G.ps.forEach((p,q)=>{if(p.out)return;let inc=0;const l=owns(G,q);for(const i of l)inc+=C[i].k==='ut'?(UT.every(j=>G.own[j]===q)?70:28):rent(G,i);
 const v=(p.cash+l.reduce((s,i)=>s+C[i].price*(G.mo[i]?.4:.8)+(G.lv[i]?G.lv[i]*GR[C[i].g].h*.7:0),0)+inc*2.2)**2;sum+=v;if(q===w)me=v});return me/sum}
function playout(G,a,w,seed){const keep=RNG;RNG=seeded(seed);try{const S=copy(G);if(S.dk)S.dk.forEach(shuffle);if(!act(S,{...a}))return-1;const end=S.round+HOR;let n=0;while(S.phase!=='over'&&!S.ps[w].out&&S.round<end&&n++<4000)if(!act(S,ai(S)))break;return outlook(S,w)}finally{RNG=keep}}
function offers(G,w){const me=G.ps[w],l=[],mine=[null,...owns(G,w).filter(i=>!built(G,i))];
 G.ps.forEach((q,to)=>{if(to===w||q.out||(q.ai===null&&(G.cool[w]||0)>G.round))return;owns(G,to).filter(i=>!built(G,i)).forEach(t=>mine.forEach(g=>{const o={t:'offer',to,give:g===null?[]:[g],get:[t],cash:0},[a,b]=gains(G,{...o,from:w}),sum=a+b;if(sum<50||(G.no[key({...o,from:w})]||0)>G.round)return;
  for(const part of[.43,.55]){const cash=Math.ceil((sum*part-b)/10)*10,z={...o,cash};if(cash<=me.cash-20&&okOffer(G,w,z))l.push({sum:sum*(1.2-part),z})}}))});
 return l.sort((a,b)=>b.sum-a.sum).slice(0,6).map(x=>x.z)}
function options3(G){const w=actor(G),p=G.ps[w],S=copy(G);S.ps[w].ai=3;S.tried=true;const base=ai(S),l=[base],add=a=>{if(!l.some(b=>JSON.stringify(b)===JSON.stringify(a)))l.push(a)};
 if(G.offer){add({t:'yes'});add({t:'no'})}
 else if(G.place)spots(G,w,G.place.b).forEach(i=>add({t:'place',i}));
 else if(G.auc){add({t:'fold'});const n=G.auc.b!==undefined?G.auc.bid+10:G.auc.bid+Math.max(10,Math.round(C[G.auc.i].price/100)*10);if(n<=p.cash)add({t:'bid',n})}
 else if(G.phase==='roll'&&p.jail){add({t:'roll'});if(p.free)add({t:'pass'});if(p.cash>=FINE)add({t:'pay'})}
 else if(G.phase==='buy'){add({t:'skip'});if(p.cash>=C[p.pos].price)add({t:'buy'})}
 else if(G.phase==='end'){add({t:'end'});owns(G,w).filter(i=>can.build(G,w,i)).sort((x,y)=>roi(G,y)-roi(G,x)).slice(0,3).forEach(i=>add({t:'build',i}));owns(G,w).filter(i=>can.free(G,w,i)).slice(0,2).forEach(i=>add({t:'free',i}));if(!G.tried)offers(G,w).forEach(add)}
 return l}
// ms: thời gian nghĩ tối đa, max: số ván thử tối đa cho mỗi nước
function master(G,ms=700,max=400){const l=options3(G),w=actor(G),t0=Date.now();if(l.length<2)return{a:l[0],n:0};
 let c=l.map(a=>({a,v:[],s:0}));const base=c[0],s0=Math.random()*1e9|0;let n=0,k=0;
 const cmp=x=>{const m=k,d=(x.s-base.s)/m;let q=0;for(let i=0;i<m;i++)q+=(x.v[i]-base.v[i]-d)**2;return[d,Math.sqrt(q/(m*Math.max(1,m-1)))]};
 while(k<max&&Date.now()-t0<ms&&c.length>1){for(const x of c){const v=playout(G,x.a,w,s0+k);x.v.push(v);x.s+=v;n++}k++;
  if(k%16===0){const top=c.reduce((a,b)=>b.s>a.s?b:a);c=c.filter(x=>{if(x===base||x===top)return true;const[d,e]=cmp(x);return d+2*e>0&&x.s/k>top.s/k-.06})
   if(c.every(x=>x===base||(z=>Math.abs(z[0])>3.5*z[1]&&z[1]>0)(cmp(x)))&&k>=48)break}}
 let best=base,bd=0;if(k>1)for(const x of c)if(x!==base){const[d,e]=cmp(x);if(d>e*1&&d>bd){best=x;bd=d}}
 return{a:best.a,n,k,p:best.s/k}}

export { newGame, act, ai, actor, raise, setMode, ANY, MODES, N };
export const useRandom = f => { RNG = f };
