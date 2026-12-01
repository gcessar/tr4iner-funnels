const test=require('node:test'),assert=require('node:assert/strict');

// El chat pide la memoria al CRM, se la pasa al agente y guarda el turno que vio la persona.
process.env.GENESIS_CRM_API_URL='https://crm.test';
process.env.GENESIS_INTERNAL_SECRET='interno';
process.env.RUTA_CHAT_SECRET='agente';
delete process.env.VERCEL_ENV;
delete process.env.RUTA_CHAT_AGENDA_REAL;
const chat=require('../api/genesis/chat');

const LIBRES=[{inicio:'2026-10-20T16:00:00Z'},{inicio:'2026-10-21T19:00:00Z'}];
const OFRECIDOS=[
 {id:'h1',inicio:'2026-10-20T16:00:00.000Z',etiqueta:'Mar 20 · 11:00',larga:'martes, 20 de octubre, 11:00'},
 {id:'h2',inicio:'2026-10-21T19:00:00.000Z',etiqueta:'Mié 21 · 14:00',larga:'miércoles, 21 de octubre, 14:00'}
];

function simular({agente,historial=[{rol:'persona',texto:'hola'},{rol:'equipo',texto:'Hola, Ana.'}],horarios=LIBRES,reserva={ok:true,prueba:true},crmAgenda=200}){
 const llamadas={historial:0,agente:null,turnos:[],horarios:0,agendar:[],crmAgenda:[]};
 global.fetch=async(url,init={})=>{
  const responder=(status,body)=>({ok:status<400,status,text:async()=>JSON.stringify(body),json:async()=>body});
  if(url==='https://crm.test/api/genesis/session')return responder(200,{member:{email:'ana@x.com',nombre:'Ana Pérez',sexo:'Mujer'},progress:[],attribution:{utm_source:'YOUTUBE-AN',utm_campaign:'RUTA'}});
  if(url.startsWith('https://crm.test/api/genesis/chat-log?')){llamadas.historial++;return responder(200,{historial});}
  if(url==='https://crm.test/api/genesis/chat-log'){llamadas.turnos.push(JSON.parse(init.body));return responder(200,{ok:true});}
  if(url==='https://crm.test/api/genesis/chat-agenda'){llamadas.crmAgenda.push(JSON.parse(init.body));return responder(crmAgenda,crmAgenda===200?{ok:true,vendedor:'Martin Michelucci',leadId:'l1'}:{error:'caído'});}
  if(url.endsWith('/webhook/ruta-chat-horarios')){llamadas.horarios++;return responder(200,{horarios});}
  if(url.endsWith('/webhook/ruta-chat-agendar')){llamadas.agendar.push(JSON.parse(init.body));return responder(200,reserva);}
  if(url.endsWith('/webhook/ruta-chat')){llamadas.agente=JSON.parse(init.body);if(agente instanceof Error)throw agente;return responder(200,agente);}
  throw new Error('URL inesperada '+url);
 };
 return llamadas;
}
function pedir(mensaje='¿cuánto cuesta?',extra={}){
 const res={code:0,body:null,headers:{},status(c){this.code=c;return this;},json(b){this.body=b;return this;},setHeader(k,v){this.headers[k]=v;}};
 const req={method:'POST',body:Object.assign({mensaje,conversacion:'principal',zona:'America/Lima'},extra),headers:Object.assign({cookie:'tr4_genesis_session=abc','x-vercel-ip-country':'US'},extra.headers||{})};
 return {req,res};
}

test('el agente recibe la memoria del CRM y el turno se guarda con lo que vio la persona',async()=>{
 const llamadas=simular({agente:{mensaje:'Te cuento cómo es la sesión.',opciones:['¿Qué incluye?'],accion:'ninguna',calificacion:{nivel:'tibio'}}});
 const {req,res}=pedir();
 await chat(req,res);
 assert.equal(res.code,200);
 assert.equal(llamadas.historial,1);
 assert.deepEqual(llamadas.agente.historial,[{rol:'persona',texto:'hola'},{rol:'equipo',texto:'Hola, Ana.'}]);
 assert.match(llamadas.agente.sistema,/MATERIAL QUE PUEDES MOSTRAR/);
 assert.equal(llamadas.turnos.length,1);
 const turno=llamadas.turnos[0];
 assert.equal(turno.mensajeUsuario,'¿cuánto cuesta?');
 assert.equal(turno.mensajeEquipo,res.body.mensaje);
 assert.equal(turno.agente.mensaje,'Te cuento cómo es la sesión.');
 assert.match(turno.promptVersion,/^[0-9a-f]{10}$/);
 assert.equal(turno.error,undefined);
});

// 26-oct: el chat ya no vende el Plan Esencial ni da precios; lleva a la sesión.
test('al agente no le llega ningún precio ni el Plan Esencial como oferta',async()=>{
 const llamadas=simular({agente:{mensaje:'Hola.',accion:'ninguna'}});
 const {req,res}=pedir('hola');
 await chat(req,res);
 assert.doesNotMatch(llamadas.agente.sistema,/US\$\s*\d|precio_desde/);
 assert.doesNotMatch(llamadas.agente.sistema,/accion ofrecer_esencial|"ofrecer_esencial"/);
 // 17-nov: lo que ofrece es una persona del equipo por WhatsApp, no la sesión.
 assert.match(llamadas.agente.sistema,/LO QUE OFRECES[^\n]*\n- Seguir por WhatsApp con una persona del equipo/);
});

test('si el agente pide el Plan Esencial, no sale el botón de pago ni horarios: sale el WhatsApp',async()=>{
 const llamadas=simular({agente:{mensaje:'Te dejo el botón de pago del Esencial de US$77.',accion:'ofrecer_esencial',metodo_pago:'hotmart'}});
 const {req,res}=pedir('Quiero empezar');
 await chat(req,res);
 assert.equal(res.body.tarjeta.tipo,'whatsapp');
 assert.equal(llamadas.horarios,0);
 assert.doesNotMatch(res.body.mensaje,/77|Esencial/);
 assert.equal(llamadas.turnos[0].accion,'pasar_a_whatsapp');
});

test('ya agendada, el Plan Esencial tampoco sale y no se ofrecen horarios',async()=>{
 const llamadas=simular({agente:{mensaje:'Te dejo el Esencial.',accion:'ofrecer_esencial'}});
 const {req,res}=pedir('¿y el plan?',{mostrados:['agendo','esencial-hotmart']});
 await chat(req,res);
 assert.equal(res.body.tarjeta,null);
 assert.equal(llamadas.horarios,0);
 assert.match(res.body.mensaje,/Ya tienes tu sesión agendada/);
});

test('un precio escrito a mitad de la charla no llega: llega cómo se paga y el WhatsApp',async()=>{
 simular({agente:{mensaje:'Nuestros planes van desde US$400.',accion:'ninguna'}});
 const {req,res}=pedir('Quiero bajar grasa');
 await chat(req,res);
 assert.doesNotMatch(res.body.mensaje,/400/);
 assert.match(res.body.mensaje,/no son mensualidades/);
 assert.equal(res.body.tarjeta.tipo,'whatsapp');
 assert.match(res.body.ajuste,/nombraba un monto \(400\)/);
});

test('un precio junto a los horarios no llega y no se consultan horarios',async()=>{
 const llamadas=simular({agente:{mensaje:'Son 300 soles, ¿qué horario te queda?',accion:'proponer_horarios'}});
 const {req,res}=pedir('Quiero la sesión');
 await chat(req,res);
 assert.equal(llamadas.horarios,0);
 assert.doesNotMatch(res.body.mensaje,/300|soles/);
 assert.equal(res.body.tarjeta.tipo,'whatsapp');
});

test('si pregunta por el Esencial que vio antes, pasa a WhatsApp sin repetir el precio',async()=>{
 simular({agente:{mensaje:'El Esencial de US$77 lo ve el equipo contigo.',accion:'pasar_a_whatsapp',resumen_whatsapp:'Quiero el Plan Esencial que vi en el chat.'}});
 const {req,res}=pedir('Quiero el Esencial que me ofrecieron',{mostrados:['esencial-hotmart']});
 await chat(req,res);
 assert.equal(res.body.tarjeta.tipo,'whatsapp');
 assert.doesNotMatch(res.body.mensaje,/77/);
 assert.match(res.body.tarjeta.url,/Plan%20Esencial/);
});

test('si el agente falla, el turno queda marcado como error y la persona igual recibe respuesta',async()=>{
 const llamadas=simular({agente:new Error('timeout')});
 const {req,res}=pedir();
 await chat(req,res);
 assert.equal(res.code,200);
 assert.match(res.body.mensaje,/Se nos cortó/);
 assert.equal(llamadas.turnos.length,1);
 assert.equal(llamadas.turnos[0].error,true);
 assert.equal(llamadas.turnos[0].tarjeta.tipo,'whatsapp');
});

test('si el CRM no da el historial, el chat sigue sin memoria',async()=>{
 const llamadas=simular({agente:{mensaje:'Hola.',accion:'ninguna'}});
 const original=global.fetch;
 global.fetch=async(url,init)=>url.startsWith('https://crm.test/api/genesis/chat-log?')?Promise.reject(new Error('caído')):original(url,init);
 const {req,res}=pedir();
 await chat(req,res);
 assert.equal(res.code,200);
 assert.deepEqual(llamadas.agente.historial,[]);
});

test('aunque pida videollamada, el chat no agenda: le responde una persona por WhatsApp (17-nov)',async()=>{
 const llamadas=simular({agente:{mensaje:'¿Cuál te queda mejor?',accion:'proponer_horarios',calificacion:{nivel:'caliente',potencial:'alto',objetivo:'Ganar músculo'}}});
 const {req,res}=pedir('Quiero las videollamadas');
 await chat(req,res);
 assert.equal(llamadas.horarios,0);
 assert.equal(llamadas.agendar.length,0);
 assert.deepEqual(res.body.opciones,[]);
 assert.equal(res.body.tarjeta.tipo,'whatsapp');
 assert.match(res.body.tarjeta.resumen,/Te responde una persona del equipo de Anthoni/);
 assert.match(decodeURIComponent(res.body.tarjeta.url),/Escribo desde Estados Unidos\./);
});

test('si el agente promete horas, no pasan: sale el WhatsApp',async()=>{
 simular({agente:{mensaje:'Tenemos el jueves a las 19:00.',accion:'proponer_horarios'}});
 const {req,res}=pedir('¿Qué horarios hay?');
 await chat(req,res);
 assert.doesNotMatch(res.body.mensaje,/19:00/);
 assert.equal(res.body.tarjeta.tipo,'whatsapp');
});

test('al tocar un horario sin WhatsApp, se lo pide y no reserva todavía',async()=>{
 const llamadas=simular({agente:{mensaje:'Perfecto.',accion:'agendar',horario:'h1'}});
 const {req,res}=pedir('Mar 20 · 11:00',{eco:{horarios:OFRECIDOS}});
 await chat(req,res);
 assert.equal(llamadas.agendar.length,0);
 assert.match(res.body.mensaje,/WhatsApp/);
 assert.equal(res.body.eco.horario_elegido,'h1');
});

test('con horario y WhatsApp, el agente agenda la sesión por la API (en modo prueba)',async()=>{
 const llamadas=simular({agente:{mensaje:'Listo.',accion:'agendar',horario:'h1',whatsapp:'+51 999 888 777',resumen_caso:'Quiero bajar 8 kg y entreno en casa.',calificacion:{pais_iso:'PE'}}});
 const {req,res}=pedir('+51 999 888 777',{eco:{horarios:OFRECIDOS,horario_elegido:'h1'}});
 await chat(req,res);
 assert.equal(llamadas.agendar.length,1);
 const r=llamadas.agendar[0];
 assert.equal(r.prueba,true);
 assert.equal(r.start_time,'2026-10-20T16:00:00.000Z');
 assert.equal(r.whatsapp,'+51999888777');
 assert.equal(r.email,'ana@x.com');
 assert.equal(r.nombre,'Ana Pérez');
 assert.match(r.situacion,/^Quiero bajar 8 kg y entreno en casa\.\nDatos de su Ruta Tr4iner: /);
 assert.equal(r.tracking.salesforce_uuid,'ruta-chat-principal');
 assert.equal(r.tracking.utm_source,'YOUTUBE-AN');
 assert.equal(r.tracking.utm_medium,'RUTA-TR4INER');
 assert.equal(r.tracking.utm_campaign,'RUTA');
 // El CRM recibe la agenda para ponerla en el Kanban del closer.
 assert.equal(llamadas.crmAgenda.length,1);
 const c=llamadas.crmAgenda[0];
 assert.equal(c.prueba,true);
 assert.equal(c.inicio,'2026-10-20T16:00:00.000Z');
 assert.equal(c.whatsapp,'+51999888777');
 assert.equal(c.situacion,r.situacion);
 assert.equal(c.tracking.utm_medium,'RUTA-TR4INER');
 assert.equal(res.body.tarjeta.tipo,'agenda');
 assert.equal(res.body.tarjeta.escalon,'agendo');
 assert.equal(res.body.tarjeta.prueba,true);
 assert.match(res.body.mensaje,/Te agendé una sesión con un coach del equipo para el martes, 20 de octubre, 11:00/);
 assert.equal(llamadas.turnos[0].accion,'agendo');
});

test('el WhatsApp escrito sin código de país se completa con el país de la persona',async()=>{
 const llamadas=simular({agente:{mensaje:'Listo.',accion:'agendar',horario:'h2',calificacion:{pais_iso:'MX'}}});
 const {req,res}=pedir('Es el 55 4821 9037',{eco:{horarios:OFRECIDOS}});
 await chat(req,res);
 assert.equal(llamadas.agendar[0].whatsapp,'+525548219037');
});

test('si el horario elegido se ocupó, ofrece los que siguen libres y no reserva',async()=>{
 const llamadas=simular({agente:{mensaje:'Listo.',accion:'agendar',horario:'h1',whatsapp:'+51999888777'},horarios:[{inicio:'2026-10-21T19:00:00Z'},{inicio:'2026-10-22T14:00:00Z'}]});
 const {req,res}=pedir('+51999888777',{eco:{horarios:OFRECIDOS,horario_elegido:'h1'}});
 await chat(req,res);
 assert.equal(llamadas.agendar.length,0);
 assert.match(res.body.mensaje,/se acaba de ocupar/);
 assert.deepEqual(res.body.opciones,['Mié 21 · 14:00','Jue 22 · 09:00']);
});

test('con la reserva real, el CRM recibe el closer que asignó Calendly y la cita',async()=>{
 const llamadas=simular({agente:{mensaje:'Listo.',accion:'agendar',horario:'h1',whatsapp:'+51999888777'},
  reserva:{ok:true,prueba:false,invitee:'https://api.calendly.com/scheduled_events/E1/invitees/I1',evento:'https://api.calendly.com/scheduled_events/E1',closer:{nombre:'Martin Michelucci',email:'martin@tr4iner.com'},cancelar:'https://calendly.com/cancellations/I1',reprogramar:'https://calendly.com/reschedulings/I1'}});
 const {req,res}=pedir('+51999888777',{eco:{horarios:OFRECIDOS,horario_elegido:'h1'}});
 await chat(req,res);
 const c=llamadas.crmAgenda[0];
 assert.equal(c.prueba,false);
 assert.equal(c.inviteeUri,'https://api.calendly.com/scheduled_events/E1/invitees/I1');
 assert.deepEqual(c.closer,{nombre:'Martin Michelucci',email:'martin@tr4iner.com'});
 assert.equal(res.body.tarjeta.prueba,false);
 assert.equal(res.body.tarjeta.reprogramar,'https://calendly.com/reschedulings/I1');
});

test('si el CRM no registra la agenda, la persona igual ve su sesión confirmada',async()=>{
 simular({agente:{mensaje:'Listo.',accion:'agendar',horario:'h1',whatsapp:'+51999888777'},crmAgenda:500});
 const {req,res}=pedir('+51999888777',{eco:{horarios:OFRECIDOS,horario_elegido:'h1'}});
 await chat(req,res);
 assert.equal(res.body.tarjeta.tipo,'agenda');
 assert.match(res.body.mensaje,/Te agendé/);
});

test('si Calendly rechaza la reserva, sale el calendario del equipo',async()=>{
 simular({agente:{mensaje:'Listo.',accion:'agendar',horario:'h1',whatsapp:'+51999888777'},reserva:{ok:false,motivo:'error_calendly'}});
 const {req,res}=pedir('+51999888777',{eco:{horarios:OFRECIDOS,horario_elegido:'h1'}});
 await chat(req,res);
 assert.equal(res.body.tarjeta.destino,'calendly');
 assert.match(res.body.tarjeta.url,/salesforce_uuid=ruta-chat-principal/);
 assert.doesNotMatch(res.body.mensaje,/Te agendé/);
});

test('el agente muestra un testimonio de R2 y no lo repite',async()=>{
 simular({agente:{mensaje:'Te dejo el caso de Ana 👇',accion:'mostrar_video',video:'ana-briones'}});
 let {req,res}=pedir('Soy enfermera y no tengo tiempo');
 await chat(req,res);
 assert.equal(res.body.tarjeta.tipo,'video');
 assert.equal(res.body.tarjeta.escalon,'video:ana-briones');
 assert.equal(res.body.tarjeta.base,'https://video.mediatr4iner.com/testimonios/ana-briones-856509800/');
 simular({agente:{mensaje:'Mira este 👇',accion:'mostrar_video',video:'ana-briones'}});
 ({req,res}=pedir('¿otro?',{mostrados:['video:ana-briones','inventado']}));
 await chat(req,res);
 assert.equal(res.body.tarjeta,null);
});

test('un video que no existe no se muestra',async()=>{
 simular({agente:{mensaje:'Mira 👇',accion:'mostrar_video',video:'hellen-rodriguez'}});
 const {req,res}=pedir('¿resultados?');
 await chat(req,res);
 assert.equal(res.body.tarjeta,null);
 assert.match(res.body.ajuste,/no existe/);
});

test('si en el primer mensaje pregunta el precio, no se da el monto: le responde una persona',async()=>{
 simular({agente:{mensaje:'Los planes cuestan US$77 al mes.',accion:'ninguna'},historial:[]});
 const {req,res}=pedir('¿Cuánto cuesta?');
 await chat(req,res);
 assert.doesNotMatch(res.body.mensaje,/77/);
 assert.match(res.body.mensaje,/no son mensualidades/);
 assert.equal(res.body.tarjeta.tipo,'whatsapp');
});

test('un monto inventado (precio del Premium) no llega a la persona',async()=>{
 simular({agente:{mensaje:'El Premium cuesta US$197 al mes.',accion:'ninguna'}});
 const {req,res}=pedir('¿y el premium?');
 await chat(req,res);
 assert.doesNotMatch(res.body.mensaje,/197/);
});

test('ya agendada, no se ofrecen ni reservan más sesiones',async()=>{
 const llamadas=simular({agente:{mensaje:'Te muestro horarios.',accion:'proponer_horarios'}});
 const {req,res}=pedir('quiero otra',{mostrados:['agendo']});
 await chat(req,res);
 assert.equal(llamadas.horarios,0);
 assert.match(res.body.ajuste,/ya tiene la sesión agendada/);
});

// 6-nov: antes de los horarios, el aviso de la sesión, una sola vez.
test('el endpoint le pasa la memoria entera a las reglas: a la tercera respuesta sin paso, la pregunta de si quiere que la guíen',async()=>{
 const llamadas=simular({agente:{mensaje:'Llegar con hambre a la cena hace que te sirvas de más.\n¿Cuántas horas pasas sin comer?',accion:'ninguna'},
  historial:[{rol:'persona',texto:'Bajar grasa'},{rol:'equipo',texto:'Para bajar grasa hay que sostenerlo.\n¿Qué te cuesta más?'},{rol:'persona',texto:'La comida'},{rol:'equipo',texto:'Se ordena con porciones.\n¿Almuerzo o cena?'}]});
 const {req,res}=pedir('La cena',{headers:{'x-vercel-ip-country':'PE'}});
 await chat(req,res);
 assert.match(res.body.mensaje,/prefieres seguir por tu cuenta con tu Ruta\?$/);
 assert.deepEqual(res.body.opciones,['Quiero que me guíen','Sigo por mi cuenta']);
 assert.match(llamadas.agente.sistema,/SOBRE ESTE MENSAJE: Ya le hiciste 2 mensajes sin ofrecerle nada/);
});

test('las preguntas que el agente ya hizo le llegan aparte para que no las repita',async()=>{
 const llamadas=simular({agente:{mensaje:'Hola.',accion:'ninguna'},
  historial:[{rol:'persona',texto:'Bajar grasa'},{rol:'equipo',texto:'Vamos por partes.\n¿Qué es lo que más te cuesta hoy?'}]});
 const {req,res}=pedir('La comida');
 await chat(req,res);
 assert.match(llamadas.agente.sistema,/PREGUNTAS QUE YA LE HICISTE[^\n]*\n- ¿Qué es lo que más te cuesta hoy\?/);
});

// 6-nov (tarde): preguntó dos veces si era gratis y el agente iba a contestar lo mismo.
test('la segunda vez que pregunta si es gratis, el agente recibe la nota y no se repite la respuesta',async()=>{
 const anterior='Tu Ruta es gratis; el acompañamiento no.\n¿Quieres que te cuente cómo es?';
 const llamadas=simular({agente:{mensaje:anterior,accion:'ninguna'},
  historial:[{rol:'persona',texto:'Es gratis?'},{rol:'equipo',texto:anterior}]});
 const {req,res}=pedir('Es gratis?');
 await chat(req,res);
 assert.match(llamadas.agente.sistema,/SOBRE ESTE MENSAJE: Ya había preguntado si algo es gratis/);
 assert.match(res.body.mensaje,/Te lo digo directo/);
 assert.notEqual(res.body.mensaje,anterior);
});

// 18-nov: los países de lib/paises-fit4.js no pasan por el agente ni van a WhatsApp: Fit4.
test('desde una IP de Cuba, Nigeria o India el chat no llama al agente y lleva a Fit4',async()=>{
 for(const pais of ['CU','NG','IN']){
  const llamadas=simular({agente:{mensaje:'Hola.',accion:'ninguna'}});
  const {req,res}=pedir('hola',{headers:{'x-vercel-ip-country':pais}});
  await chat(req,res);
  assert.equal(res.code,200);
  assert.equal(llamadas.agente,null,pais);
  assert.equal(res.body.tarjeta.tipo,'fit4');
  assert.match(res.body.tarjeta.url,/^\/fit4(-va)?\?.*utm_medium=RUTA-TR4INER/);
  assert.doesNotMatch(JSON.stringify([res.body.mensaje,res.body.tarjeta]),/wa\.me|WhatsApp/i);
 }
});

test('Fit4 del lado del registro: VA a /fit4-va, el resto a /fit4, con su atribución',()=>{
 const ruta=require('../lib/ruta-chat');
 const va=ruta.enlaceFit4({nombre:'Ana',email:'a@b.com',atribucion:{utm_source:'IG',utm_campaign:'TR4INER-VA',fbclid:'x'}});
 assert.match(va,/^\/fit4-va\?/);
 assert.match(va,/utm_campaign=TR4INER-VA/);
 assert.match(va,/fbclid=x/);
 assert.match(va,/email=a@b\.com/);
 assert.match(va,/funnel=VA/);
 assert.match(ruta.enlaceFit4({atribucion:{utm_source:'MetaAds'}}),/^\/fit4\?.*funnel=AN/);
 assert.match(ruta.enlaceFit4(null),/^\/fit4\?/);
});

test('el agente no habla con los países de Fit4; la página monta el chat de Fit4',()=>{
 const disponible=require('../api/genesis/chat/disponible');
 for(const [pais,esperado] of [['CU',false],['VE',false],['NI',false],['HN',false],['IN',false],['ZA',false],['PE',true],['US',true],['MX',true],[undefined,true]]){
  const res={code:0,body:null,headers:{},status(c){this.code=c;return this;},json(b){this.body=b;return this;},setHeader(k,v){this.headers[k]=v;}};
  disponible({method:'GET',headers:pais?{'x-vercel-ip-country':pais}:{}},res);
  assert.equal(res.body.disponible,esperado,String(pais));
  assert.equal(res.body.fit4,!esperado,String(pais));
  assert.equal(res.headers['Cache-Control'],'private, no-store');
 }
});

// 1-dic: el atajo de Fit4 guardaba nada y respondía con la venta aun ante una crisis.
test('países de Fit4: cada turno queda guardado y una crisis recibe las líneas de ayuda, no Fit4',async()=>{
 let llamadas=simular({agente:{mensaje:'Hola.',accion:'ninguna'}});
 let {req,res}=pedir('hola',{headers:{'x-vercel-ip-country':'VE'}});
 await chat(req,res);
 assert.equal(res.body.tarjeta.tipo,'fit4');
 assert.equal(llamadas.turnos.length,1);
 assert.equal(llamadas.turnos[0].accion,'fit4');
 assert.equal(llamadas.turnos[0].promptVersion,'fit4');
 llamadas=simular({agente:{mensaje:'Hola.',accion:'ninguna'}});
 ({req,res}=pedir('no quiero vivir así',{headers:{'x-vercel-ip-country':'VE'}}));
 await chat(req,res);
 assert.equal(res.body.tarjeta.tipo,'ayuda');
 assert.equal(llamadas.agente,null);
 assert.equal(llamadas.turnos[0].accion,'crisis');
});
