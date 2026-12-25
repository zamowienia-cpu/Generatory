'use strict'
// Side silhouettes in a 160-unit frame. The straight belly at y=70 accepts two half laps.
const figures={
 stego:['Stegozaur',146,56,'0 65 21 55 18 42 32 46 33 29 47 34 52 15 65 25 77 7 87 24 102 13 106 31 120 26 121 42 133 40 140 49 154 50 160 59 157 66 137 66 120 70 40 70 28 64 1 69'],
 rex:['Tyranozaur',127,13,'0 69 30 55 57 37 84 32 105 8 139 4 158 12 160 24 130 23 132 28 153 30 149 36 121 36 115 45 132 49 131 57 119 53 118 70 40 70 1 74'],
 tricera:['Triceratops',132,39,'0 58 32 45 53 30 93 31 91 13 107 7 119 22 143 11 135 30 145 39 160 33 154 55 143 62 122 57 118 70 40 70 29 57 1 62'],
 brachio:['Brachiozaur',142,-22,'0 70 33 49 57 33 86 31 107 20 123 -22 130 -31 150 -31 160 -21 158 -13 140 -12 130 31 118 70 40 70 31 61 2 75'],
 diplo:['Diplodok',138,6,'0 40 19 51 35 50 57 36 78 35 105 45 118 35 127 7 136 0 154 0 160 10 156 15 141 14 132 42 118 70 40 70 30 60 15 59 0 45'],
 ankylo:['Ankylozaur',143,46,'0 57 7 48 19 50 24 55 39 48 43 34 54 38 62 23 73 32 83 21 94 32 105 27 114 38 126 36 131 45 143 39 160 53 152 62 133 61 117 70 40 70 33 57 24 61 16 67 5 66'],
 para:['Parazaurolof',137,18,'0 66 39 46 71 35 100 34 122 16 95 0 102 -4 136 8 160 31 155 39 133 31 118 70 40 70 2 71'],
 spino:['Spinozaur',130,33,'0 63 34 50 46 21 60 9 78 4 95 10 108 26 120 34 129 25 143 36 158 36 160 46 128 47 117 70 40 70 29 60 1 68'],
 slon:['Słoń',129,30,'0 61 6 29 24 17 75 13 97 20 111 11 137 20 145 38 146 66 154 65 155 55 160 55 160 75 141 79 134 52 126 51 118 70 40 70 17 54 12 40 5 64'],
 zyrafa:['Żyrafa',138,-48,'0 65 14 36 53 31 95 22 122 -49 119 -62 132 -57 133 -67 139 -67 140 -57 160 -43 156 -34 137 -36 119 45 118 70 40 70 20 57 18 44 5 69'],
 nosorozec:['Nosorożec',128,39,'0 54 7 32 29 23 65 28 88 17 108 21 117 13 121 28 135 38 143 29 144 42 160 22 157 54 151 62 132 60 117 70 40 70 19 58 13 44 5 58'],
 kon:['Koń',137,5,'0 74 5 39 19 27 49 24 72 31 94 23 112 1 128 -3 131 -17 138 -3 160 21 155 31 134 21 119 56 118 70 40 70 23 53 21 39 10 74'],
 kot:['Kot',137,25,'0 9 8 10 10 32 20 44 38 31 81 33 110 24 113 3 129 15 145 4 150 26 160 33 149 44 132 45 118 70 40 70 23 53 9 50 2 35'],
 pies:['Pies',137,20,'0 19 6 16 22 33 44 26 86 30 108 20 117 4 136 10 143 23 160 26 157 36 134 40 118 70 40 70 20 45 10 40'],
 lis:['Lis',134,29,'0 41 19 20 38 17 22 34 25 43 47 32 85 34 104 24 105 2 124 17 138 5 141 30 160 40 145 47 126 45 118 70 40 70 24 58 9 56'],
 krolik:['Królik',137,25,'0 51 7 39 20 42 34 21 51 14 78 21 100 33 113 18 85 -23 93 -27 124 10 125 -32 135 -29 136 13 148 19 160 35 151 44 128 45 118 70 40 70 24 57 10 62'],
 jez:['Jeż',131,50,'0 58 14 42 8 29 29 31 25 16 44 22 49 5 63 18 75 3 85 22 100 10 105 30 120 23 123 41 138 43 160 58 156 64 118 70 40 70 9 66'],
 zubr:['Żubr',137,31,'0 66 4 35 25 24 65 21 86 5 111 4 125 15 145 7 140 22 152 31 160 51 148 60 132 54 124 73 118 70 40 70 17 54 13 39 5 68']
}
// Upper contour and rectangular windows. Wheel centres are fixed at x=25 and 135.
const vehicles={
 auto:['Samochód osobowy','0 55 10 43 34 40 56 18 98 18 125 41 154 46 160 55',[[53,26,21,14],[81,26,18,14]]],
 bus:['Autobus','0 14 8 6 148 6 160 17',Array.from({length:6},(_,i)=>[8+i*25,15,19,24])],
 pickup:['Pickup','0 34 78 34 78 10 109 10 126 36 156 39 160 46',[[86,17,21,19]]],
 tir:['Ciężarówka','0 5 97 5 97 39 104 39 104 13 140 13 154 36 160 39',[[111,20,27,17]]],
 lokomotywa:['Lokomotywa','0 7 61 7 61 15 55 15 55 32 77 32 77 22 94 22 94 32 123 32 123 18 116 6 147 6 140 18 140 32 152 32 152 54 160 62',[[13,16,30,20]]],
 woz:['Wóz strażacki','0 21 9 21 9 14 0 14 0 6 140 6 140 14 86 14 86 21 98 21 98 38 105 38 105 19 146 19 160 44',[[113,25,27,16],[19,27,25,12],[51,27,25,12]]],
 kamper:['Kamper','0 3 141 3 145 15 120 15 138 37 156 40 160 52',[[10,14,30,20],[52,14,30,20],[102,21,16,16]]]
}
const models=Object.fromEntries(Object.entries({...figures,...vehicles}).map(([key,[title]])=>
 [key,[title,{width:200,ply:3,clearance:.05}]]))
function defaults(){
 for(const [key,value] of Object.entries(models[fields.shape.value][1]))fields[key].value=value
}
function filename(p){return 'model-'+p.shape+'-'+p.width+'mm'}
function build(p){
 const car=vehicles[p.shape],s=p.width/160,k=p.kerf/2
 const gap=(p.ply+p.clearance)/s,r=gap/2
 if(gap>8||p.kerf>.4*s||p.kerf>=p.ply+p.clearance)throw Error('Zwiększ długość modelu lub zmniejsz grubość sklejki i kerf.')
 const points=str=>str.split(' ').map(Number).reduce((a,v,i,t)=>i%2?a:[...a,[v,t[i+1]]],[])
 const circle=(x,y,d)=>arc(x,y,d,0,2*PI).slice(0,-1)
 const holes=[],axles=[50,110],planes=car?[-20,20]:[0]
 let side
 if(car){
   side=[...points(car[1]),[160,70]]
   for(const x of [135,25]){
     side.push(...arc(x,70,14,0,PI))
     holes.push(circle(x,70,6))
   }
   side.push([0,70])
   holes.push(...car[2].map(([x,y,w,h])=>rect(w,h,x,y)))
 }else{
   const [,x,y,str]=figures[p.shape]
   side=points(str)
   holes.push(circle(x,y,2.5))
 }
 // Both pieces meet at y=62. Cut the side from below and the brace from above.
 const at=side.findIndex(([x,y],i)=>y===70&&x>114&&side[i+1]?.[0]<46&&side[i+1][1]===70)
 if(at<0)throw Error('Brak odcinka montażowego')
 const slotted=side.slice()
 slotted.splice(at+1,0,...[...axles].reverse().flatMap(x=>[[x+r,70],[x+r,62],[x-r,62],[x-r,70]]))
 const legs={jez:83,krolik:92,zyrafa:133,kon:122,lis:104,pies:108,kot:106,brachio:115,rex:111}
 const h=car?70:(legs[p.shape]||99),w=car?30:24
 const foot=car?[[w,h],[-w,h]]:[[w,66],[21,h-6],[24,h],[10,h],[8,78],[-8,78],[-10,h],[-24,h],[-21,h-6],[-w,66]]
 const brace=[[-w,54],[w,54],...foot]
 const joined=[brace[0],...planes.flatMap(z=>[[z-r,54],[z-r,62],[z+r,62],[z+r,54]]),...brace.slice(1)]
 const cut=(a,d)=>offset(a.map(([x,y])=>[x*s,y*s]),d)
 const parts=planes.map(()=>({name:car?'Bok':'Tułów',body:cut(slotted,k),holes:holes.map(q=>cut(q,-k)),lines:[]}))
 for(const x of axles)parts.push({name:car?'Poprzeczka':'Para nóg',body:cut(joined,k),holes:[],lines:[]})
 return layout(parts,p,{side,holes,axles,planes,brace,h,w,rowWidth:p.width+5})
}
function describe({p,w,h,side},size){
 return '<strong>Model · '+size(p.width,2*w*p.width/160,((vehicles[p.shape]?84:h)-min(...side.map(a=>a[1])))*p.width/160)+'</strong><span>Szczelina po cięciu · '+round(p.ply+p.clearance)+' mm</span>'
}
function illustration({p,side,holes,axles,planes,brace}){
 const path=a=>'M'+a.map(pt=>pt.map(n=>+n.toFixed(2)).join(',')).join('L')+'Z'
 const project=(x,y,z)=>[x-.58*z,y+.32*z]
 const bounds=[]
 function face(contours,transform,color){
   const drawn=contours.map(a=>a.map(point=>transform(...point)))
   bounds.push(...drawn[0])
   const d=drawn.map(path).join('')
   return '<path transform="translate(0 1.6)" fill="#a56432" d="'+d+'"/><path fill="'+color+'" d="'+d+'"/>'
 }
 const body=z=>face([side,...holes],(x,y)=>project(x,y,z),'#f6c889')
 const bars=(near)=>axles.map(x=>face([brace.map(([z,y])=>[near?max(0,z):min(0,z),y])],(z,y)=>project(x,y,z),'#dc9853')).join('')
 const art=planes.length===1?bars(false)+body(0)+bars(true):body(-20)+axles.map(x=>face([brace],(z,y)=>project(x,y,z),'#dc9853')).join('')+body(20)
 const X=bounds.map(a=>a[0]),Y=bounds.map(a=>a[1])
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${min(...X)-8} ${min(...Y)-8} ${max(...X)-min(...X)+16} ${max(...Y)-min(...Y)+18}" role="img" aria-label="${models[p.shape][0]}" fill-rule="evenodd" stroke="#714322" stroke-width=".8" stroke-linejoin="round">${art}</svg>`
}
