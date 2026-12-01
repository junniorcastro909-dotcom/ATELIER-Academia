// ATELIER AI evaluation API — Node.js 20+, no extra dependencies
// Keep OPENAI_API_KEY on the server. Never put it in index.html.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || 'gpt-6.2-astra';
const rubric = [
  {name:'Proporciones y observación',max:20},
  {name:'Perspectiva y estructura',max:20},
  {name:'Volumen y construcción',max:20},
  {name:'Luz y sombras',max:20},
  {name:'Composición y presentación',max:20}
];
const schema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    total: { type: 'integer' }, level: { type: 'string' }, summary: { type: 'string' },
    criteria: { type: 'array', items: { type: 'object', additionalProperties: false,
      properties: { name: { type: 'string' }, score: { type: 'integer' }, max: { type: 'integer' }, feedback: { type: 'string' } },
      required: ['name', 'score', 'max', 'feedback'] } },
    strengths: { type: 'array', items: { type: 'string' } },
    improvements: { type: 'array', items: { type: 'string' } },
    next_exercise: { type: 'string' }, photo_quality_note: { type: 'string' }
  },
  required: ['total', 'level', 'summary', 'criteria', 'strengths', 'improvements', 'next_exercise', 'photo_quality_note']
};
function send(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS'});res.end(JSON.stringify(obj));}
const server=http.createServer(async(req,res)=>{
 if(req.method==='OPTIONS'){return send(res,204,{})}
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/index.html')){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'index.html')));}
 if(req.method==='GET'&&url.pathname==='/api/health')return send(res,200,{ok:true,model:MODEL,configured:!!API_KEY});
 if(req.method!=='POST'||url.pathname!=='/api/evaluate')return send(res,404,{error:'Ruta no encontrada'});
 if(!API_KEY)return send(res,503,{error:'Falta configurar OPENAI_API_KEY en el servidor'});
 try{
  let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>18*1024*1024)throw new Error('La solicitud es demasiado grande');}
  const body=JSON.parse(raw);if(typeof body.image!=='string'||!body.image.startsWith('data:image/'))return send(res,400,{error:'Falta una fotografía válida'});
  const prompt=`Actúa como instructor de dibujo artístico exigente, respetuoso y pedagógico. Evalúa SOLAMENTE lo que realmente se ve en la fotografía. No inventes detalles ni asumas que el dibujo representa perfectamente el objeto. Si la foto está borrosa, inclinada, recortada, sobreexpuesta o con poca luz, indícalo y reduce la confianza; no penalices injustamente los aspectos que no pueden juzgarse. El estudiante tiene nivel intermedio y usa únicamente lápiz HB.\nSemana: ${body.week||'No indicada'}\nEjercicio: ${body.mission||'No indicado'}\nObjetivo: ${body.goal||'Evaluación general'}\nNotas del estudiante: ${body.notes||'Ninguna'}\n\nAsigna puntuaciones de 0 al máximo en estos cinco criterios, exactamente con estos nombres y máximos: ${JSON.stringify(rubric)}. La suma debe ser exactamente el total sobre 100. Evalúa técnica y claridad, no talento ni valor personal. Ofrece observaciones concretas visibles, dos o tres fortalezas y prioridades accionables. El siguiente ejercicio debe atacar la debilidad principal y ser realizable con lápiz HB y papel. Si no puedes evaluar un criterio por la fotografía, dilo claramente y usa una puntuación prudente. El resultado debe ser constructivo, específico y en español.`;
  const api=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Authorization':`Bearer ${API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,input:[{role:'user',content:[{type:'input_text',text:prompt},{type:'input_image',image_url:body.image,detail:'high'}]}],text:{format:{type:'json_schema',name:'atelier_art_evaluation',strict:true,schema}},max_output_tokens:1800})});
  const data=await api.json();if(!api.ok)return send(res,502,{error:data.error?.message||'El proveedor de IA rechazó la solicitud'});
  let output=data.output_text;
  if(!output&&Array.isArray(data.output)){for(const item of data.output){for(const c of item.content||[]){if(c.type==='output_text')output=c.text;}}}
  if(!output)throw new Error('La IA no devolvió un informe legible');
  const result=JSON.parse(output);result.total=Math.max(0,Math.min(100,Math.round(result.total)));
  // Normalize rubric labels, bounds, and sum defensively.
  result.criteria=rubric.map((r,i)=>{const found=(result.criteria||[]).find(c=>c.name===r.name)||result.criteria?.[i]||{};return {name:r.name,max:r.max,score:Math.max(0,Math.min(r.max,Math.round(Number(found.score)||0))),feedback:String(found.feedback||'Sin observación específica.')}});
  result.total=result.criteria.reduce((s,c)=>s+c.score,0);
  send(res,200,{result});
 }catch(e){send(res,400,{error:e.message||'Error procesando la evaluación'});}
});
server.listen(PORT,()=>console.log(`ATELIER AI listo en http://localhost:${PORT}`));
