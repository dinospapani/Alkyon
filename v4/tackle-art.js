/* Alkyon 4 · πρωτότυπα σχέδια εξοπλισμού (29/11/2026, Dinos).
   Ένα δικό μας απλό SVG για κάθε είδος εξοπλισμού και κάθε είδος τεχνητού. Δεν αντιγράφει προϊόν καμίας μάρκας.
   Βάφεται με τα χρώματα του χρήστη (κλειδιά της παλέτας του lure.js: pink, orange, … holo, glow, clear):
     c1 = πλάτη / κύριο χρώμα, c2 = κοιλιά / foil / δεύτερο χρώμα. Χωρίς χρώματα παίρνει ουδέτερα.
   AK.tkArt(type, kind, [c1, c2]) → string <svg>. type: rod, reel, line, leader, hook, lure, acc, set, other, gun, shaft, band, float,
   fins, mask, suit, weights, knife, watch. kind: είδος τεχνητού (jig, slow, … egi, trsq …) ή αξεσουάρ (swivel, snap, ring, sinker, beads, float, led, rig). */
(function(){
'use strict';
var W=window, B=W.AK=W.AK||{};
var INK='#22303b';
/* ίδια χρώματα με την παλέτα του lure.js (PAL) */
var HEX={pink:'#ff6fae',orange:'#ff8a2b',red:'#d6332b',purple:'#7b4bb7',blue:'#2f6fd6',green:'#2e9e5b',chart:'#b6e02e',yellow:'#f5d33a',white:'#f4f4f4',
  natural:'#b08d5b',brown:'#7a4a2a',black:'#222222',silver:'#c0c6cc',gold:'#d4a62a',glow:'#c8ffb0',clear:'#e8f4f8',marble:'#d9d2c5',none:null};
/* ουδέτερα χρώματα ανά είδος, όταν ο χρήστης δεν έχει γράψει χρώμα */
var DEF={lure:['#5b7d91','#e7eef2'],rod:['#2d3a45','#c9a477'],reel:['#3b4954','#9fb0bc'],line:['#3f9a5c','#d4dadf'],leader:['#bfe1ec','#d4dadf'],hook:['#6d7883','#6d7883'],
  acc:['#8b96a0','#c0c6cc'],set:['#2d3a45','#9fb0bc'],other:['#7b8a96','#c4ccd2'],gun:['#33414c','#9aa7b1'],shaft:['#8b96a0','#8b96a0'],band:['#c9563d','#33414c'],
  float:['#ff8a2b','#f4f4f4'],fins:['#2f3c47','#5b7d91'],mask:['#2f3c47','#bfe1ec'],suit:['#2f3c47','#5b7d91'],weights:['#7d858c','#2f3c47'],knife:['#c0c6cc','#2f3c47'],watch:['#2f3c47','#5b7d91']};
/* τυπικά χρώματα ανά είδος τεχνητού (29/11, δεύτερο πέρασμα): το πλέγμα να μη βγαίνει μονότονο και κάθε είδος να ξεχωρίζει.
   Όταν ο χρήστης διαλέξει χρώμα, το σχέδιο παίρνει το δικό του. */
var DEFL={jig:['blue','silver'],slow:['red','gold'],micro:['purple','silver'],minnow:['blue','white'],popper:['red','white'],pencil:['#2f9c95','white'],
  crank:['orange','yellow'],jerk:['black','silver'],soft:['chart','white'],spoon:['gold','silver'],egi:['orange','gold'],octo:['red','white'],tai:['orange','red'],
  inch:['pink','gold'],troll:['green','yellow'],trsq:['natural','#f1e3cf'],skirt:['pink','white'],feather:['red','white'],spin:['red','silver'],vib:['yellow','silver'],sabiki:['pink','white']};
var uid=0;
function mix(hx,t){ var n=parseInt(hx.slice(1),16), r=n>>16, g=n>>8&255, b=n&255, f=function(v){ return Math.round(v+(255-v)*t); }; return '#'+((1<<24)+(f(r)<<16)+(f(g)<<8)+f(b)).toString(16).slice(1); }

function paint(k,fb,defs,id){ if(!k) return fb; if(k==='holo'){ defs.push('<linearGradient id="'+id+'h" x1="0" x2="1"><stop offset="0" stop-color="#f66"/><stop offset=".25" stop-color="#fd6"/><stop offset=".5" stop-color="#6f6"/><stop offset=".75" stop-color="#6cf"/><stop offset="1" stop-color="#c6f"/></linearGradient>'); return 'url(#'+id+'h)'; }
  if(/^#[0-9a-f]{3,8}$/i.test(k)) return k; return HEX[k]||fb; }

/* σώμα δύο χρωμάτων: πάνω από τη γραμμή y c1 (πλάτη), κάτω c2 (κοιλιά) */
function body2(d,y,c,id,extra){ return '<clipPath id="'+id+'b"><path d="'+d+'"/></clipPath><path d="'+d+'" fill="'+c[1]+'"/>'+
  '<rect clip-path="url(#'+id+'b)" x="0" y="0" width="64" height="'+y+'" fill="'+c[0]+'"/>'+(extra||'')+
  '<path d="'+d+'" fill="none" stroke="'+INK+'" stroke-width="1.4" stroke-linejoin="round"/>'; }
function eye(x,y,r){ r=r||2; return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#fff" stroke="'+INK+'" stroke-width=".8"/><circle cx="'+(x+r*0.15)+'" cy="'+y+'" r="'+(r*0.5)+'" fill="'+INK+'"/>'; }
function gloss(d){ return '<path d="'+d+'" fill="#fff" opacity=".35"/>'; }
/* τριπλό αγκίστρι που κρέμεται από (x,y)· rot σε μοίρες */
function treble(x,y,rot){ return '<g transform="translate('+x+' '+y+') rotate('+(rot||0)+') scale(1.1)" fill="none" stroke="'+INK+'" stroke-width="1.1" stroke-linecap="round">'+
  '<circle cx="0" cy="1" r="1"/><path d="M0 2v4.2M0 6.2c0 2.6-3.2 2.6-3.2 0l.7.6M0 6.2c0 2.6 3.2 2.6 3.2 0l-.7.6M0 6.2c0 1.6.9 2.4.9 2.4"/></g>'; }
/* μονό αγκίστρι assist από (x,y) */
function assist(x,y,flip){ var s=flip?-1:1; return '<g fill="none" stroke="'+INK+'" stroke-width="1.2" stroke-linecap="round"><path d="M'+x+' '+y+'c'+(2*s)+' 0 '+(2.6*s)+' 2 '+(2.6*s)+' 4.5v2.5c0 2.8-'+(3.6*s)+' 2.8-'+(3.6*s)+' .2l'+(0.9*s)+' .3"/></g>'; }
function lip(d){ return '<path d="'+d+'" fill="#dcecf3" fill-opacity=".85" stroke="'+INK+'" stroke-width="1.1" stroke-linejoin="round"/>'; }

/* ---------- τεχνητά (κεφάλι δεξιά) ---------- */
var LURE={
  minnow:function(c,id){ var d='M8 20C12 12 30 11 44 13C50 14 54 16 55 20C54 24 50 26 44 27C30 29 12 28 8 20Z';
    return '<path d="M9 20L3 15L4.5 20L3 25Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.1" stroke-linejoin="round"/>'+lip('M54 21.5L60.5 24.5L59 26.5L52.5 24Z')+body2(d,20,c,id,gloss('M16 15.5C26 13 38 13 46 14.6C38 15 26 15.4 16 17Z'))+eye(49,18)+treble(24,27.6)+treble(40,27.4); },
  jerk:function(c,id){ var d='M6 20C12 15.2 32 14.6 46 16C52 16.6 56 18 57 20C56 22 52 23.4 46 24C32 25.4 12 24.8 6 20Z';
    return '<path d="M7 20L2 17L3.2 20L2 23Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.1" stroke-linejoin="round"/>'+lip('M56.5 20.6L60.6 22.2L59.8 23.6L55.6 22.6Z')+body2(d,20,c,id)+eye(51.5,19,1.6)+treble(18,24.2)+treble(32,24.5)+treble(46,24); },
  crank:function(c,id){ var d='M14 20C14 9 34 8 42 10C50 12 53 16 53 20C53 24 50 28 42 30C34 32 14 31 14 20Z';
    return '<path d="M15 20L9 16L10.5 20L9 24Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.1" stroke-linejoin="round"/>'+lip('M51.5 22.5L62 29.5L58.5 33L48.5 25.5Z')+body2(d,20,c,id,gloss('M20 14C26 11 36 10.6 44 12.4C36 12.8 28 13.8 20 16.4Z'))+eye(46,16.5,2.3)+treble(26,30.6)+treble(40,30.2); },
  popper:function(c,id){ var d='M10 20C10 14.5 20 13.5 34 14C44 14.4 52 13.2 55 12.5V27.5C52 26.8 44 25.6 34 26C20 26.5 10 25.5 10 20Z';
    return '<g stroke="'+c[1]+'" stroke-width="1.6" stroke-linecap="round"><path d="M10 19L4 15.5M10 20H3M10 21L4 24.5"/></g>'+body2(d,20,c,id)+'<ellipse cx="55" cy="20" rx="2.4" ry="7.2" fill="'+INK+'" fill-opacity=".45" stroke="'+INK+'" stroke-width="1.1"/>'+eye(49,17.5)+treble(28,26.3)+treble(9,21,30); },
  pencil:function(c,id){ var d='M5 20C14 16 36 15 50 16.5C56 17 59 18.5 60 20C59 21.5 56 23 50 23.5C36 25 14 24 5 20Z';
    return body2(d,20,c,id,gloss('M14 17.6C24 16.4 38 16.2 48 17.2C38 17.6 26 18 14 18.8Z'))+eye(54,19,1.7)+treble(22,23.8)+treble(42,23.6); },
  vib:function(c,id){ var d='M12 22C12 12 26 8 40 9C50 10 56 15 56 21C56 27 48 31 36 31C22 31 12 29 12 22Z';
    return '<path d="M13 22L6 18L7.5 22L6 26Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.1" stroke-linejoin="round"/>'+body2(d,21,c,id)+'<circle cx="37" cy="7.6" r="1.4" fill="none" stroke="'+INK+'" stroke-width="1.1"/>'+eye(49.5,17,2)+treble(26,30.6)+treble(44,30); },
  jig:function(c,id){ var d='M3 20L12 16.4L52 15.4L61 19V21L52 24.6L12 23.6Z';
    return body2(d,20,c,id,'<path d="M12 20H52" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>')+eye(55.5,18.6,1.5)+'<circle cx="62.2" cy="20" r="1.1" fill="none" stroke="'+INK+'" stroke-width="1"/>'+assist(61,21.4)+assist(61,21.4,1); },
  slow:function(c,id){ var d='M5 21C12 11 34 9 50 14C56 16 60 19 60 21C58 24 52 26 44 27C30 29 14 28 5 21Z';
    return body2(d,20,c,id,gloss('M14 17C24 13 38 12.4 50 15.4C40 15.4 26 16.4 14 19Z'))+eye(54,18.6,1.6)+'<circle cx="61.4" cy="20.6" r="1.1" fill="none" stroke="'+INK+'" stroke-width="1"/>'+assist(60.4,22)+'<circle cx="4.2" cy="21" r="1" fill="none" stroke="'+INK+'" stroke-width="1"/>'+assist(5,22.2,1); },
  micro:function(c,id){ var d='M16 20L22 15.4L46 14.6L54 18.6V21.4L46 25.4L22 24.6Z';
    return body2(d,20,c,id,'<path d="M22 20H46" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>')+eye(49,18.8,1.5)+'<circle cx="55.3" cy="20" r="1" fill="none" stroke="'+INK+'" stroke-width="1"/>'+assist(54.4,21.4)+'<path d="M16 20H13" stroke="'+INK+'" stroke-width="1.1"/>'+treble(12,20,90); },
  soft:function(c,id){ var d='M58 20C58 14 50 12 42 12.4C32 13 22 16 14 19.2L9.4 20.4V23.6L14 24.2C22 26 32 28 42 28C50 28 58 26 58 20Z';
    return '<ellipse cx="7" cy="22" rx="2.2" ry="6.4" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.2"/>'+body2(d,20,c,id,'<g fill="none" stroke="'+INK+'" stroke-opacity=".35" stroke-width=".8"><path d="M24 17.4C25 20 25 22 24 25M30 15.6C31 19 31 22 30 26.4M36 14.4C37 18 37 22 36 27.4"/></g>')+eye(52,18,1.9); },
  head:function(c,id){ /* ζόκα: στρογγυλό μολυβένιο κεφάλι, μεγάλο μάτι, δύο κρικάκια (πάνω και μπροστά κάτω) και αγκίστρι με τη μύτη προς τα πάνω και πίσω */
    var hk='M27 21.5L47 16C54.5 14 58 9 56.2 5C54.6 1.4 49.4 1.2 43.6 3.2';
    return '<path d="'+hk+'" fill="none" stroke="'+INK+'" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="'+hk+'" fill="none" stroke="#a7b1b9" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M43.6 3.2l3.2 2.6" stroke="'+INK+'" stroke-width="1.6" stroke-linecap="round"/>'+
    '<circle cx="11.6" cy="10.4" r="2.3" fill="none" stroke="'+INK+'" stroke-width="2.6"/><circle cx="11.6" cy="10.4" r="2.3" fill="none" stroke="'+c[0]+'" stroke-width="1.2"/>'+
    '<circle cx="27.4" cy="32" r="2.3" fill="none" stroke="'+INK+'" stroke-width="2.6"/><circle cx="27.4" cy="32" r="2.3" fill="none" stroke="'+c[0]+'" stroke-width="1.2"/>'+
    '<circle cx="18" cy="23" r="11.6" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.5"/>'+gloss('M10 18.4C11.8 14 15.6 12 19.4 12.4C15.8 14.2 13 16.6 11.8 20.4Z')+
    '<ellipse cx="21" cy="24.6" rx="4.6" ry="4.4" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1"/><path d="M19.4 28.2C20.6 26 21.6 23.2 22.4 21" stroke="'+INK+'" stroke-width="1.5" stroke-linecap="round"/>'; },
  spoon:function(c,id){ var d='M10 20C10 13 22 10 38 12C50 13.5 56 17 56 20C56 23 50 26.5 38 28C22 30 10 27 10 20Z';
    return '<path d="'+d+'" fill="'+c[0]+'"/><path d="M14 20C14 16.6 24 15.2 38 16.2C48 17 52 18.6 52 20C52 21.4 48 23 38 23.8C24 24.8 14 23.4 14 20Z" fill="'+c[1]+'" fill-opacity=".9"/>'+gloss('M18 16.4C26 14.4 38 14.2 46 15.6C38 15.8 28 16.4 18 17.8Z')+'<path d="'+d+'" fill="none" stroke="'+INK+'" stroke-width="1.4"/>'+
    '<circle cx="58.4" cy="20" r="2" fill="none" stroke="'+INK+'" stroke-width="1.1"/><circle cx="8" cy="21.4" r="1.4" fill="none" stroke="'+INK+'" stroke-width="1.1"/>'+treble(8,22.4,0); },
  egi:function(c,id){ var d='M14 20C14 14 24 12 40 13C48 13.5 54 15.5 56 18L57 20C54 23 48 25 40 25.5C26 26 14 25 14 20Z';
    return '<g fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1" stroke-linejoin="round"><path d="M28 13.4L24 6.6L33 12.8Z"/><path d="M37 13L34 7.6L42 13.2Z"/></g>'+
      '<path d="'+d+'" fill="'+c[0]+'"/><path d="M16 19C24 18 40 18 54.5 18.6L55.4 20.6C40 21.4 24 21.2 16 21.2Z" fill="'+c[1]+'"/>'+'<g fill="none" stroke="'+INK+'" stroke-opacity=".3" stroke-width=".7"><path d="M20 15.4L22 24.4M26 14.4L28 25M32 13.8L34 25.2M38 13.6L40 25.2M44 14L46 24.6"/></g>'+
      '<path d="'+d+'" fill="none" stroke="'+INK+'" stroke-width="1.4" stroke-linejoin="round"/><path d="M44 25.4L54 23.6L52.4 29.4L44.4 28.4Z" fill="#6d7680" stroke="'+INK+'" stroke-width="1.1" stroke-linejoin="round"/>'+eye(51.6,17.4,2.4)+'<circle cx="58.4" cy="19.6" r="1.1" fill="none" stroke="'+INK+'" stroke-width="1"/>'+
      '<path d="M14 20H9" stroke="'+INK+'" stroke-width="1.2"/><g fill="none" stroke="'+INK+'" stroke-width=".95" stroke-linecap="round"><path d="M9 20L5 14.6M9 20L4 17.6M9 20L4 22.4M9 20L5 25.4M11 20L7.6 13.8M11 20L7.6 26.2"/></g>'; },
  tai:function(c,id){ return '<g fill="none" stroke="'+c[1]+'" stroke-width="2.2" stroke-linecap="round"><path d="M34 15C26 12 20 15 10 12M34 17.4C26 17 18 19.6 8 18.4M34 19.6C26 21 20 24 10 23.6M34 21.4C28 24.4 22 28.6 14 29"/></g>'+
    '<g fill="none" stroke="'+INK+'" stroke-width="1.1" stroke-linecap="round"><path d="M36 21C34 26 30 28 27 30c-2 1-3.4-.4-2.2-2l.6 1.4M38 22c0 4-1.6 7-4 9c-1.6 1.2-3.2 0-2.4-1.8l.8 1.2"/></g>'+
    '<circle cx="41" cy="16" r="7.2" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.4"/>'+gloss('M36 13.4C37.6 10.6 40.6 9.4 43 9.8C40.6 11 38.6 12.6 37.4 15Z')+eye(44,15.6,1.6)+'<path d="M48.2 16H60" stroke="'+INK+'" stroke-width="1"/>'; },
  inch:function(c,id){ var d='M30 20C30 15 44 13 56 16C60 17 62 19 62 20C62 21 60 23 56 24C44 27 30 25 30 20Z';
    return '<path d="M30 20L24 20" stroke="'+INK+'" stroke-width="1"/><g fill="none" stroke="'+c[1]+'" stroke-width="1.8" stroke-linecap="round"><path d="M20 18C14 15 10 16 5 13M20 19.4C14 18.6 9 20 4 18.6M20 20.6C14 21.4 9 20 4 21.4M20 22C14 25 10 24 5 27"/></g>'+
      '<path d="M18 20C18 17.4 20 16 22.6 16C24.6 16 25.4 18 25.4 20C25.4 22 24.6 24 22.6 24C20 24 18 22.6 18 20Z" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.1"/>'+body2(d,20,c,id,gloss('M36 17.6C42 16 50 15.8 56 17C50 17.4 42 18 36 19Z'))+eye(56,19,1.5)+assist(21,24,1)+assist(23,24); },
  troll:function(c,id){ var d='M6 20C10 11.5 30 10.5 46 12.6C52 13.6 55 16.4 55 20C55 23.6 52 26.4 46 27.4C30 29.5 10 28.5 6 20Z';
    return '<path d="M7 20L1.5 14.6L3 20L1.5 25.4Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.1" stroke-linejoin="round"/>'+lip('M53.4 22.8L63 32.4L58.6 36.4L49.4 26.6Z')+body2(d,20,c,id,gloss('M14 15.4C26 12.6 38 12.4 46 14C38 14.6 26 15.2 14 17.4Z'))+eye(48.4,17.6,2.3)+treble(22,28.2)+treble(38,28); },
  trsq:function(c,id){ /* σουπιά / καλαμάρι συρτής: μυτερός μανδύας μπροστά με δύο τριγωνικά πτερύγια, κεφάλι με μεγάλα μάτια, πλοκάμια πίσω και αγκίστρι ανάμεσά τους */
    var t='';
    [[-5.4,1.9],[-3,2.1],[-1,2.2],[1,2.2],[3,2.1],[5.4,1.9]].forEach(function(q,i){ var y=20+q[0]; t+='<path d="M22 '+(20+q[0]*0.35)+'C15 '+y+' 10 '+(y+(i%2?1.5:-1.5))+' 2 '+(y*1.06-1.2)+'" fill="none" stroke="'+c[0]+'" stroke-width="'+q[1]+'" stroke-linecap="round"/>'; });
    var m='M27 14.6C36 12.6 47 12.8 54 15.6L63 20L54 24.4C47 27.2 36 27.4 27 25.4Z';
    return t+'<path d="M11 21.2c-2.8 0-4.2 1.8-4.2 4.2c0 3.4 4.4 3.6 4.8.4l-1.4.8" fill="none" stroke="'+INK+'" stroke-width="1.5" stroke-linecap="round"/><path d="M22 20.4H11" stroke="'+INK+'" stroke-width=".8" stroke-dasharray="1.6 1.2"/>'+
      '<g fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.1" stroke-linejoin="round"><path d="M47 14.4L58 7.6L60 18.4Z"/><path d="M47 25.6L58 32.4L60 21.6Z"/></g>'+
      body2(m,20,c,id,'<g fill="'+INK+'" fill-opacity=".2"><circle cx="38" cy="16.4" r="1.1"/><circle cx="44" cy="17" r="1.3"/><circle cx="50" cy="17.6" r="1"/><circle cx="41" cy="22.6" r=".9"/></g>'+gloss('M31 15.6C38 14 46 14 52 15.8C46 16.2 38 16.6 31 17.6Z'))+
      '<path d="M20.4 20C20.4 15.6 23.4 14 27.4 14.6V25.4C23.4 26 20.4 24.4 20.4 20Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3"/>'+eye(24.4,17.4,2)+eye(24.4,22.6,2); },
  octo:function(c,id){ /* χταποδιέρα: πλαστικό σώμα πάνω σε μολυβένια βάση και στεφάνι από αγκίστρια πίσω-κάτω, με τις μύτες προς τα πάνω */
    var d='M18 15C18 10.4 28 8.6 40 9.2C50 9.8 57 12.4 58.4 16C57 19.6 50 21.2 40 21.4C28 21.6 18 20 18 15Z', cr='';
    [0,22,44,66,88,110,132].forEach(function(a){ cr+='<g transform="translate(17 26) rotate('+a+')"><path d="M0 1.2V9.4C0 12.6 3.8 12.6 3.8 9.6l-1 .6" fill="none" stroke="'+INK+'" stroke-width="1.15" stroke-linecap="round"/></g>'; });
    return cr+'<circle cx="17" cy="26" r="2.4" fill="#7d858c" stroke="'+INK+'" stroke-width="1.1"/><path d="M15 21.4L56 20.6C56 24.6 52 27 46 27H20C17 27 15 25 15 21.4Z" fill="#7d858c" stroke="'+INK+'" stroke-width="1.2" stroke-linejoin="round"/>'+
      body2(d,15,c,id,gloss('M24 12C32 10.6 44 10.6 52 12.2C44 12.6 32 13 24 14Z'))+eye(52,14.8,1.9)+'<circle cx="61.6" cy="16" r="1.3" fill="none" stroke="'+INK+'" stroke-width="1"/><path d="M58.4 16H60.3" stroke="'+INK+'" stroke-width="1"/>'; },
  skirt:function(c,id){ /* καλαμαράκι σιλικόνης συρτής: κεφαλή σφαίρα/κουκούλα δεξιά, φούστα με πλοκάμια αριστερά */
    var st='';
    [[-6,1.8],[-3.4,2],[-1,2.1],[1.2,2.1],[3.6,2],[6,1.8]].forEach(function(t,i){ var y=20+t[0]; st+='<path d="M40 '+(20+t[0]*0.45)+'C30 '+y+' 22 '+(y+(i%2?1.6:-1.6))+' 6 '+(y*1.06-1.2)+'" fill="none" stroke="'+(i%2?c[1]:c[0])+'" stroke-width="'+t[1]+'" stroke-linecap="round"/>'; });
    return '<path d="M62 20H50" stroke="'+INK+'" stroke-width="1"/>'+st+'<path d="M40 14.6C40 14.6 34 15.6 31 20C34 24.4 40 25.4 40 25.4Z" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.1" stroke-linejoin="round"/>'+
      '<path d="M40 14C46 13.4 51 16 51 20C51 24 46 26.6 40 26Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3"/>'+gloss('M42 15.8C45.4 15.6 48 16.8 49 18.6C46.6 17.6 44.2 17.2 42 17.4Z')+eye(46,19,1.7)+
      '<path d="M14 22.6c-3 0-4.4 2-4.4 4.6c0 3.6 4.6 3.8 5 .4l-1.4 .8" fill="none" stroke="'+INK+'" stroke-width="1.5" stroke-linecap="round"/>'; },
  feather:function(c,id){ /* φτερό συρτής: μικρή μεταλλική κεφαλή, φτερά προς τα πίσω */
    var f='';
    [[-5.5,c[0]],[-2.6,c[1]],[0,c[0]],[2.6,c[1]],[5.5,c[0]]].forEach(function(t){ var y=20+t[0]; f+='<path d="M41 20C34 '+(20+t[0]*0.5)+' 22 '+(y-1.4)+' 9 '+(y+t[0]*0.25)+'C20 '+(y+1.4)+' 33 '+(20+t[0]*0.3)+' 41 20Z" fill="'+t[1]+'" stroke="'+INK+'" stroke-width=".7" stroke-linejoin="round"/>'; });
    return '<path d="M62 20H50" stroke="'+INK+'" stroke-width="1"/>'+f+'<path d="M40 16.4C44 15.4 49 16.4 51 20C49 23.6 44 24.6 40 23.6Z" fill="#c0c6cc" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/>'+gloss('M42 17.4C45 17 48 17.8 49.4 19.4C46.8 18.8 44.4 18.6 42 18.8Z')+eye(46,19.2,1.5)+
      '<path d="M16 21.6c-2.6 0-3.8 1.8-3.8 4c0 3.2 4 3.4 4.4.4l-1.3.7" fill="none" stroke="'+INK+'" stroke-width="1.4" stroke-linecap="round"/>'; },
  spin:function(c,id){ return '<path d="M62 20H12" stroke="'+INK+'" stroke-width="1.1"/><circle cx="62" cy="20" r="1.4" fill="none" stroke="'+INK+'" stroke-width="1"/>'+
    '<ellipse cx="47" cy="14.6" rx="8" ry="4.2" transform="rotate(-18 47 14.6)" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.2"/>'+gloss('M42 15C43 12.6 46 11.2 50 11.4C47 12.4 44.6 13.6 43.4 15.6Z')+'<path d="M54 20L54.6 17.2" stroke="'+INK+'" stroke-width="1"/>'+
    '<circle cx="40" cy="20" r="2" fill="'+c[1]+'" stroke="'+INK+'" stroke-width=".9"/><circle cx="36.4" cy="20" r="1.5" fill="'+c[0]+'" stroke="'+INK+'" stroke-width=".9"/>'+
    '<path d="M20 16.6C26 16.4 31 17 34 18.4V21.6C31 23 26 23.6 20 23.4C18.6 23.4 18 22 18 20C18 18 18.6 16.6 20 16.6Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.2"/>'+gloss('M20 17.8C25 17.6 30 18 33 19C29 18.8 24.6 18.8 20.4 19.4Z')+treble(11,20,90); },
  sabiki:function(c,id){ var s='<path d="M3 9H56" stroke="'+INK+'" stroke-width="1.1"/><path d="M56 9V24" stroke="'+INK+'" stroke-width="1"/><path d="M53 24.4C53 23 54.6 22.6 56 22.6C57.4 22.6 59 23 59 24.4L58 31.6C57.6 33 54.4 33 54 31.6Z" fill="#7d858c" stroke="'+INK+'" stroke-width="1.1"/>';
    [10,20,30,40,49].forEach(function(x){ s+='<path d="M'+x+' 9V14" stroke="'+INK+'" stroke-width=".9"/><ellipse cx="'+x+'" cy="17" rx="1.6" ry="3.2" fill="'+c[0]+'" stroke="'+INK+'" stroke-width=".8"/><path d="M'+(x-.6)+' 18.6l-1.6 4.4" stroke="'+c[1]+'" stroke-width="1.2"/>'+
      '<path d="M'+x+' 20.2v3.4c0 2.2-2.8 2.2-2.8 0l.7.5" fill="none" stroke="'+INK+'" stroke-width="1" stroke-linecap="round"/>'; }); return s; },
  other:function(c,id){ /* άλλο: γενικό τεχνητό με διακεκομμένο περίγραμμα και «?» */
    var d='M10 20C14 12.6 30 11.6 44 13.4C50 14.2 54 16.6 54 20C54 23.4 50 25.8 44 26.6C30 28.4 14 27.4 10 20Z';
    return '<path d="M11 20L4 15L6 20L4 25Z" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.1" stroke-dasharray="2 1.6" stroke-linejoin="round"/><path d="'+d+'" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.4" stroke-dasharray="3 2"/>'+
      '<text x="32" y="25" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="'+c[0]+'">?</text><circle cx="55.6" cy="20" r="1.2" fill="none" stroke="'+INK+'" stroke-width="1"/>'; }
};

/* ---------- αξεσουάρ ---------- */
function swivelG(x,c,half){ return '<ellipse cx="'+(x-18)+'" cy="20" rx="4.6" ry="3" fill="none" stroke="'+INK+'" stroke-width="1.4"/>'+(half?'':'<ellipse cx="'+(x+18)+'" cy="20" rx="4.6" ry="3" fill="none" stroke="'+INK+'" stroke-width="1.4"/>')+
  '<path d="M'+(x-13.4)+' 20H'+(x-8)+'M'+(x+8)+' 20H'+(x+13.4)+'" stroke="'+INK+'" stroke-width="1.4"/><path d="M'+(x-9)+' 20C'+(x-9)+' 16 '+(x-4)+' 15 '+x+' 15C'+(x+4)+' 15 '+(x+9)+' 16 '+(x+9)+' 20C'+(x+9)+' 24 '+(x+4)+' 25 '+x+' 25C'+(x-4)+' 25 '+(x-9)+' 24 '+(x-9)+' 20Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3"/>'+gloss('M'+(x-6)+' 18C'+(x-5)+' 16.4 '+(x-2)+' 16 '+(x+2)+' 16C'+(x-1)+' 16.8 '+(x-4)+' 17.6 '+(x-5)+' 19Z'); }
var ACC={
  swivel:function(c){ return swivelG(32,c); },
  snap:function(c){ return swivelG(22,c,1)+'<path d="M35.4 20H44" stroke="'+INK+'" stroke-width="1.4"/><path d="M44 20C44 14 50 13 56 15C61 16.6 61 23.4 56 25C50 27 46 26 44 23.4L52 21.4" fill="none" stroke="'+c[1]+'" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M44 20C44 14 50 13 56 15C61 16.6 61 23.4 56 25C50 27 46 26 44 23.4L52 21.4" fill="none" stroke="'+INK+'" stroke-width=".6" stroke-opacity=".6"/>'; },
  ring:function(c){ return '<circle cx="29" cy="20" r="9" fill="none" stroke="'+INK+'" stroke-width="3.6"/><circle cx="29" cy="20" r="9" fill="none" stroke="'+c[0]+'" stroke-width="2.2"/><circle cx="35" cy="20" r="9" fill="none" stroke="'+INK+'" stroke-width="3.6" stroke-dasharray="40 17" stroke-dashoffset="-8"/><circle cx="35" cy="20" r="9" fill="none" stroke="'+c[0]+'" stroke-width="2.2" stroke-dasharray="40 17" stroke-dashoffset="-8"/>'; },
  sinker:function(c){ return '<circle cx="32" cy="7" r="2.2" fill="none" stroke="'+INK+'" stroke-width="1.3"/><path d="M32 9.2C24 18 22 24 22 27C22 32.6 26.6 35 32 35C37.4 35 42 32.6 42 27C42 24 40 18 32 9.2Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.4"/>'+gloss('M27 26C27.4 22 29.4 18 31.6 14.6C30.6 19 29.6 23 29.6 27Z'); },
  beads:function(c){ return '<path d="M4 20H60" stroke="'+INK+'" stroke-width="1"/>'+[20,32,44].map(function(x,i){ return '<circle cx="'+x+'" cy="20" r="5" fill="'+(i===1?c[1]:c[0])+'" stroke="'+INK+'" stroke-width="1.2"/>'+gloss('M'+(x-3)+' 18.4C'+(x-2.4)+' 16.4 '+(x-.6)+' 15.6 '+(x+1)+' 15.6C'+(x-.6)+' 16.6 '+(x-1.8)+' 17.6 '+(x-2)+' 19.4Z'); }).join(''); },
  float:function(c){ return '<path d="M4 20H18M46 20H60" stroke="'+INK+'" stroke-width="1"/><path d="M18 20C18 15 25 12.6 32 12.6C39 12.6 46 15 46 20C46 25 39 27.4 32 27.4C25 27.4 18 25 18 20Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3"/>'+
    '<path d="M32 12.6C39 12.6 46 15 46 20H32Z" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1"/><path d="M18 20C18 15 25 12.6 32 12.6V20Z" fill="#e85d4a" stroke="'+INK+'" stroke-width="1"/>'+gloss('M22 18.4C23.6 16 27 14.8 30.6 14.6C27.6 15.6 25 17 23.6 19Z'); }, /* 2/12/2026: φελλός */
  led:function(c){ return '<circle cx="32" cy="20" r="15" fill="'+c[0]+'" opacity=".22"/><rect x="14" y="15" width="36" height="10" rx="5" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3"/><rect x="40" y="15" width="10" height="10" rx="4" fill="#2f3c47" stroke="'+INK+'" stroke-width="1.3"/>'+gloss('M17 17.4C24 16.6 32 16.6 38 17.2C32 17.8 24 18.4 17 19.2Z')+'<circle cx="52.4" cy="20" r="1.4" fill="none" stroke="'+INK+'" stroke-width="1"/>'; },
  rig:function(c){ return '<path d="M32 3V29" stroke="'+INK+'" stroke-width="1.1"/><circle cx="32" cy="3" r="1.4" fill="none" stroke="'+INK+'" stroke-width="1"/>'+
    '<g fill="none" stroke="'+INK+'" stroke-width="1" stroke-linecap="round"><path d="M32 10H42v4.4c0 3-3.6 3-3.6 0l.8.6"/><path d="M32 19H22v4.4c0 3 3.6 3 3.6 0l-.8.6"/></g><circle cx="32" cy="10" r="1.3" fill="'+c[1]+'" stroke="'+INK+'" stroke-width=".7"/><circle cx="32" cy="19" r="1.3" fill="'+c[1]+'" stroke="'+INK+'" stroke-width=".7"/>'+
    '<path d="M32 29C28 31 27.4 33 27.4 34.4C27.4 37 29.4 38 32 38C34.6 38 36.6 37 36.6 34.4C36.6 33 36 31 32 29Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.2"/>'; },
  other:function(c){ return GEAR.other(c); }
};

/* ---------- εξοπλισμός ---------- */
var GEAR={
  rod:function(c){ return '<path d="M20 21L62 17.6" stroke="'+c[0]+'" stroke-width="2.6" stroke-linecap="round"/><path d="M20 21L62 17.6" stroke="#fff" stroke-opacity=".3" stroke-width=".7"/>'+
    '<rect x="2" y="18.4" width="13" height="6" rx="2.6" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.2"/><rect x="14.6" y="18.8" width="7.4" height="5" rx="1.2" fill="#3b4954" stroke="'+INK+'" stroke-width="1.1"/>'+
    [[28,20.6,2.2],[38,19.8,1.8],[47,19.1,1.5],[55,18.5,1.2]].map(function(g){ return '<path d="M'+g[0]+' '+(g[1]+.4)+'v2.4" stroke="'+INK+'" stroke-width="1"/><circle cx="'+g[0]+'" cy="'+(g[1]+2.8+g[2])+'" r="'+g[2]+'" fill="none" stroke="'+INK+'" stroke-width="1"/>'; }).join('')+
    '<circle cx="62.4" cy="17.6" r="1.1" fill="none" stroke="'+INK+'" stroke-width="1"/>'; },
  reel:function(c){ /* μουλινέ spinning από το πλάι: πέλμα πάνω (εκεί κουμπώνει στο καλάμι), σώμα, ρότορας, καρούλι με πετονιά, μανιβέλα με πόμολο */
    return '<rect x="22" y="2.6" width="22" height="3.6" rx="1.8" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.2"/><path d="M31 6.2L30 14.6H36L35 6.2Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.2" stroke-linejoin="round"/>'+
      '<path d="M50 23L55.4 31.6" stroke="'+INK+'" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="56.6" cy="33.4" rx="3.2" ry="4" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.2"/>'+
      '<path d="M29 14C40 12.6 48 15 50.4 21C52 27 47 31.6 39 31.6C33 31.6 28.6 29 27.6 24Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.4" stroke-linejoin="round"/>'+gloss('M31 16C38 15 44 16.4 47 19.4C42 18 36 17.6 31.4 18.4Z')+'<circle cx="41.4" cy="23" r="3" fill="none" stroke="'+INK+'" stroke-width="1.2"/><circle cx="41.4" cy="23" r="1" fill="'+INK+'"/>'+
      '<path d="M18 14.6L28.4 16.6V28.4L18 30.4Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/>'+
      '<rect x="7" y="16" width="11.4" height="13" rx="1.4" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.2"/><g stroke="#000" stroke-opacity=".2" stroke-width=".8"><path d="M7.4 19.4H18M7.4 22.4H18M7.4 25.4H18"/></g>'+
      '<ellipse cx="6.6" cy="22.5" rx="2" ry="7.6" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.2"/>'+
      '<path d="M8 14.4C10 9.6 18 8.6 24 13.6" fill="none" stroke="'+INK+'" stroke-width="2.4" stroke-linecap="round"/><path d="M8 14.4C10 9.6 18 8.6 24 13.6" fill="none" stroke="#c0c6cc" stroke-width="1.1" stroke-linecap="round"/>'; },
  line:function(c){ return '<path d="M46 20C52 20 54 12 58 12S62 16 62 18" fill="none" stroke="'+c[0]+'" stroke-width="1.4" stroke-linecap="round"/>'+
    '<rect x="17" y="9" width="30" height="22" fill="'+c[0]+'"/><g stroke="#000" stroke-opacity=".18" stroke-width=".8"><path d="M17 13L47 11M17 17L47 15M17 21L47 19M17 25L47 23M17 29L47 27"/></g><rect x="17" y="9" width="30" height="22" fill="none" stroke="'+INK+'" stroke-width="1.2"/>'+
    '<ellipse cx="16" cy="20" rx="3.4" ry="14" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.3"/><ellipse cx="48" cy="20" rx="3.4" ry="14" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.3"/><ellipse cx="16" cy="20" rx="1.3" ry="4" fill="'+INK+'" fill-opacity=".5"/>'; },
  leader:function(c){ return '<path d="M44 20C50 20 50 30 56 30S62 24 62 22" fill="none" stroke="'+INK+'" stroke-opacity=".6" stroke-width="1.1" stroke-linecap="round"/>'+
    '<rect x="22" y="11" width="22" height="18" fill="'+c[0]+'"/><g stroke="'+INK+'" stroke-opacity=".25" stroke-width=".7"><path d="M22 14.6H44M22 18.2H44M22 21.8H44M22 25.4H44"/></g>'+gloss('M23 12.4H43V14H23Z')+'<rect x="22" y="11" width="22" height="18" fill="none" stroke="'+INK+'" stroke-width="1.2"/>'+
    '<ellipse cx="21" cy="20" rx="3" ry="12" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.3"/><ellipse cx="45" cy="20" rx="3" ry="12" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.3"/><ellipse cx="21" cy="20" rx="1.1" ry="3.4" fill="'+INK+'" fill-opacity=".5"/>'; },
  hook:function(c){ var p='M36 8V25C36 33 24 33 23.4 25.6L23 20.6'; return '<circle cx="36" cy="5.4" r="2.6" fill="none" stroke="'+INK+'" stroke-width="3.6"/><circle cx="36" cy="5.4" r="2.6" fill="none" stroke="'+c[0]+'" stroke-width="2"/>'+
    '<path d="'+p+'" fill="none" stroke="'+INK+'" stroke-width="3.6" stroke-linecap="round"/><path d="'+p+'" fill="none" stroke="'+c[0]+'" stroke-width="2" stroke-linecap="round"/><path d="M23 20.6L26.4 24.4" stroke="'+INK+'" stroke-width="1.6" stroke-linecap="round"/>'; },
  set:function(c){ return '<path d="M20 12.6L62 9.2" stroke="'+c[0]+'" stroke-width="2.4" stroke-linecap="round"/><rect x="2" y="10" width="13" height="6" rx="2.6" fill="#c9a477" stroke="'+INK+'" stroke-width="1.2"/><rect x="14.6" y="10.4" width="7.4" height="5" rx="1.2" fill="#3b4954" stroke="'+INK+'" stroke-width="1.1"/>'+
    [[34,11.4,1.8],[45,10.6,1.5],[55,9.8,1.2]].map(function(g){ return '<path d="M'+g[0]+' '+(g[1]+.4)+'v2.2" stroke="'+INK+'" stroke-width="1"/><circle cx="'+g[0]+'" cy="'+(g[1]+2.6+g[2])+'" r="'+g[2]+'" fill="none" stroke="'+INK+'" stroke-width="1"/>'; }).join('')+
    '<g transform="translate(4.6 14.4) scale(.66)">'+GEAR.reel([DEF.reel[0],c[1]])+'</g>'; },
  other:function(c){ return '<path d="M26 9V6.4C26 5 27 4 28.4 4H35.6C37 4 38 5 38 6.4V9" fill="none" stroke="'+INK+'" stroke-width="1.8"/><rect x="8" y="9" width="48" height="26" rx="3" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.4"/>'+
    '<path d="M8 17H56" stroke="'+INK+'" stroke-width="1.2"/><rect x="28" y="14.6" width="8" height="5" rx="1" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1"/>'+gloss('M11 11H53V13H11Z'); },
  gun:function(c){ return '<path d="M4 13H62" stroke="'+INK+'" stroke-width="1.3"/><path d="M60.6 11.4L63.4 13L60.6 14.6Z" fill="'+INK+'"/><rect x="10" y="15" width="46" height="5.4" rx="2.6" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3"/>'+
    '<path d="M50 15.4C47 10 44 10 41 15.4M47 15.4C45 11.6 43 11.6 41.6 15.4" fill="none" stroke="'+c[1]+'" stroke-width="1.8" stroke-linecap="round"/><path d="M22 20.4L18.6 32C18.2 33.6 19 34.4 20.6 34.4H24C25.4 34.4 26 33.6 26 32.4L27 20.4Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3"/><path d="M27.4 20.4C27.6 24 29.6 25 31.4 24" fill="none" stroke="'+INK+'" stroke-width="1.2"/>'+gloss('M12 16.4H54V17.4H12Z'); },
  shaft:function(c){ return '<path d="M4 20H56" stroke="'+INK+'" stroke-width="3"/><path d="M4 20H56" stroke="'+c[0]+'" stroke-width="1.8"/><path d="M56 18.2L62.6 20L56 21.8Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1" stroke-linejoin="round"/><path d="M52 19L44 15.2" stroke="'+INK+'" stroke-width="1.4" stroke-linecap="round"/>'+
    '<path d="M14 18.6L16 15.6M20 18.6L22 15.6" stroke="'+INK+'" stroke-width="1.6" stroke-linecap="round"/>'; },
  band:function(c){ return '<path d="M10 12C30 12 44 13 50 20C44 27 30 28 10 28" fill="none" stroke="'+INK+'" stroke-width="4.6" stroke-linecap="round"/><path d="M10 12C30 12 44 13 50 20C44 27 30 28 10 28" fill="none" stroke="'+c[0]+'" stroke-width="3" stroke-linecap="round"/>'+
    '<path d="M48 16.6C52 17 54 18.4 56 20C54 21.6 52 23 48 23.4" fill="none" stroke="'+c[1]+'" stroke-width="2" stroke-linecap="round"/><rect x="5" y="9.6" width="6" height="5" rx="1.4" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1"/><rect x="5" y="25.4" width="6" height="5" rx="1.4" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1"/>'; },
  float:function(c){ return '<path d="M4 30C10 28 14 32 20 30S30 28 36 30S46 32 52 30S60 28 62 30" fill="none" stroke="#5b9bd5" stroke-width="1.4"/><path d="M33 8V18" stroke="'+INK+'" stroke-width="1.2"/><path d="M33 8L42 10.6L33 13.2Z" fill="#d6332b" stroke="'+INK+'" stroke-width=".9"/>'+
    '<path d="M16 24C16 20 22 18 33 18C44 18 50 20 50 24C50 28 44 30 33 30C22 30 16 28 16 24Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.4"/><path d="M16.8 25.4C24 27.4 42 27.4 49.2 25.4" fill="none" stroke="'+c[1]+'" stroke-width="2.2"/>'+gloss('M20 21.6C26 20 40 20 46 21.6C40 22 26 22.4 20 23Z'); },
  fins:function(c){ /* βατραχοπέδιλα: δύο πτερύγια το ένα πίσω από το άλλο, τσέπη ποδιού και μακριά λάμα */
    function fin(dy,op){ return '<g transform="translate(0 '+dy+')" opacity="'+op+'"><path d="M20 14.6L58 9.4C61.6 14 61.6 22 58 26.6L20 25.4Z" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/><g stroke="'+INK+'" stroke-opacity=".3" stroke-width=".9"><path d="M24 17L56 13.4M24 23L56 22.6"/></g>'+
      '<path d="M6 15C6 12.6 8 11.6 11 11.6H21V28.4H11C8 28.4 6 27.4 6 25Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3"/><ellipse cx="11" cy="20" rx="2.4" ry="4.4" fill="'+INK+'" fill-opacity=".55"/></g>'; }
    return fin(-5.4,1)+fin(5.4,1); },
  mask:function(c){ return '<path d="M4 18C10 12 18 12 18 12M60 18C54 12 46 12 46 12" fill="none" stroke="'+INK+'" stroke-width="3"/><path d="M14 11H50C54 11 56 13.6 55 17.4L53 25C52 28 49.6 29 47 29H38C36 29 35 27.4 32 27.4S28 29 26 29H17C14.4 29 12 28 11 25L9 17.4C8 13.6 10 11 14 11Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.4"/>'+
    '<path d="M15 14H29.6V24.6C28 24.6 27 25.6 26 25.6H18C16.4 25.6 15 24.4 14.6 22.8L13.6 17C13.4 15.4 14 14 15 14ZM49 14H34.4V24.6C36 24.6 37 25.6 38 25.6H46C47.6 25.6 49 24.4 49.4 22.8L50.4 17C50.6 15.4 50 14 49 14Z" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.1"/>'+gloss('M16 15.4H24L18 21Z')+gloss('M36 15.4H44L38 21Z'); },
  suit:function(c){ return '<path d="M24 6C26 8 29 9 32 9S38 8 40 6L50 9L58 26L52 28.4L46 18V36H18V18L12 28.4L6 26L14 9Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.4" stroke-linejoin="round"/>'+
    '<path d="M18 22H46V26H18Z" fill="'+c[1]+'"/><path d="M32 9V36" stroke="'+INK+'" stroke-width="1" stroke-dasharray="1.6 1.2"/><path d="M24 6C26 8 29 9 32 9S38 8 40 6" fill="none" stroke="'+INK+'" stroke-width="1.4"/>'; },
  weights:function(c){ return '<path d="M3 21H61" stroke="'+c[1]+'" stroke-width="4.4"/><path d="M3 21H61" stroke="'+INK+'" stroke-width=".7" stroke-opacity=".6"/><rect x="50" y="16.6" width="9" height="9" rx="1.4" fill="#c0c6cc" stroke="'+INK+'" stroke-width="1.2"/>'+
    [12,24,36].map(function(x){ return '<rect x="'+x+'" y="14" width="9" height="14" rx="2" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3"/>'+gloss('M'+(x+1.4)+' 15.6H'+(x+3)+'V26H'+(x+1.4)+'Z'); }).join(''); },
  knife:function(c){ return '<path d="M30 16H58C60 16 62 18 62 18L58 22C56 24 50 25 30 25Z" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.3" stroke-linejoin="round"/><path d="M34 18.6H56" stroke="'+INK+'" stroke-opacity=".35" stroke-width=".9"/>'+
    '<g stroke="'+INK+'" stroke-width=".9"><path d="M34 25V23.4M37 25V23.4M40 25V23.4M43 25V23.4"/></g><rect x="27" y="13" width="3.4" height="15" rx="1" fill="'+INK+'"/><path d="M6 17H27V24H6C4 24 3 22.6 3 20.5S4 17 6 17Z" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.3"/><g stroke="#000" stroke-opacity=".25" stroke-width="1"><path d="M10 17.4V23.6M15 17.4V23.6M20 17.4V23.6"/></g>'; },
  watch:function(c){ return '<path d="M25 4H39L37 12H27ZM25 36H39L37 28H27Z" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1.2" stroke-linejoin="round"/><circle cx="32" cy="20" r="11" fill="'+c[0]+'" stroke="'+INK+'" stroke-width="1.4"/><circle cx="32" cy="20" r="8" fill="#eef3f6" stroke="'+INK+'" stroke-width="1"/>'+
    '<path d="M32 20V14.6M32 20L36 22" stroke="'+INK+'" stroke-width="1.3" stroke-linecap="round"/><path d="M43 18.6H45V21.4H43" fill="'+c[1]+'" stroke="'+INK+'" stroke-width="1"/>'; }
};

function tkArt(type,kind,cols){ var id='tka'+(++uid), defs=[], dflt=type==='lure'&&DEFL[kind]?[paint(DEFL[kind][0],'#5b7d91',defs,id+'d'),paint(DEFL[kind][1],'#e7eef2',defs,id+'e')]:(DEF[type]||DEF.lure), c0=(cols&&cols[0])||null, c1=(cols&&cols[1])||null;
  if(c1==='none') c1=null; var c=[paint(c0,dflt[0],defs,id+'a'),paint(c1,c0&&!c1?paint(c0,dflt[0],defs,id+'c'):dflt[1],defs,id+'b')];
  /* ένα μόνο χρώμα σε τεχνητό: η κοιλιά λίγο πιο ανοιχτή, για να φαίνεται το σχήμα */
  if(c0&&!c1&&type==='lure'&&/^#[0-9a-f]{6}$/i.test(c[0])) c[1]=mix(c[0],0.45);
  if(type==='lure'&&kind==='head'){ if(!c0) c[0]='#8d969e'; if(!c1) c[1]='#7fd0e8'; } /* ζόκα χωρίς χρώμα: μολύβι με γαλάζιο μάτι */
  var body=type==='lure'?(LURE[kind]||LURE.other)(c,id):type==='acc'?(ACC[kind]||ACC.swivel)(c,id):(GEAR[type]||GEAR.other)(c,id);
  /* πιο χοντρές γραμμές (29/11): στο μικρό πλακίδιο του κινητού οι λεπτές λεπτομέρειες χάνονταν */
  body=body.replace(/stroke-width="([\d.]+)"/g,function(m,v){ v=+v; return 'stroke-width="'+(v<=2.2?Math.round(v*1.25*100)/100:v)+'"'; });
  return '<svg class="tkart" viewBox="0 0 64 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+(defs.length?'<defs>'+defs.join('')+'</defs>':'')+body+'</svg>'; }
B.tkArt=tkArt; B.tkArt.LURE=Object.keys(LURE); B.tkArt.ACC=Object.keys(ACC); B.tkArt.GEAR=Object.keys(GEAR);

/* 3/12/2026 (Dinos): εικόνες 3D (img/tk3/, από ChatGPT με κωδικούς χρώματος: πλάτη κόκκινη, κοιλιά μπλε· tools/tackle-art/mk3d.py).
   Τεχνητά (και νήμα): η εφαρμογή τα βάφει με τα χρώματα του χρήστη — δύο στρώματα χρώματος με μάσκα (πλάτη / κοιλιά)
   και από πάνω η εικόνα με mix-blend-mode:hard-light (γκρι 50% = το χρώμα όπως είναι, πιο σκούρο = σκιά, πιο ανοιχτό = γυαλάδα).
   Τα υπόλοιπα (καλάμι, μηχανή, αξεσουάρ, ψαροντούφεκο) σε φυσικά χρώματα. Όπου λείπει εικόνα, μένει το SVG (tkArt). */
var T3L={jig:'metal-jig',slow:'slow-pitch-jig',micro:'micro-jig',minnow:'minnow',popper:'popper',pencil:'stickbait',crank:'crankbait',jerk:'jerkbait',
  soft:'soft-plastic',head:'jig-head',spoon:'spoon',egi:'squid-jig',octo:'octopus-jig',tai:'tai-rubber',inch:'inchiku',troll:'trolling-plug',trsq:'trolling-squid',
  skirt:'trolling-skirt',feather:'trolling-feather',spin:'spinner',vib:'vibration',sabiki:'sabiki',other:'other'};
var T3={}; /* type → όνομα αρχείου για τα «σταθερά» (χωρίς βάψιμο)· γεμίζει στο τέλος (ό,τι υπάρχει) */
var T3PAINT={line:'g-line'}; /* μη τεχνητά που βάφονται (το νήμα με το χρώμα του) */
var T3HOLO='linear-gradient(100deg,#f66,#fd6 25%,#6f6 50%,#6cf 75%,#c6f)';
function css3(k,fb){ if(!k) return fb; if(k==='holo') return T3HOLO; if(/^#[0-9a-f]{3,8}$/i.test(k)) return k; return HEX[k]||fb; }
function tkArt3d(type,kind,cols){
  var base=B.tk3Base||'../img/tk3/', paintIt=(type==='lure'&&kind!=='other')||!!T3PAINT[type]; /* «Άλλο» τεχνητό: σταθερή εικόνα (σύμβολο) */
  var name=type==='lure'?T3L[kind||'other']:type==='acc'?(T3['acc-'+(kind||'swivel')]||(kind==='other'?T3.other:null)):paintIt?T3PAINT[type]:T3[type];
  if(!name||!B.tkArt.HAS3D[name]) return null;
  if(!paintIt) return '<span class="tk3 fix"><img src="'+base+name+'.webp" alt="" loading="lazy" decoding="async"></span>';
  var dl=type==='lure'&&DEFL[kind]?DEFL[kind]:null, d0=dl?css3(dl[0],'#5b7d91'):(DEF[type]||DEF.lure)[0], d1=dl?css3(dl[1],'#e7eef2'):(DEF[type]||DEF.lure)[1];
  var c0=(cols&&cols[0])||null, c1=(cols&&cols[1])||null; if(c1==='none') c1=null;
  var a=css3(c0,d0), b=c1?css3(c1,d1):(c0?(/^#[0-9a-f]{6}$/i.test(a)?mix(a,0.45):a):d1);
  if(type==='lure'&&kind==='head'){ if(!c0) a='#8d969e'; if(!c1) b='#1f262c'; } /* 4/12/2026 (Dinos): το μάτι της ζόκας σκούρο, όχι γαλάζιος δίσκος */
  var glow=c0==='glow'||c1==='glow', m="url('"+base+name+"-m.webp')";
  /* lure-glow (1.14.149, υπόσχεση 3–4/12): ίδιο χρώμα πλάτη και κοιλιά → έβγαινε αχνή γραμμή στη μέση (η άκρη των δύο μασκών είναι μισοδιάφανη και
     από τις δύο μεριές). Τότε και τα δύο στρώματα παίρνουν την ένωση των μασκών (.same): στη ραφή η κάλυψη πάει ~94%, η γραμμή δεν φαίνεται. */
  var same=a===b;
  return '<span class="tk3'+(glow?' glow':'')+(same?' same':'')+'" style="--m:'+m+'"><i style="background:'+a+'"></i><i style="background:'+b+'"></i><img src="'+base+name+'.webp" alt="" loading="lazy" decoding="async"></span>'; }
B.tkArt3d=tkArt3d; B.tkArt.HAS3D={};
/* m-tk-accshape: σχήματα φελλού / βαριδιού, κάθετα 5:7 (img/tk3/a-<είδος>-<σχήμα>, tools/tackle-art/mkshape.py). Δύο ΣΤΑΘΕΡΕΣ θέσεις: πάνω = κορυφή φελλού / 2ο χρώμα βαριδιού, κάτω = σώμα / κύριο χρώμα·
   το «άβαφο» και το «Άλλο…» δεν μετακινούν την άλλη θέση. Μπουλντό διάφανο χωρίς χρώμα, βαμμένο με χρώμα. Φελλός χωρίς σχήμα αλλά με χρώμα: οβάλ στα χρώματά του. any: και χωρίς χρώμα (πλακίδια). */
var LEAD='#8f9396';
function slotHex(v,d){ v=String(v||''); if(!v) return d; if(v==='lead') return LEAD; if(v.charAt(0)==='='){ var k=null; try{ k=B.lure&&B.lure.colorKeys?B.lure.colorKeys(v.slice(1)):null; }catch(x){} v=k&&k[0]||''; } return HEX.hasOwnProperty(v)&&HEX[v]?HEX[v]:v==='holo'?'#b9c4e6':d; }
function tkShpArt(x,any){ var k=x&&x.kind, v=String(x&&x.shp||''), c1=x&&x.cl||'', c2=x&&x.cl2||''; if(k!=='float'&&k!=='sinker') return null; if(!B.tkArt.HAS3D['a-'+k+'-'+v]){ if(any||k!=='float'||!(c1||c2)) return null; v='oval'; }
  var base=B.tk3Base||'../img/tk3/', n='a-'+k+'-'+v, top, bot, gl=x.glow?' glow':'';
  if(v==='bubble'){ var p=[c1,c2].map(function(c){ return c==='clear'?'':c; }); if(!p[0]&&!p[1]) return '<span class="tk3 v fix'+gl+'"><img src="'+base+n+'.webp" alt="" loading="lazy" decoding="async"></span>'; n+='-c'; c1=p[0]||p[1]; c2=p[1]||p[0]; }
  if(k==='float'){ top=slotHex(c1,'#a9b7bf'); bot=slotHex(c2,'#f1f4f5'); } else { bot=slotHex(c1,LEAD); top=c2?slotHex(c2,LEAD):bot; }
  return '<span class="tk3 v'+(top===bot?' same':'')+gl+'" style="--m:url(\''+base+n+'-m.webp\')"><i style="background:'+top+'"></i><i style="background:'+bot+'"></i><img src="'+base+n+'.webp" alt="" loading="lazy" decoding="async"></span>'; }
B.tkShpArt=tkShpArt;
/* 4/12/2026 (Dinos, mockup «New item»): τετράγωνες εικόνες για τις κάρτες «Είδος» (img/tk3/k-<είδος>.webp, ChatGPT).
   Το κύριο νήμα βάφεται (κωδικός χρώματος), τα άλλα σε φυσικά χρώματα. Όπου λείπει εικόνα: null → η κάρτα κρατά το artOf. */
var KLINE='#7fd03a';
function tkKindArt(type){ var base=B.tk3Base||'../img/tk3/', n='k-'+type; if(!B.tkArt.HAS3D[n]) return null;
  var img='<img src="'+base+n+'.webp" alt="" loading="lazy" decoding="async">';
  if(type==='line') return '<span class="tk3 k" style="--m:url(\''+base+n+'-m.webp\')"><i style="background:'+KLINE+'"></i><i style="background:'+KLINE+'"></i>'+img+'</span>';
  return '<span class="tk3 k fix">'+img+'</span>'; }
B.tkKindArt=tkKindArt;
/* ποια αρχεία υπάρχουν (γράφεται από το tools/tackle-art/mk3d-all.py) */
/*@@T3LIST*/B.tkArt.HAS3D={"a-float-bombarda":1,"a-float-bubble":1,"a-float-bubble-c":1,"a-float-cigar":1,"a-float-oval":1,"a-float-pear":1,"a-float-round":1,"a-float-stick":1,"a-float-waggler":1,"a-sinker-ball":1,"a-sinker-bell":1,"a-sinker-bomb":1,"a-sinker-diamond":1,"a-sinker-egg":1,"a-sinker-flat":1,"a-sinker-grip":1,"a-sinker-hex":1,"a-sinker-pear":1,"a-sinker-pyramid":1,"a-sinker-split":1,"a-sinker-torpedo":1,"crankbait":1,"g-acc-beads":1,"g-acc-float":1,"g-acc-led":1,"g-acc-rig":1,"g-acc-ring":1,"g-acc-sinker":1,"g-acc-snap":1,"g-acc-swivel":1,"g-band":1,"g-fins":1,"g-float":1,"g-gun":1,"g-hook":1,"g-knife":1,"g-leader":1,"g-line":1,"g-ll":1,"g-mask":1,"g-net":1,"g-other":1,"g-reel":1,"g-rod":1,"g-set":1,"g-shaft":1,"g-suit":1,"g-trap":1,"g-watch":1,"g-weights":1,"inchiku":1,"jerkbait":1,"jig-head":1,"k-acc":1,"k-hook":1,"k-leader":1,"k-line":1,"k-ll":1,"k-lure":1,"k-net":1,"k-other":1,"k-reel":1,"k-rod":1,"k-set":1,"k-trap":1,"metal-jig":1,"micro-jig":1,"minnow":1,"octopus-jig":1,"other":1,"popper":1,"sabiki":1,"slow-pitch-jig":1,"soft-plastic":1,"spinner":1,"spoon":1,"squid-jig":1,"stickbait":1,"tai-rubber":1,"trolling-feather":1,"trolling-plug":1,"trolling-skirt":1,"trolling-squid":1,"vibration":1};
T3['acc-beads']='g-acc-beads';T3['acc-float']='g-acc-float';T3['acc-led']='g-acc-led';T3['acc-rig']='g-acc-rig';T3['acc-ring']='g-acc-ring';T3['acc-sinker']='g-acc-sinker';T3['acc-snap']='g-acc-snap';T3['acc-swivel']='g-acc-swivel';T3['band']='g-band';T3['fins']='g-fins';T3['float']='g-float';T3['gun']='g-gun';T3['hook']='g-hook';T3['knife']='g-knife';T3['leader']='g-leader';T3['ll']='g-ll';T3['mask']='g-mask';T3['net']='g-net';T3['other']='g-other';T3['reel']='g-reel';T3['rod']='g-rod';T3['set']='g-set';T3['shaft']='g-shaft';T3['suit']='g-suit';T3['trap']='g-trap';T3['watch']='g-watch';T3['weights']='g-weights';/*@@T3END*/
})();
