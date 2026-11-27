import React,{useEffect,useRef,useState} from 'react';
import {Alert,View,Text,StyleSheet,TextInput,TouchableOpacity,FlatList,KeyboardAvoidingView,Platform,Modal,Pressable,ScrollView,ActivityIndicator} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {colors} from '../theme/tokens';
import {Mascot,Eyebrow} from '../components/Brand';
import {usePreferences} from '../settings/PreferencesProvider';
import {useAuth} from '../auth/AuthProvider';
import {watchConversations,watchMessages,saveExchange,renameConversation,newConversationId,newRequestId,Message,Conversation,Exchange} from '../firebase/chatStore';
import {ChatMode,MAX_PROMPT,demoReply,matchesTitle,cleanTitle} from '../chat/model';
import {sendDesktopMessage} from '../services/chatService';

type Pending = {conversationId:string;requestId:string;text:string;mode:ChatMode;time:number;origin:string;reply?:string};
const errorText=(e:unknown)=>e instanceof Error?e.message:'Não foi possível concluir a operação.';
export default function ChatScreen(){
 const {preferences}=usePreferences(); const {user,name}=useAuth(); const uid=user?.uid;
 const displayName=user?name:preferences.name;
 const [mode,setMode]=useState<ChatMode>(uid&&preferences.desktopUrl?'desktop':'demo');
 const [cid,setCid]=useState<string|null>(null);
 const [conversations,setConversations]=useState<Conversation[]>([]);
 const [messages,setMessages]=useState<Message[]>([]);
 const [history,setHistory]=useState(false);const [filter,setFilter]=useState('');
 const [rename,setRename]=useState<Conversation|null>(null);const [title,setTitle]=useState('');
 const [historyError,setHistoryError]=useState(''); const [messageError,setMessageError]=useState('');const [error,setError]=useState('');
 const [historyReady,setHistoryReady]=useState(false);const [messagesReady,setMessagesReady]=useState(false);
 const [historyCached,setHistoryCached]=useState(false);const [cached,setCached]=useState(false);const [reload,setReload]=useState(0);
 const [text,setText]=useState('');const [phase,setPhase]=useState<'idle'|'reply'|'save'>('idle');
 const [pending,setPending]=useState<Pending|null>(null);const [overlay,setOverlay]=useState<Exchange|null>(null);
 const [renaming,setRenaming]=useState(false);
 const busy=useRef(false);const active=useRef(true);const abort=useRef<AbortController|null>(null);const sequence=useRef(0);
 const list=useRef<FlatList<Message>>(null);
 useEffect(()=>{active.current=true;return()=>{active.current=false;abort.current?.abort();};},[]);
 useEffect(()=>{if(!uid)return;setHistoryReady(false);setHistoryError('');return watchConversations(uid,(items,fromCache)=>{setConversations(items);setHistoryCached(fromCache);setHistoryReady(true);},()=>setHistoryError('Não foi possível carregar o histórico. Confira o Firebase.'));},[uid,reload]);
 useEffect(()=>{if(!uid)return;setMessagesReady(false);setCached(false);setMessageError('');setMessages([]);if(!cid)return;return watchMessages(uid,cid,(items,fromCache)=>{setMessages(items);setCached(fromCache);setMessagesReady(true);setOverlay(old=>old&&items.some(m=>m.id===`${old.requestId}-laylay`)?null:old);},()=>setMessageError('Não foi possível ler as mensagens. Confira o Firebase.'));},[uid,cid,reload]);
 const locked=phase!=='idle'||!!pending;
 const visible=messages.slice();
 const extra=pending??overlay;
 if(extra&&(!cid||extra.conversationId===cid)){
  if(!visible.some(m=>m.id===`${extra.requestId}-user`))visible.push({id:`${extra.requestId}-user`,sender:'user',text:extra.text,time:extra.time,mode:extra.mode});
  if(extra.reply&&!visible.some(m=>m.id===`${extra.requestId}-laylay`))visible.push({id:`${extra.requestId}-laylay`,sender:'laylay',text:extra.reply,time:extra.time,mode:extra.mode});
 }
 async function execute(job:Pending){
  if(busy.current)return;busy.current=true;setPending(job);setError('');setPhase(job.reply?'save':'reply');
  const controller=new AbortController();abort.current=controller;
  try{
   let reply=job.reply;
   if(!reply){
    if(job.mode==='desktop'){
     if(!user)throw new Error('Entre na sua conta para usar o desktop.');
     const token=await user.getIdToken();
     if(!active.current)return;
     reply=await sendDesktopMessage(job.origin,token,job.conversationId,job.requestId,job.text,controller.signal);
    }else{reply=demoReply(job.text);}
    if(!active.current)return;
    job={...job,reply};setPending(job);
   }
   const exchange:Exchange={...job,reply};
   if(uid){setPhase('save');await saveExchange(uid,exchange);if(!active.current)return;setOverlay(exchange);setCid(job.conversationId);}
   else{setCid(job.conversationId);setMessages(old=>[...old,{id:`${job.requestId}-user`,sender:'user',text:job.text,time:job.time,mode:job.mode},{id:`${job.requestId}-laylay`,sender:'laylay',text:reply!,time:job.time,mode:job.mode}]);}
   setPending(null);
  }catch(e){if(active.current)setError(job.reply?'A resposta foi recebida, mas não foi salva no Firebase. Tente salvar novamente sem reenviar à IA.':errorText(e));}
  finally{busy.current=false;if(active.current)setPhase('idle');abort.current=null;}
 }
 function send(){const value=text.trim();if(!value||locked||busy.current)return;
  try{const id=cid||(uid?newConversationId(uid):`guest-${Date.now()}`);const requestId=uid?newRequestId(uid,id):`guest-${Date.now()}-${++sequence.current}`;
   const job:Pending={conversationId:id,requestId,text:value,mode,time:Date.now(),origin:preferences.desktopUrl};setText('');void execute(job);
  }catch(e){setError(errorText(e));}
 }
 function openConversation(id:string|null){if(locked)return;if(id===cid&&id!==null){setHistory(false);return;}setCid(id);setMessages([]);setOverlay(null);setText('');setError('');setMessageError('');setHistory(false);}
 async function confirmRename(){if(!uid||!rename||!cleanTitle(title)||renaming)return;setRenaming(true);setHistoryError('');try{await renameConversation(uid,rename.id,title);setRename(null);}catch(e){setHistoryError(errorText(e));}finally{setRenaming(false);}}
 const fontSize=preferences.textSize==='small'?13:preferences.textSize==='large'?19:15;
 const heading=conversations.find(c=>c.id===cid)?.title||'Conversa';
 return <SafeAreaView style={s.container} edges={['top','left','right']}>
 <KeyboardAvoidingView style={s.container} behavior={Platform.OS==='ios'?'padding':undefined}>
  <View style={s.header}><View style={{flex:1,minWidth:0}}><Eyebrow>LAYLAY / MOBILE</Eyebrow><Text numberOfLines={1} style={s.title}>{heading}</Text></View>
   <TouchableOpacity disabled={locked} style={s.iconButton} onPress={()=>openConversation(null)} accessibilityLabel="Nova conversa"><MaterialCommunityIcons name="plus" size={23} color={colors.accent}/></TouchableOpacity>
   {!!uid&&<TouchableOpacity disabled={locked} style={s.iconButton} onPress={()=>setHistory(true)} accessibilityLabel="Histórico"><MaterialCommunityIcons name="history" size={23} color={colors.accent}/></TouchableOpacity>}
  </View>
  <View style={s.modeBar}>{(['demo','desktop'] as const).map(m=><Pressable key={m} disabled={locked||(!uid&&m==='desktop')} onPress={()=>{setMode(m);setError('');}} style={[s.mode,mode===m&&s.selected,(!uid&&m==='desktop')&&{opacity:.45}]}><MaterialCommunityIcons name={m==='demo'?'flask-outline':'monitor'} size={16} color={mode===m?colors.accent:colors.dim}/><Text style={{color:mode===m?colors.accent:colors.dim,fontSize:12,fontWeight:'600'}}>{m==='demo'?'Demonstração':'Desktop'}</Text></Pressable>)}</View>
  <Text style={s.status}>{mode==='demo'?'Respostas simuladas · sem inteligência artificial':!preferences.desktopUrl?'Configure o endereço HTTPS do desktop': 'API desktop · conexão verificada ao enviar'}{uid?' · Histórico Firebase':' · Visitante (sessão local)'}</Text>
  {!!cid&&!!uid&&<Text style={s.status}>{cached?'Histórico em cache · pode estar incompleto':messagesReady?'Até 200 mensagens recentes':'Carregando histórico…'}</Text>}
  {!!messageError&&<Pressable onPress={()=>setReload(n=>n+1)}><Text style={s.error}>{messageError} Toque para tentar novamente.</Text></Pressable>}
  <FlatList ref={list} data={visible} keyExtractor={m=>m.id} keyboardShouldPersistTaps="handled" contentContainerStyle={s.messages} onContentSizeChange={()=>list.current?.scrollToEnd({animated:true})}
   ListEmptyComponent={<View style={s.welcome}>{preferences.showMascot&&<Mascot size={112}/>}<Eyebrow>SUA COMPANHEIRA DIGITAL</Eyebrow><Text style={s.hero}>{displayName?`Oi, ${displayName}!`:'Oi, eu sou a Laylay.'}</Text><Text style={s.subtitle}>O que vamos fazer hoje?</Text><View style={s.suggestions}>{['Vamos conversar','Me ajude a estudar','Vamos organizar meu dia'].map(v=><Pressable key={v} disabled={locked} style={s.suggestion} onPress={()=>setText(v)}><Text style={s.suggestionText}>{v}</Text></Pressable>)}</View></View>}
   renderItem={({item})=><View style={[s.messageRow,item.sender==='user'&&{justifyContent:'flex-end'}]}>{item.sender==='laylay'&&preferences.showMascot&&<Mascot size={32}/>}<View style={[s.bubble,item.sender==='user'?s.userBubble:s.assistantBubble]}><Text style={s.messageLabel}>{item.sender==='user'?(displayName||'VOCÊ'):'LAYLAY'}{item.sender==='laylay'&&item.mode!=='desktop'?' · DEMO':''}</Text><Text selectable style={[s.messageText,{fontSize,lineHeight:fontSize+7}]}>{item.text}</Text>{preferences.showTimestamps&&<Text style={s.time}>{new Date(item.time).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</Text>}</View></View>}
   ListFooterComponent={phase!=='idle'?<View style={s.progress}><ActivityIndicator color={colors.accent} size="small"/><Text style={s.subtitle}>{phase==='reply'?'Aguardando resposta…':'Salvando conversa…'}</Text></View>:null}/>
  {!!error&&<View style={s.errorBox}><Text style={s.error}>{error}</Text>{pending&&phase==='idle'&&<View style={{flexDirection:'row',gap:16}}><Pressable onPress={()=>void execute(pending)}><Text style={s.link}>{pending.reply?'Tentar salvar':'Tentar novamente'}</Text></Pressable><Pressable onPress={()=>{const discard=()=>{if(!pending.reply)setText(pending.text);setPending(null);setError('');};if(pending.mode==='desktop'&&!pending.reply)Alert.alert('Voltar ao rascunho?','O desktop pode ter recebido o comando. Reenviar como nova mensagem pode executá-lo novamente.',[{text:'Cancelar',style:'cancel'},{text:'Continuar',onPress:discard}]);else if(pending.reply)Alert.alert('Descartar resposta?','Esta resposta ainda não está salva.',[{text:'Cancelar',style:'cancel'},{text:'Descartar',style:'destructive',onPress:discard}]);else discard();}}><Text style={s.link}>{pending.reply?'Descartar resposta não salva':'Voltar ao rascunho'}</Text></Pressable></View>}</View>}
  <View style={s.composerWrap}><View style={s.composer}><TextInput style={[s.input,{fontSize}]} placeholder="Fale com a Laylay…" placeholderTextColor={colors.dim} value={text} onChangeText={setText} multiline maxLength={MAX_PROMPT} editable={!locked} accessibilityLabel="Mensagem"/><TouchableOpacity disabled={locked||!text.trim()} style={[s.send,(locked||!text.trim())&&{opacity:.4}]} onPress={send} accessibilityLabel="Enviar mensagem"><MaterialCommunityIcons name="send" size={22} color={colors.accentInk}/></TouchableOpacity></View><Text style={s.foot}>{text.length}/{MAX_PROMPT} · {mode==='demo'?'Modo demonstração':'Laylay Desktop'}</Text></View>
 </KeyboardAvoidingView>
 <Modal visible={history} animationType="slide" onRequestClose={()=>{if(!renaming){setHistory(false);setRename(null);}}}>
  <SafeAreaView style={s.container}><View style={s.header}><View style={{flex:1}}><Eyebrow>SUAS CONVERSAS</Eyebrow><Text style={s.title}>Histórico</Text></View><Pressable disabled={renaming} onPress={()=>{setHistory(false);setRename(null);}}><MaterialCommunityIcons name="close" color={colors.accent} size={26}/></Pressable></View>
   <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:18,gap:12}}><TextInput style={s.field} value={filter} onChangeText={setFilter} placeholder="Pesquisar conversas" placeholderTextColor={colors.dim}/><Text style={s.subtitle}>{historyCached?'Mostrando cache · pode estar incompleto':'Últimas 100 conversas da conta'}</Text>
   {!!historyError&&<Pressable onPress={()=>setReload(n=>n+1)}><Text style={s.error}>{historyError} Tentar novamente.</Text></Pressable>}
   {!historyReady&&!historyError&&<ActivityIndicator color={colors.accent}/>}
   {historyReady&&!conversations.filter(c=>matchesTitle(c.title,filter)).length&&<Text style={s.subtitle}>Nenhuma conversa encontrada.</Text>}
   {conversations.filter(c=>matchesTitle(c.title,filter)).map(c=><View key={c.id} style={s.historyItem}><Pressable disabled={renaming} style={{flex:1,flexDirection:'row',alignItems:'center',gap:10}} onPress={()=>openConversation(c.id)}><MaterialCommunityIcons name="message-outline" color={colors.accent} size={22}/><Text numberOfLines={2} style={{flex:1,color:colors.text}}>{c.title}</Text></Pressable><Pressable disabled={renaming} accessibilityLabel="Renomear conversa" onPress={()=>{setRename(c);setTitle(c.title);}}><MaterialCommunityIcons name="pencil-outline" color={colors.accent} size={21}/></Pressable></View>)}
   {rename&&<View style={s.errorBox}><Text style={s.subtitle}>Renomear conversa</Text><TextInput style={s.field} value={title} onChangeText={setTitle} maxLength={60} editable={!renaming}/><View style={{flexDirection:'row',gap:20}}><Pressable disabled={renaming||!title.trim()} onPress={()=>void confirmRename()}><Text style={s.link}>{renaming?'Salvando…':'Salvar'}</Text></Pressable><Pressable disabled={renaming} onPress={()=>setRename(null)}><Text style={s.link}>Cancelar</Text></Pressable></View></View>}
   </ScrollView></SafeAreaView>
 </Modal></SafeAreaView>;
}
const s=StyleSheet.create({
 container:{flex:1,backgroundColor:colors.background},header:{flexDirection:'row',alignItems:'center',gap:9,padding:18,borderBottomWidth:1,borderColor:colors.border},title:{fontSize:27,fontWeight:'600',color:colors.text,letterSpacing:-.8},iconButton:{padding:10,borderRadius:12,backgroundColor:colors.accentSoft},
 modeBar:{flexDirection:'row',gap:8,paddingHorizontal:18,paddingTop:12},mode:{flex:1,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:7,padding:10,borderRadius:12,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface},selected:{backgroundColor:colors.accentSoft,borderColor:colors.accentBorder},status:{color:colors.dim,fontSize:11,marginHorizontal:18,marginTop:8},messages:{padding:18,paddingBottom:24,flexGrow:1},welcome:{flex:1,justifyContent:'center',alignItems:'center',paddingVertical:28,gap:10},hero:{color:colors.text,fontSize:25,fontWeight:'600',textAlign:'center'},subtitle:{color:colors.muted,fontSize:13,lineHeight:20},suggestions:{width:'100%',gap:8,marginTop:16},suggestion:{padding:13,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,borderRadius:12},suggestionText:{color:colors.accent,fontSize:13,textAlign:'center'},messageRow:{flexDirection:'row',alignItems:'flex-start',gap:8,marginBottom:16},bubble:{maxWidth:'84%',padding:14,borderWidth:1,borderRadius:17},userBubble:{backgroundColor:colors.accentSoft,borderColor:colors.accentBorder,borderTopRightRadius:5},assistantBubble:{backgroundColor:colors.surface,borderColor:colors.border,borderTopLeftRadius:5},messageLabel:{color:colors.accent,fontSize:10,fontWeight:'600',letterSpacing:.8,marginBottom:6},messageText:{color:colors.text},time:{alignSelf:'flex-end',color:colors.dim,fontSize:10,marginTop:6},progress:{flexDirection:'row',alignItems:'center',gap:10,padding:10},composerWrap:{padding:12,paddingHorizontal:18,borderTopWidth:1,borderColor:colors.border},composer:{flexDirection:'row',alignItems:'flex-end',gap:8,padding:9,paddingLeft:14,borderRadius:17,borderWidth:1,borderColor:colors.accentBorder,backgroundColor:colors.surface},input:{flex:1,color:colors.text,minHeight:42,maxHeight:130,paddingVertical:10},send:{width:44,height:44,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:colors.accent},foot:{color:colors.dim,fontSize:10,textAlign:'center',marginTop:8},errorBox:{margin:12,padding:12,borderWidth:1,borderColor:colors.accentBorder,backgroundColor:colors.surface,borderRadius:12,gap:9},error:{color:colors.error,fontSize:12,lineHeight:18},link:{color:colors.accent,fontWeight:'600',fontSize:13},field:{backgroundColor:colors.elevated,color:colors.text,padding:12,borderRadius:12,borderWidth:1,borderColor:colors.border},historyItem:{flexDirection:'row',alignItems:'center',gap:12,padding:14,backgroundColor:colors.surface,borderRadius:12,borderWidth:1,borderColor:colors.border}
});
