import fs from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Handshake, FileSignature, Apple, Clock, Monitor, UsersRound } from "lucide-react";

// Original, local teaching drawings. No remote assets are written.
const dir = "src/app/content/visuals/questions";
const icon = (Component, x, y, size, color = "#d1e4ec") =>
  `<g transform="translate(${x} ${y})">${renderToStaticMarkup(createElement(Component, { size, color, strokeWidth: 1.5 }))}</g>`;
const rect = (x,y,w,h,c,r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const circle = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const line = (d,c="#8fabb9",w=4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const gold="#ffc46d", teal="#70dfcd", pale="#d3e5ea", steel="#7899aa", dark="#20374c";
const drawings = {
  "judged": [0,1,2].map((i)=>{
    const x=64+i*122;
    return rect(x,50,102,76,steel,5)+rect(x+7,57,88,62,pale,3)+
      line(`M${x+15} 108 l24 -28 18 15 24 -28`,teal,4);
  }).join("")+icon(UsersRound,152,144,176,pale)+line("M61 264 H419",steel,5),
  "step-stool": rect(314,71,100,15,steel,4)+rect(323,46,26,25,gold,3)+rect(357,40,34,31,teal,3)+
    rect(112,212,131,14,steel,4)+rect(126,185,102,13,pale,4)+line("M131 197 L116 238 M222 197 L239 238",steel,7)+
    circle(204,83,17,gold)+line("M202 107 L186 150 L211 181 M188 149 L160 183 M201 112 L237 102 L286 81",pale,11),
  "control-room": [0,1,2].map(i=>icon(Monitor,58+i*124,67,110,teal)).join("")+
    rect(52,191,376,35,steel,8)+line("M81 235 H400",pale,5),
  "smooth": `<ellipse cx="240" cy="155" rx="133" ry="70" fill="#7899aa" stroke="${pale}" stroke-width="4"/>`+
    `<path d="M153 143 Q197 105 265 110" fill="none" stroke="#d3e5ea" stroke-width="12" stroke-linecap="round" opacity=".7"/>`,
  "netting": rect(46,224,388,19,"#79583e",5)+[0,1,2,3].map(i=>line(`M${100+i*90} 225 v-72 m0 38 l-21 -20 m21 6 l20 -23`,teal,7)).join("")+
    line("M66 224 V142 Q240 41 414 142 V224",pale,5)+
    Array.from({length:9},(_,i)=>line(`M${75+i*41} 143 V223`,steel,2)).join("")+
    [160,180,200].map(y=>line(`M66 ${y} H414`,steel,2)).join(""),
  "strength-test": rect(130,246,220,15,steel,6)+rect(212,38,30,211,pale,5)+rect(202,36,50,16,gold,5)+rect(214,69,25,128,dark,6)+rect(220,93,13,96,teal,4)+
    line("M252 208 L310 167 M298 153 L326 180",gold,12)+line("M263 82 l18 -15 M267 100 l25 -6",teal,3),
  "water-gun-game": rect(55,220,370,22,steel,7)+rect(310,65,95,145,pale,12)+circle(357,129,35,dark)+circle(357,129,24,gold)+circle(357,129,12,teal)+
    `<path d="M64 137 H140 L166 151 L149 165 H111 L97 195 H75 L86 159 H64Z" fill="${teal}"/>`+line("M165 151 Q235 118 315 130",pale,4),
  "goggles": line("M90 133 Q240 38 390 133",steel,16)+
    `<path d="M91 120 Q135 99 210 117 L226 134 L254 134 L270 117 Q345 99 389 120 L381 175 Q334 206 271 176 L251 151 H229 L209 176 Q146 206 99 175Z" fill="${pale}"/>`+
    `<path d="M108 130 Q151 115 205 130 L212 146 L195 166 Q150 182 115 164Z M272 130 Q329 115 371 130 L365 164 Q329 182 285 166 L268 146Z" fill="#438ba0"/>`,
  "excavator": rect(94,217,201,34,steel,17)+rect(107,224,174,19,dark,9)+rect(128,164,138,53,gold,8)+rect(132,113,74,54,gold,7)+rect(143,121,49,35,"#47849a",5)+
    line("M231 167 L287 85 L352 122",gold,22)+circle(287,85,10,steel)+line("M351 120 L367 175",gold,13)+
    `<path d="M351 172 L385 168 L404 200 Q380 218 350 202Z" fill="${steel}"/>`,
  "burnisher": rect(57,224,366,18,steel,5)+rect(106,199,270,23,pale,3)+
    `<g transform="rotate(-22 240 150)">`+rect(91,134,156,30,steel,14)+rect(101,139,130,9,pale,4)+line("M242 149 H323 Q345 149 357 176",pale,9)+circle(359,179,9,gold)+`</g>`,
  "cat-ears": line("M116 217 Q110 96 240 91 Q370 96 364 217",steel,13)+
    `<path d="M136 122 L139 47 Q185 61 207 104Z M273 104 Q295 61 341 47 L344 122Z" fill="${pale}" stroke="${steel}" stroke-width="4"/>`+
    `<path d="M150 100 L150 64 Q177 76 191 104Z M289 104 Q304 76 330 64 L330 100Z" fill="#e9a69b"/>`,
  "clock": icon(Clock,147,52,186,pale),
  "loaf": rect(66,224,348,20,steel,8)+
    `<path d="M83 199 Q77 141 122 115 Q174 76 253 94 Q321 104 369 153 Q403 184 377 211 Q346 230 125 218 Q94 215 83 199Z" fill="#c88b47" stroke="${gold}" stroke-width="4"/>`+
    line("M151 117 Q174 134 180 160 M202 105 Q226 128 230 152 M259 111 Q282 132 288 158",pale,8),
  "dozen": rect(56,53,368,197,steel,18)+Array.from({length:12},(_,i)=>{
    const x=91+(i%6)*60,y=104+Math.floor(i/6)*91;
    return `<ellipse cx="${x}" cy="${y}" rx="22" ry="33" fill="#f0d5af" stroke="#c4976e" stroke-width="3"/>`;
  }).join(""),
  "dig": rect(0,160,480,140,"#79583e")+line("M80 190 Q150 190 167 225 T296 249 T406 200","#372a24",22)+
    [115,237,365].map((x,i)=>{let y=[185,242,205][i];return circle(x,y,8,dark)+circle(x+15,y,6,dark)+circle(x+27,y,8,dark)+line(`M${x+10} ${y} l-8 -12 m8 12 l-9 12 m17 -12 l6 -12 m-6 12 l7 12`,dark,3)}).join(""),
  "iris": `<path d="M71 150 Q240 29 409 150 Q240 271 71 150Z" fill="${pale}"/>`+
    circle(240,150,57,"#8d794b")+circle(240,150,43,"#a39258")+circle(240,150,24,dark)+circle(225,133,7,pale),
  "tibia": `<path d="M166 47 Q197 36 228 47 L246 57 L241 78 L222 95 L215 155 L210 226 L219 251 L203 263 L185 247 L184 215 L180 158 L172 103 L151 77 L149 58Z" fill="#72c9bd" stroke="${pale}" stroke-width="4"/>`+
    `<path d="M275 79 Q289 72 299 85 L295 104 L287 118 L290 172 L300 233 L305 258 L292 272 L281 258 L280 229 L275 172 L268 115 L264 99Z" fill="${pale}" stroke="${steel}" stroke-width="4"/>`,
  "inch": rect(52,111,376,77,pale,8)+Array.from({length:13},(_,i)=>line(`M${66+i*29} 113 v${i%2?20:34}`,dark,3)).join("")+
    line("M66 207 H95 M66 199 V215 M95 199 V215",gold,4),
  "foot": rect(52,111,376,77,pale,8)+Array.from({length:13},(_,i)=>line(`M${66+i*29} 113 v${i%2?20:34}`,dark,3)).join("")+
    line("M66 207 H414 M66 199 V215 M414 199 V215",gold,4),
  "rubber": rect(70,97,340,80,"#303e49",20)+
    `<path d="M87 125 Q152 58 228 125 T384 125" fill="none" stroke="${steel}" stroke-width="12"/>`+
    line("M113 204 H366 M113 194 V214 M366 194 V214",teal,5),
  "glass": `<path d="M142 65 H338 L315 232 Q240 250 165 232Z" fill="#8bc9dc" fill-opacity=".45" stroke="${pale}" stroke-width="5"/>`+
    line("M165 89 L183 206 M316 89 L301 206",pale,4),
  "wink": `<path d="M69 151 Q140 86 211 151 Q140 205 69 151Z" fill="${pale}"/>`+
    circle(140,151,25,teal)+circle(140,151,12,dark)+line("M270 159 Q335 190 406 146",pale,8)+
    line("M297 169 l-7 13 M325 175 l-2 14 M354 171 l5 14",steel,4),
  "co-signer": icon(FileSignature,65,77,148,pale)+icon(FileSignature,267,77,148,teal)+line("M200 231 H280",gold,5),
  "convention": icon(Handshake,132,68,216,pale)+line("M118 235 H362",teal,5),
  "crisp": icon(Apple,143,53,190,gold)+line("M104 232 Q240 252 376 232",steel,5)
};
await fs.mkdir(dir,{recursive:true});
for(const [name,body] of Object.entries(drawings)){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#152b42"/><stop offset="1" stop-color="#31536c"/></linearGradient></defs><rect width="480" height="300" rx="20" fill="url(#bg)"/>${body}</svg>`;
  await fs.writeFile(`${dir}/review-${name}.svg`,svg);
}
