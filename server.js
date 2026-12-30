const questions=["Qui serait capable de finir la soirée dans un autre pays ?", "Qui se ferait virer de trois boîtes dans la même soirée ?", "Qui pourrait chier dans son froc en soirée ?", "Qui vomirait chez quelqu’un sans rien dire ?", "Qui rentrerait sans chaussures ?", "Qui claquerait son salaire en une soirée ?", "Qui s’incrusterait à un mariage sans connaître personne ?", "Qui dormirait dans les toilettes d’une boîte ?", "Qui se réveillerait chez des inconnus ?", "Qui devient le plus insupportable après trois verres ?", "Qui serait capable d’aller aux putes trois fois dans la même soirée ?", "Qui draguerait la mère d’un pote ?", "Qui ment le plus sur son nombre de conquêtes ?", "Qui enverrait un nude à sa famille par erreur ?", "Qui coucherait avec son ex le soir du Nouvel An ?", "Qui oublierait le prénom de sa conquête ?", "Qui simulerait un orgasme ?", "Qui paierait un abonnement OnlyFans en cachette ?", "Qui tomberait amoureux d’une strip-teaseuse ?", "Qui se ferait recaler cinq fois dans la même soirée ?", "Qui se marierait uniquement pour l’argent ?", "Qui vendrait les dossiers de ses potes pour 100 € ?", "Qui ferait croire qu’il est riche pour draguer ?", "Qui péterait pendant un rapport comme si de rien n’était ?", "Qui porterait le même caleçon pendant une semaine ?", "Qui participerait à une émission de télé-réalité ?", "Qui pleurerait après un râteau ?", "Qui aurait l’historique Internet le plus honteux ?", "Qui serait le plus mal si on projetait son téléphone sur la télé ?", "Qui est officiellement le plus gros cas social de la bande ?"];

const express=require('express'), http=require('http'), crypto=require('crypto');
const app=express(), server=http.createServer(app), io=new (require('socket.io').Server)(server);
const names=['Matteo','Julien','Loïc','Pouks','Benoît','Noé','Paul','Jules','Titi','Michel'];
const secret=process.env.HOST_PIN; const players=new Map(); let generation=0, index=-1, phase='lobby', votes=new Map(), scores=names.map(()=>0);
app.get('/',(req,res)=>res.sendFile(__dirname+'/index.html'));
function counts(){return names.map((_,i)=>[...votes.values()].filter(v=>v===i).length)}
function state(){return {generation,names,index,total:questions.length,question:questions[index]||'',phase,joined:players.size,voted:votes.size,counts:phase==='result'?counts():null,scores:phase==='final'?scores:null}}
function broadcast(){io.emit('state',state())}
io.on('connection',s=>{
s.emit('state',state());
s.on('host',pin=>{if(secret&&String(pin)===secret){s.data.host=true;s.emit('hostOK')}else s.emit('errorMsg','Code organisateur incorrect')});
s.on('join',({token,game}={})=>{if(game!==generation)return s.emit('gameReset',generation);if(typeof token!=='string'||!/^[a-f0-9-]{36}$/.test(token))return;if(!players.has(token)&&players.size>=10)return s.emit('errorMsg','Salle complète');players.set(token,true);s.data.token=token;s.emit('joined');broadcast()});
s.on('vote',({choice,round,game}={})=>{if(game!==generation||phase!=='vote'||round!==index||!players.has(s.data.token)||votes.has(s.data.token)||!Number.isInteger(choice)||choice<0||choice>=10)return;votes.set(s.data.token,choice);s.emit('accepted');broadcast()});
s.on('next',()=>{if(!s.data.host)return;if(phase==='lobby'||phase==='result'){if(index===questions.length-1){phase='final'}else{index++;votes.clear();phase='vote'}}else if(phase==='vote'){let c=counts(),m=Math.max(...c);if(m>0)c.forEach((v,i)=>{if(v===m)scores[i]++});phase='result'}broadcast()});
s.on('reset',()=>{if(!s.data.host)return;generation++;index=-1;phase='lobby';votes.clear();players.clear();scores=names.map(()=>0);for(const client of io.sockets.sockets.values()){delete client.data.token;client.emit('gameReset',generation)}broadcast()});
});
server.listen(process.env.PORT||3000,'0.0.0.0');
