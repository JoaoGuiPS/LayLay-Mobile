import React, {useState} from 'react';
import {View, Text, StyleSheet, Pressable, ScrollView, TextInput, Switch, Modal, KeyboardAvoidingView, Platform, Alert} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {PageHeading, Mascot} from '../components/Brand';
import {colors} from '../theme/tokens';
import {useAuth,authError} from '../auth/AuthProvider';
import {usePreferences} from '../settings/PreferencesProvider';
import {normalizeUrl, tabs, TextSize} from '../settings/preferences';

type Icon = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
type Editor = 'name'|'url'|'reset'|null;
const sizes: {value: TextSize; label: string}[] = [{value:'small',label:'Pequeno'},{value:'normal',label:'Normal'},{value:'large',label:'Grande'}];
export default function SettingsScreen() {
  const {preferences:p, update, reset, saving, error, retry} = usePreferences();
  const account=useAuth();const displayName=account.user?account.name:p.name;
  const [accountBusy,setAccountBusy]=useState(false);
  async function leave(){try{await account.logout();}catch(e){Alert.alert('Laylay',authError(e));}}
  const [editor, setEditor] = useState<Editor>(null);
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState('');
  function open(type: Editor) { setDraft(type==='name'?displayName:type==='url'?p.desktopUrl:''); setInvalid(''); setEditor(type); }
  async function save() {
    if(accountBusy)return;
    if (editor==='reset') { reset(); setEditor(null); return; }
    if (editor==='name') {if(account.user){if(!draft.trim()){setInvalid('Informe um nome.');return;}setAccountBusy(true);try{await account.rename(draft.trim().slice(0,40));}catch(e){setInvalid(authError(e));return;}finally{setAccountBusy(false);}}else update({name:draft.trim().slice(0,40)});}
    if (editor==='url') { try { update({desktopUrl:normalizeUrl(draft)}); } catch {setInvalid('Use http://192.168.0.15:8000 ou um endereço HTTPS, sem caminho ou senha.'); return;} }
    setEditor(null);
  }
  return <SafeAreaView style={s.container} edges={['top','left','right']}>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <PageHeading title="Configurações" subtitle="A Laylay, do seu jeito."/>
      <View style={s.hero}><Mascot size={72}/><View style={s.info}><Text style={s.heroName} numberOfLines={2}>{displayName || 'Seu perfil'}</Text><Text style={s.sub}>{account.user?.email||'Perfil neste dispositivo'}</Text><Text style={s.accent}>{account.user?'● Conta Firebase':'● Modo demonstração'}</Text></View><Pressable style={s.edit} onPress={()=>open('name')} accessibilityRole="button" accessibilityLabel="Editar perfil"><MaterialCommunityIcons name="pencil-outline" size={21} color={colors.accent}/></Pressable></View>
      {error ? <View style={s.notice}><Text style={s.warning}>{error}</Text><Pressable onPress={retry} disabled={saving} accessibilityRole="button"><Text style={s.accent}>{saving?'Tentando…':'Tentar novamente'}</Text></Pressable></View> : <Text accessibilityLiveRegion="polite" style={s.saved}>{saving?'Salvando…':'Preferências locais · salvas neste aparelho'}</Text>}
      <Section title="Conta"><Item icon="account-outline" title="Nome do usuário" sub={displayName || 'Escolher como a Laylay chama você'} onPress={()=>open('name')}/><Info icon="lock-outline" title="Conta e sincronização" sub={account.user?'Histórico vinculado à sua conta Firebase.':'Firebase ainda não configurado.'}/><Item icon="logout" title={account.user?'Sair da conta':'Voltar à entrada'} sub="Encerrar esta sessão" onPress={()=>Alert.alert('Laylay','Deseja encerrar esta sessão?',[{text:'Cancelar',style:'cancel'},{text:'Sair',onPress:leave}])}/></Section>
      <Section title="Aparência e conversa">
        <View style={s.control}><View style={s.row}><IconBox name="format-size"/><View style={s.info}><Text style={s.title}>Tamanho do texto</Text><Text style={s.sub}>Prévia das mensagens da Laylay</Text></View></View><View style={s.choices}>{sizes.map(x=><Choice key={x.value} label={x.label} selected={p.textSize===x.value} onPress={()=>update({textSize:x.value})}/>)}</View><Text style={[s.preview,{fontSize:p.textSize==='small'?13:p.textSize==='large'?19:15}]}>Oi! O que vamos fazer hoje?</Text></View>
        <Toggle icon="clock-outline" title="Horário nas mensagens" sub="Mostra a hora de envio no chat" value={p.showTimestamps} onChange={v=>update({showTimestamps:v})}/>
        <Toggle icon="robot-happy-outline" title="Mascote no chat" sub="Exibe a Laylay nas mensagens e na apresentação" value={p.showMascot} onChange={v=>update({showMascot:v})}/>
        <Info icon="palette-outline" title="Tema Laylay" sub="Escuro · lavanda · identidade do desktop"/>
      </Section>
      <Section title="Aplicativo"><View style={s.control}><View style={s.row}><IconBox name="home-outline"/><View style={s.info}><Text style={s.title}>Tela inicial</Text><Text style={s.sub}>Aplicada na próxima abertura do app</Text></View></View><View style={s.choices}>{tabs.map(x=><Choice key={x} label={x==='Config'?'Configurações':x} selected={p.startTab===x} onPress={()=>update({startTab:x})}/>)}</View></View></Section>
      <Section title="Recursos futuros"><Info icon="bell-outline" title="Notificações" sub="Alertas e permissões ainda não implementados"/><Info icon="microphone-outline" title="Voz da Laylay" sub="Reconhecimento e respostas por voz serão integrados depois"/></Section>
      <Section title="Conexões"><Item icon="monitor" title="Endereço do desktop" sub={p.desktopUrl || 'Não configurado · API futura'} onPress={()=>open('url')}/><Info icon="brain" title="Cérebro da Laylay" sub="Integração ainda não implementada"/><Info icon="home-automation" title="Laylay Home" sub="Gateway residencial existente · configuração separada"/></Section>
      <Section title="Privacidade e dados"><Info icon="database-outline" title="Armazenamento local" sub={account.user?"Preferências locais por conta. Conversas salvas no Firebase.":"Preferências locais. Conversas demonstrativas não persistidas."}/><Item icon="restore" title="Restaurar preferências" sub="Voltar ao padrão sem apagar dispositivos da Casa" onPress={()=>open('reset')}/></Section>
      <Section title="Sobre"><Info icon="information-outline" title="Laylay Mobile" sub="V2.5 · Chat"/></Section>
      <Text style={s.footer}>LAYLAY / MOBILE</Text><Text style={s.footerSub}>Uma companheira, em qualquer lugar.</Text>
    </ScrollView>
    <Modal visible={editor!==null} transparent animationType="fade" onRequestClose={()=>setEditor(null)}>
      <KeyboardAvoidingView style={s.overlay} behavior={Platform.OS==='ios'?'padding':undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={()=>setEditor(null)} accessibilityLabel="Fechar"/>
        <View style={s.dialog}><View style={s.row}><Text style={[s.dialogTitle,s.info]}>{editor==='name'?'Seu perfil':editor==='url'?'Endereço do desktop':'Restaurar preferências?'}</Text><Pressable onPress={()=>setEditor(null)} accessibilityRole="button" accessibilityLabel="Fechar"><MaterialCommunityIcons name="close" size={23} color={colors.muted}/></Pressable></View>
          <Text style={s.dialogSub}>{editor==='name'?(account.user?'Altera o nome do seu perfil Firebase.':'Escolha seu nome ou apelido. Não é uma conta online.'):editor==='url'?'Salve o endereço para a futura API. Nenhuma conexão será iniciada agora.':'As preferências locais serão redefinidas. Seu perfil Firebase, suas conversas e os dispositivos da Casa não serão apagados.'}</Text>
          {editor!=='reset'&&<TextInput style={s.input} value={draft} onChangeText={v=>{setDraft(v);setInvalid('');}} placeholder={editor==='name'?'Seu nome':'http://192.168.0.15:8000'} placeholderTextColor={colors.dim} maxLength={editor==='name'?40:250} autoCapitalize={editor==='url'?'none':'words'} autoCorrect={editor==='name'} keyboardType={editor==='url'?'url':'default'} accessibilityLabel={editor==='name'?'Nome':'Endereço do desktop'} onSubmitEditing={save}/>}
          {!!invalid&&<Text accessibilityLiveRegion="polite" style={s.warning}>{invalid}</Text>}
          <View style={s.actions}><Pressable onPress={()=>setEditor(null)} style={s.cancel} accessibilityRole="button"><Text style={s.title}>Cancelar</Text></Pressable><Pressable disabled={accountBusy} onPress={save} style={s.primary} accessibilityRole="button"><Text style={s.primaryText}>{accountBusy?'Salvando…':editor==='reset'?'Restaurar':'Salvar'}</Text></Pressable></View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </SafeAreaView>;
}
function Section({title,children}:{title:string;children:React.ReactNode}) {return <View><Text style={s.section}>{title}</Text><View style={s.group}>{children}</View></View>;}
function IconBox({name}:{name:Icon}){return <View style={s.icon}><MaterialCommunityIcons name={name} size={23} color={colors.accent}/></View>;}
function Item({icon,title,sub,onPress}:{icon:Icon;title:string;sub:string;onPress:()=>void}){return <Pressable style={s.item} onPress={onPress} accessibilityRole="button"><IconBox name={icon}/><View style={s.info}><Text style={s.title}>{title}</Text><Text style={s.sub}>{sub}</Text></View><MaterialCommunityIcons name="chevron-right" size={23} color={colors.dim}/></Pressable>;}
function Info({icon,title,sub}:{icon:Icon;title:string;sub:string}){return <View style={s.item}><IconBox name={icon}/><View style={s.info}><Text style={s.title}>{title}</Text><Text style={s.sub}>{sub}</Text></View></View>;}
function Toggle({icon,title,sub,value,onChange}:{icon:Icon;title:string;sub:string;value:boolean;onChange:(v:boolean)=>void}){return <View style={s.item}><IconBox name={icon}/><View style={s.info}><Text style={s.title}>{title}</Text><Text style={s.sub}>{sub}</Text></View><Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{false:colors.border,true:colors.accentBorder}} thumbColor={value?colors.accent:colors.muted}/></View>;}
function Choice({label,selected,onPress}:{label:string;selected:boolean;onPress:()=>void}){return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{selected}} style={[s.choice,selected&&s.selected]}><Text style={[s.choiceText,selected&&s.accent]}>{label}</Text></Pressable>;}
const s=StyleSheet.create({
  container:{flex:1,backgroundColor:colors.background},content:{paddingHorizontal:20,paddingBottom:32},hero:{flexDirection:'row',alignItems:'center',gap:12,padding:15,borderRadius:20,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.accentBorder,marginTop:20},info:{flex:1,minWidth:0},heroName:{fontSize:20,fontWeight:'600',color:colors.text},sub:{fontSize:12,color:colors.dim,lineHeight:17,marginTop:3},accent:{color:colors.accent,fontSize:12,fontWeight:'600',marginTop:4},edit:{backgroundColor:colors.accentSoft,padding:11,borderRadius:12},saved:{color:colors.dim,fontSize:11,marginTop:10,textAlign:'center'},notice:{padding:12,backgroundColor:colors.surface,borderRadius:12,marginTop:10},warning:{color:colors.warning,fontSize:12,lineHeight:18,marginTop:7},section:{color:colors.dim,fontSize:11,letterSpacing:1.5,fontWeight:'600',textTransform:'uppercase',marginTop:24,marginBottom:9},group:{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:17,overflow:'hidden'},item:{flexDirection:'row',alignItems:'center',gap:11,padding:13,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:colors.border},row:{flexDirection:'row',alignItems:'center',gap:11},icon:{width:43,height:43,alignItems:'center',justifyContent:'center',borderRadius:12,backgroundColor:colors.accentSoft},title:{color:colors.text,fontSize:14,fontWeight:'600'},control:{padding:13,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:colors.border},choices:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:13},choice:{borderRadius:12,paddingHorizontal:12,paddingVertical:9,backgroundColor:colors.elevated,borderWidth:1,borderColor:colors.border},selected:{backgroundColor:colors.accentSoft,borderColor:colors.accentBorder},choiceText:{color:colors.muted,fontSize:12,fontWeight:'600'},preview:{color:colors.text,marginTop:12,padding:13,backgroundColor:colors.background,borderRadius:12,lineHeight:26},footer:{color:colors.accent,fontSize:11,letterSpacing:2,textAlign:'center',marginTop:28},footerSub:{color:colors.dim,fontSize:11,textAlign:'center',marginTop:6},overlay:{flex:1,justifyContent:'center',padding:20,backgroundColor:'rgba(0,0,0,.66)'},dialog:{padding:20,borderRadius:22,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.accentBorder},dialogTitle:{color:colors.text,fontSize:21,fontWeight:'600'},dialogSub:{color:colors.muted,fontSize:13,lineHeight:20,marginTop:10},input:{color:colors.text,backgroundColor:colors.background,borderColor:colors.border,borderWidth:1,borderRadius:12,padding:13,marginTop:16,fontSize:15},actions:{flexDirection:'row',justifyContent:'flex-end',gap:8,marginTop:20},cancel:{padding:13,borderRadius:12,backgroundColor:colors.elevated},primary:{padding:13,paddingHorizontal:21,borderRadius:12,backgroundColor:colors.accent},primaryText:{color:colors.accentInk,fontWeight:'700'},
});
