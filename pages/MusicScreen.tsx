import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator, Alert, AppState, Image, KeyboardAvoidingView, Modal,
  Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  useWindowDimensions,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useIsFocused} from '@react-navigation/native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import YoutubePlayer from 'react-native-youtube-iframe';
import {PageHeading} from '../components/Brand';
import {colors} from '../theme/tokens';
import {
  Track, Playlist, Playback, RepeatMode, EMPTY_PLAYBACK,
  imageFor, getYoutubeId, normalizeTrack, decodeYoutubeTitle,
  toggleFavorite, createPlaylist, renamePlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist,
  startPlayback, enqueue, nextPlayback, previousPlayback, removeUpcoming, moveUpcoming,
  LIMITS,
} from '../music/library';
import {useMusicLibrary} from '../music/useMusicLibrary';

type Icon=React.ComponentProps<typeof MaterialCommunityIcons>['name'];
type Tab='search'|'library'|'queue';
type Sheet='create'|'rename'|'add'|null;
const RAW_YOUTUBE_KEY=process.env.EXPO_PUBLIC_YOUTUBE_API_KEY?.trim() || '';
const YOUTUBE_KEY=RAW_YOUTUBE_KEY && RAW_YOUTUBE_KEY !== 'COLOQUE_SUA_CHAVE_AQUI' ? RAW_YOUTUBE_KEY : '';

export default function MusicScreen() {
  const {width}=useWindowDimensions();
  const focused=useIsFocused();
  const [appActive,setAppActive]=useState(!['background','inactive'].includes(AppState.currentState));
  const {library,ready,saving,error:saveError,change,retry,cloudEnabled}=useMusicLibrary();
  const [tab,setTab]=useState<Tab>('search');
  const [search,setSearch]=useState('');
  const [results,setResults]=useState<Track[]>([]);
  const [searchBusy,setSearchBusy]=useState(false);
  const [searchError,setSearchError]=useState('');
  const requestId=useRef(0);
  const [playback,setPlayback]=useState<Playback>(EMPTY_PLAYBACK);
  const [playing,setPlaying]=useState(false);
  const [replay,setReplay]=useState(0);
  const [shuffle,setShuffle]=useState(false);
  const [repeat,setRepeat]=useState<RepeatMode>('off');
  const [playerError,setPlayerError]=useState('');
  const [openedPlaylist,setOpenedPlaylist]=useState<string|null>(null);
  const [sheet,setSheet]=useState<Sheet>(null);
  const [sheetText,setSheetText]=useState('');
  const [sheetTrack,setSheetTrack]=useState<Track|null>(null);
  const [sheetPlaylist,setSheetPlaylist]=useState<string|null>(null);
  const activeVideo=useRef<string|null>(null);

  useEffect(()=>{
    const subscription=AppState.addEventListener('change',state=>{
      setAppActive(state==='active');
      if(state!=='active')setPlaying(false);
    });
    return ()=>subscription.remove();
  },[]);
  useEffect(()=>{if(!focused)setPlaying(false);},[focused]);
  useEffect(()=>()=>{requestId.current+=1;},[]);
  useEffect(()=>{activeVideo.current=playback.current?.id??null;},[playback.current?.id]);

  const current=playback.current;
  const favoriteIds=useMemo(()=>new Set(library.favorites.map(t=>t.id)),[library.favorites]);
  const selectedPlaylist=openedPlaylist==='__favorites' ? {id:'__favorites',name:'Favoritas',tracks:library.favorites} : library.playlists.find(p=>p.id===openedPlaylist)??null;
  const playerWidth=Math.min(width-42,520);
  const playerHeight=Math.max(200,Math.round(playerWidth*9/16));

  async function searchMusic(){
    const query=search.trim();
    if(!query||searchBusy)return;
    setSearchError('');
    const id=getYoutubeId(query);
    if(id){
      const request=++requestId.current;
      setSearchBusy(true);
      try{
        let title='Vídeo do YouTube', channel='YouTube';
        // OEmbed é opcional. A reprodução por URL funciona sem uma chave da Data API.
        try{
          const response=await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v='+id)}&format=json`);
          if(response.ok){const data=await response.json();title=String(data.title||title).slice(0,180);channel=String(data.author_name||channel).slice(0,100);}
        }catch{/* Metadados indisponíveis: mantemos o vídeo válido. */}
        if(request!==requestId.current)return;
        const track={id,title,channel};
        setResults([track]);setTab('search');start(track,[track]);
      }finally{if(request===requestId.current)setSearchBusy(false);}
      return;
    }
    if(!YOUTUBE_KEY){
      setSearchError('A busca por nome precisa da chave do YouTube. Por enquanto, cole o link de um vídeo para testar o player.');
      return;
    }
    const request=++requestId.current;
    setSearchBusy(true);
    try{
      const params=new URLSearchParams({part:'snippet',type:'video',videoCategoryId:'10',videoEmbeddable:'true',maxResults:'15',q:query,key:YOUTUBE_KEY});
      const response=await fetch(`https://www.googleapis.com/youtube/v3/search?${params.toString()}`);
      const data=await response.json();
      if(!response.ok){
        const reason=String(data?.error?.message||'');
        throw new Error(response.status===403?'O YouTube recusou a pesquisa. Verifique a chave, as restrições e a cota.':reason||'Falha ao pesquisar músicas.');
      }
      if(request!==requestId.current)return;
      const tracks=(Array.isArray(data.items)?data.items:[]).map((item:any)=>normalizeTrack({
        id:item?.id?.videoId, title:decodeYoutubeTitle(String(item?.snippet?.title||'')),
        channel:decodeYoutubeTitle(String(item?.snippet?.channelTitle||'YouTube')),
      })).filter((t:Track|null):t is Track=>!!t);
      setResults(tracks);
      if(tracks.length===0)setSearchError('Nenhuma música encontrada. Tente outro termo.');
    }catch(e){if(request===requestId.current)setSearchError(e instanceof Error?e.message:'Não foi possível fazer a pesquisa.');}
    finally{if(request===requestId.current)setSearchBusy(false);}
  }

  function start(track:Track,list:Track[]=[track]){
    setPlayback(startPlayback(track,list));setPlaying(true);setPlayerError('');setReplay(x=>x+1);
  }
  function addQueue(track:Track){
    if(!current){start(track);return;}
    setPlayback(prev=>enqueue(prev,track));
  }
  function advance(fromEnd=false){
    if(!current)return;
    if(fromEnd&&repeat==='one'){setReplay(x=>x+1);setPlaying(true);return;}
    const next=nextPlayback(playback,repeat,shuffle,Math.random());
    if(next===playback){
      if(fromEnd&&repeat==='all'){setReplay(x=>x+1);setPlaying(true);}
      else setPlaying(false);
    }else{setPlayback(next);setPlaying(true);setPlayerError('');setReplay(x=>x+1);}
  }
  function previous(){
    const before=previousPlayback(playback);
    if(before===playback){setReplay(x=>x+1);setPlaying(true);return;}
    setPlayback(before);setPlaying(true);setPlayerError('');setReplay(x=>x+1);
  }
  function cycleRepeat(){setRepeat(prev=>prev==='off'?'all':prev==='all'?'one':'off');}
  function showAdd(track:Track){
    setPlaying(false);setSheetTrack(track);setSheetPlaylist(null);setSheet('add');
  }
  function openCreate(){setPlaying(false);setSheetTrack(null);setSheetText('');setSheet('create');}
  function openRename(playlist:Playlist){setPlaying(false);setSheetPlaylist(playlist.id);setSheetText(playlist.name);setSheet('rename');}
  function savePlaylistName(){
    const name=sheetText.trim();
    if(!name)return;
    if(sheet==='create'){
      if(library.playlists.length>=LIMITS.playlists){Alert.alert('Limite de playlists','Você chegou ao limite de playlists desta versão.');return;}
      const id=`pl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,10)}`;
      change(prev=>{const created=createPlaylist(prev,name,id);return sheetTrack?addToPlaylist(created,id,sheetTrack):created;});setOpenedPlaylist(id);setTab('library');setSheetTrack(null);
    } else if(sheet==='rename'&&sheetPlaylist) change(prev=>renamePlaylist(prev,sheetPlaylist!,name));
    setSheet(null);setSheetText('');
  }
  function confirmDelete(playlist:Playlist){
    setPlaying(false);Alert.alert('Excluir playlist',`Excluir "${playlist.name}"? As músicas continuarão nos favoritos e em outras playlists.`,[
      {text:'Cancelar',style:'cancel'},
      {text:'Excluir',style:'destructive',onPress:()=>{change(prev=>deletePlaylist(prev,playlist.id));setOpenedPlaylist(null);}},
    ]);
  }
  function addPlaylist(id:string){
    if(!sheetTrack)return;
    const playlist=library.playlists.find(p=>p.id===id);
    if(playlist&&playlist.tracks.length>=LIMITS.playlistTracks&&!playlist.tracks.some(t=>t.id===sheetTrack.id)){
      Alert.alert('Playlist cheia','Essa playlist chegou ao limite de músicas desta versão.');return;
    }
    change(prev=>addToPlaylist(prev,id,sheetTrack!));setSheet(null);
  }
  const playingYoutube=playing&&focused&&appActive;

  return <SafeAreaView style={s.container} edges={['top','left','right']}>
    <View style={s.body}>
      <PageHeading title="Música" subtitle="Sua trilha sonora, do seu jeito." action={<View style={s.headingIcon}><MaterialCommunityIcons name="music-note-eighth" size={26} color={colors.accent}/></View>}/>
      {/* O player permanece visível enquanto a lista abaixo rola. Não ocultamos o vídeo do YouTube. */}
      <View style={s.playerCard}>
        {current ? <>
          <View style={s.videoFrame}>
            <YoutubePlayer
              key={`${current.id}-${replay}`}
              height={playerHeight}
              width={playerWidth}
              videoId={current.id}
              play={playingYoutube}
              onChangeState={(state:string)=>{
                if(activeVideo.current!==current.id)return;
                if(state==='ended')advance(true);
                else if(state==='paused')setPlaying(false);
                else if(state==='playing'&&focused&&appActive)setPlaying(true);
              }}
              onError={()=>{setPlaying(false);setPlayerError('Este vídeo não pôde ser reproduzido aqui. Tente outro resultado.');}}
            />
          </View>
          <View style={s.trackInfo}>
            <View style={s.infoMain}>
              <Text style={s.title} numberOfLines={1}>{current.title}</Text>
              <Text style={s.artist} numberOfLines={1}>{current.channel}</Text>
            </View>
            <IconButton name={favoriteIds.has(current.id)?'heart':'heart-outline'} active={favoriteIds.has(current.id)} label={favoriteIds.has(current.id)?'Desfavoritar':'Favoritar'} onPress={()=>change(prev=>toggleFavorite(prev,current))}/>
            <IconButton name="playlist-plus" label="Adicionar à playlist" onPress={()=>showAdd(current)}/>
          </View>
        </> : <View style={s.emptyPlayer}>
          <View style={s.disc}><MaterialCommunityIcons name="music-note" size={40} color={colors.accent}/></View>
          <View style={{flex:1}}><Text style={s.title}>Nada tocando</Text><Text style={s.artist}>Pesquise ou cole um link do YouTube.</Text></View>
        </View>}
        <View style={s.controls}>
          <IconButton name="shuffle-variant" active={shuffle} label={shuffle?'Desativar aleatório':'Ativar aleatório'} onPress={()=>setShuffle(v=>!v)} />
          <IconButton name="skip-previous" size={29} label="Música anterior" disabled={!current} onPress={previous}/>
          <Pressable accessibilityRole="button" accessibilityLabel={playing?'Pausar':'Reproduzir'} disabled={!current} onPress={()=>setPlaying(v=>!v)} style={[s.mainPlay,!current&&{opacity:.5}]}>
            <MaterialCommunityIcons name={playing?'pause':'play'} size={30} color={colors.accentInk}/>
          </Pressable>
          <IconButton name="skip-next" size={29} label="Próxima música" disabled={!current} onPress={()=>advance()}/>
          <IconButton name={repeat==='one'?'repeat-once':'repeat'} active={repeat!=='off'} label={`Repetir: ${repeat==='off'?'desligado':repeat==='one'?'uma':'todas'}`} onPress={cycleRepeat}/>
        </View>
        {playerError?<Text style={s.error}>{playerError}</Text>:null}
      </View>

      <View style={s.tabBar}>
        <TabButton name="magnify" title="Buscar" selected={tab==='search'} onPress={()=>setTab('search')}/>
        <TabButton name="music-box-multiple-outline" title="Biblioteca" selected={tab==='library'} onPress={()=>setTab('library')}/>
        <TabButton name="playlist-play" title={`Fila (${playback.upcoming.length})`} selected={tab==='queue'} onPress={()=>setTab('queue')}/>
      </View>
      <ScrollView style={s.scroll} contentContainerStyle={s.scrollInner} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!ready?<ActivityIndicator style={{marginTop:25}} color={colors.accent}/>:<>
          {saveError?<View style={s.statusError}><Text style={s.error}>{saveError}</Text><Pressable onPress={retry} accessibilityRole="button"><Text style={s.actionText}>Tentar novamente</Text></Pressable></View>:null}
          {tab==='search'&&<>
            <View style={s.searchBar}>
              <MaterialCommunityIcons name="magnify" color={colors.dim} size={21}/>
              <TextInput
                style={s.searchInput}
                placeholder="Buscar música ou colar link do YouTube"
                placeholderTextColor={colors.dim}
                value={search}
                onChangeText={text=>{requestId.current++;setSearchBusy(false);setSearch(text);setSearchError('');}}
                returnKeyType="search"
                onSubmitEditing={searchMusic}
                autoCapitalize="none"
              />
              {search.length>0&&<IconButton name="close-circle" label="Limpar busca" onPress={()=>{requestId.current++;setSearchBusy(false);setSearch('');setResults([]);setSearchError('');}}/>}
            </View>
            <Pressable style={[s.primaryButton,searchBusy&&{opacity:.65}]} disabled={searchBusy||!search.trim()} onPress={searchMusic} accessibilityRole="button"><MaterialCommunityIcons name="youtube" size={21} color={colors.accentInk}/><Text style={s.primaryText}>{searchBusy?'Pesquisando...':'Pesquisar / abrir link'}</Text></Pressable>
            {!!searchError&&<Text style={s.error}>{searchError}</Text>}
            {searchBusy&&<ActivityIndicator style={{marginTop:20}} color={colors.accent}/>}
            <Text style={s.sectionTitle}>{results.length?'Resultados':'Como começar'}</Text>
            {results.length?results.map(track=><TrackRow key={track.id} track={track} selected={current?.id===track.id} favorite={favoriteIds.has(track.id)} onPlay={()=>start(track,results)} onFavorite={()=>change(prev=>toggleFavorite(prev,track))} onAdd={()=>showAdd(track)} onQueue={()=>addQueue(track)}/>)
              :<View style={s.messageCard}><MaterialCommunityIcons name="headphones" color={colors.accent} size={23}/><Text style={s.messageText}>Cole o link de um vídeo musical para testar sem chave de API. Para buscar por nome, configure EXPO_PUBLIC_YOUTUBE_API_KEY.</Text></View>}
          </>}
          {tab==='library'&&<>
            <View style={s.rowBetween}><View><Text style={s.sectionTitle}>Sua biblioteca</Text><Text style={s.miniLabel}>{cloudEnabled?'Sincronização Firebase':'Salva neste aparelho'}{saving?' · salvando...':''}</Text></View><Pressable style={s.outlinedButton} onPress={openCreate} accessibilityRole="button"><MaterialCommunityIcons name="plus" color={colors.accent} size={18}/><Text style={s.actionText}>Playlist</Text></Pressable></View>
            {selectedPlaylist ? <>
              <View style={s.rowBetween}><Pressable onPress={()=>setOpenedPlaylist(null)} style={s.backButton}><MaterialCommunityIcons name="chevron-left" color={colors.accent} size={22}/><Text style={s.actionText}>Biblioteca</Text></Pressable>{selectedPlaylist.id!=='__favorites'&&<View style={s.row}><IconButton name="pencil-outline" label="Renomear playlist" onPress={()=>openRename(selectedPlaylist)}/><IconButton name="delete-outline" label="Excluir playlist" onPress={()=>confirmDelete(selectedPlaylist)}/></View>}</View>
              <Text style={s.playlistTitle}>{selectedPlaylist.name}</Text>
              <Text style={s.miniLabel}>{selectedPlaylist.tracks.length} música(s)</Text>
              {selectedPlaylist.tracks.length>0&&<Pressable onPress={()=>start(selectedPlaylist.tracks[0],selectedPlaylist.tracks)} style={s.playAll}><MaterialCommunityIcons name="play-circle" size={20} color={colors.accentInk}/><Text style={s.primaryText}>Reproduzir playlist</Text></Pressable>}
              {selectedPlaylist.tracks.map(t=><TrackRow key={t.id} track={t} selected={current?.id===t.id} favorite={favoriteIds.has(t.id)} onPlay={()=>start(t,selectedPlaylist.tracks)} onFavorite={()=>change(prev=>toggleFavorite(prev,t))} onRemove={()=>change(prev=>selectedPlaylist.id==='__favorites'?toggleFavorite(prev,t):removeFromPlaylist(prev,selectedPlaylist.id,t.id))} onQueue={()=>addQueue(t)}/>)}
              {!selectedPlaylist.tracks.length&&<Text style={s.placeholder}>Esta playlist está vazia. Adicione músicas pelos resultados da busca.</Text>}
            </>:<>
              <Pressable style={s.libraryCard} onPress={()=>setOpenedPlaylist('__favorites')} accessibilityRole="button"><View style={s.libraryIcon}><MaterialCommunityIcons name="heart" color={colors.accent} size={22}/></View><View style={{flex:1}}><Text style={s.libraryName}>Favoritas</Text><Text style={s.artist}>{library.favorites.length} música(s)</Text></View><MaterialCommunityIcons name="chevron-right" color={colors.dim} size={22}/></Pressable>
              {library.playlists.map(p=><Pressable key={p.id} style={s.libraryCard} onPress={()=>setOpenedPlaylist(p.id)} accessibilityRole="button"><View style={s.libraryIcon}><MaterialCommunityIcons name="playlist-music" color={colors.accent} size={22}/></View><View style={{flex:1}}><Text style={s.libraryName}>{p.name}</Text><Text style={s.artist}>{p.tracks.length} música(s)</Text></View><MaterialCommunityIcons name="chevron-right" color={colors.dim} size={22}/></Pressable>)}
              {!library.playlists.length&&<Text style={s.placeholder}>Crie sua primeira playlist! Você pode adicionar músicas pelos resultados de busca.</Text>}
            </>}
          </>}
          {tab==='queue'&&<>
            <View style={s.rowBetween}><Text style={s.sectionTitle}>Próximas músicas</Text>{!!playback.upcoming.length&&<Pressable style={s.outlinedButton} onPress={()=>setPlayback(p=>({...p,upcoming:[]}))}><Text style={s.actionText}>Limpar fila</Text></Pressable>}</View>
            {!playback.upcoming.length?<Text style={s.placeholder}>Sua fila está vazia. Toque no ícone de lista de qualquer resultado para adicionar músicas.</Text>:playback.upcoming.map((track,index)=><View style={s.queueRow} key={`${track.id}-${index}`}>
              <Pressable style={{flex:1}} onPress={()=>{setPlayback(p=>({...p,current:track,history:p.current?[...p.history,p.current]:p.history,upcoming:p.upcoming.filter((_,i)=>i!==index)}));setPlaying(true);setPlayerError('');setReplay(x=>x+1);}}><Text style={s.resultTitle} numberOfLines={1}>{index+1}. {track.title}</Text><Text style={s.artist} numberOfLines={1}>{track.channel}</Text></Pressable>
              <IconButton name="arrow-up" label="Subir na fila" disabled={index===0} onPress={()=>setPlayback(p=>moveUpcoming(p,index,index-1))}/>
              <IconButton name="arrow-down" label="Descer na fila" disabled={index===playback.upcoming.length-1} onPress={()=>setPlayback(p=>moveUpcoming(p,index,index+1))}/>
              <IconButton name="close" label="Remover da fila" onPress={()=>setPlayback(p=>removeUpcoming(p,index))}/>
            </View>)}
            <View style={s.messageCard}><MaterialCommunityIcons name="information-outline" size={19} color={colors.dim}/><Text style={s.messageText}>A fila é temporária. Favoritos e playlists ficam salvos para a próxima sessão.</Text></View>
          </>}
        </>}
      </ScrollView>
    </View>
    <Modal visible={sheet!==null} transparent animationType="slide" onRequestClose={()=>setSheet(null)}>
      <KeyboardAvoidingView style={s.overlay} behavior={Platform.OS==='ios'?'padding':undefined}>
        <View style={s.dialog}>
          <View style={s.rowBetween}><Text style={s.dialogTitle}>{sheet==='create'?'Nova playlist':sheet==='rename'?'Renomear playlist':'Adicionar à playlist'}</Text><IconButton name="close" label="Fechar" onPress={()=>setSheet(null)}/></View>
          {sheet==='add'?<ScrollView style={{maxHeight:330}}>
            {library.playlists.length===0?<Text style={s.placeholder}>Você ainda não criou playlists.</Text>:library.playlists.map(p=><Pressable key={p.id} style={s.choiceRow} onPress={()=>addPlaylist(p.id)} accessibilityRole="button"><MaterialCommunityIcons name={p.tracks.some(t=>t.id===sheetTrack?.id)?'check-circle':'playlist-music'} size={23} color={colors.accent}/><View style={{flex:1}}><Text style={s.resultTitle}>{p.name}</Text><Text style={s.artist}>{p.tracks.some(t=>t.id===sheetTrack?.id)?'Já está na playlist':`${p.tracks.length} músicas`}</Text></View></Pressable>)}
            <Pressable style={s.outlinedButton} onPress={()=>{setSheetText('');setSheet('create');}}><MaterialCommunityIcons name="plus" size={20} color={colors.accent}/><Text style={s.actionText}>Criar playlist</Text></Pressable>
          </ScrollView>:<>
            <TextInput value={sheetText} onChangeText={setSheetText} placeholder="Nome da playlist" placeholderTextColor={colors.dim} maxLength={40} autoFocus style={s.formInput} onSubmitEditing={savePlaylistName}/>
            <Pressable style={[s.primaryButton,!sheetText.trim()&&{opacity:.5}]} disabled={!sheetText.trim()} onPress={savePlaylistName}><Text style={s.primaryText}>Salvar playlist</Text></Pressable>
          </>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </SafeAreaView>;
}

function TabButton({name,title,selected,onPress}:{name:Icon;title:string;selected:boolean;onPress:()=>void}){
  return <Pressable accessibilityRole="tab" accessibilityState={{selected}} onPress={onPress} style={[s.tab,selected&&s.tabSelected]}><MaterialCommunityIcons name={name} size={17} color={selected?colors.accent:colors.dim}/><Text style={[s.tabText,selected&&s.tabTextSelected]} numberOfLines={1}>{title}</Text></Pressable>;
}
function IconButton({name,label,onPress,active=false,disabled=false,size=23}:{name:Icon;label:string;onPress:()=>void;active?:boolean;disabled?:boolean;size?:number}){
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={[s.iconButton,disabled&&{opacity:.25}]}><MaterialCommunityIcons name={name} size={size} color={active?colors.accent:colors.muted}/></Pressable>;
}
function TrackRow({track,selected,favorite,onPlay,onFavorite,onAdd,onRemove,onQueue}:{track:Track;selected:boolean;favorite:boolean;onPlay:()=>void;onFavorite:()=>void;onAdd?:()=>void;onRemove?:()=>void;onQueue:()=>void}){
  return <View style={[s.musicRow,selected&&s.musicRowSelected]}>
    <Pressable onPress={onPlay} accessibilityRole="button" accessibilityLabel={`Reproduzir ${track.title}`} style={s.resultMain}><Image source={{uri:imageFor(track)}} style={s.thumbnail}/><View style={{flex:1}}><Text style={s.resultTitle} numberOfLines={2}>{track.title}</Text><Text style={s.artist} numberOfLines={1}>{track.channel}</Text></View></Pressable>
    <IconButton name={favorite?'heart':'heart-outline'} active={favorite} label={favorite?'Desfavoritar':'Favoritar'} onPress={onFavorite}/>
    <IconButton name="playlist-plus" label="Adicionar à fila" onPress={onQueue}/>
    <IconButton name={onRemove?'delete-outline':'plus-box-outline'} label={onRemove?'Remover da playlist':'Adicionar à playlist'} onPress={onRemove||onAdd||onQueue}/>
  </View>;
}
const s=StyleSheet.create({
  container:{flex:1,backgroundColor:colors.background},body:{flex:1,paddingHorizontal:20},
  headingIcon:{height:46,width:46,borderRadius:14,backgroundColor:colors.accentSoft,borderColor:colors.accentBorder,borderWidth:1,justifyContent:'center',alignItems:'center'},
  playerCard:{marginTop:12,backgroundColor:colors.surface,borderRadius:18,borderColor:colors.border,borderWidth:1,paddingVertical:10,alignItems:'center',overflow:'hidden'},
  videoFrame:{alignItems:'center',justifyContent:'center',width:'100%'},
  trackInfo:{width:'100%',paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:3,marginTop:7},
  infoMain:{flex:1,minWidth:0},title:{fontSize:14,color:colors.text,fontWeight:'700'},artist:{fontSize:11,color:colors.dim,marginTop:3},
  emptyPlayer:{paddingVertical:10,paddingHorizontal:14,flexDirection:'row',alignItems:'center',gap:13,width:'100%'},disc:{height:54,width:54,backgroundColor:colors.accentSoft,borderRadius:15,alignItems:'center',justifyContent:'center'},
  controls:{flexDirection:'row',alignItems:'center',justifyContent:'space-evenly',width:'100%',marginTop:5},mainPlay:{height:45,width:55,backgroundColor:colors.accent,borderRadius:15,justifyContent:'center',alignItems:'center'},iconButton:{width:35,height:36,justifyContent:'center',alignItems:'center',borderRadius:10},
  tabBar:{flexDirection:'row',gap:7,marginTop:13,marginBottom:5},tab:{flex:1,flexDirection:'row',gap:5,justifyContent:'center',alignItems:'center',borderRadius:12,paddingVertical:11,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1},tabSelected:{backgroundColor:colors.accentSoft,borderColor:colors.accentBorder},tabText:{color:colors.dim,fontWeight:'600',fontSize:11},tabTextSelected:{color:colors.accent},
  scroll:{flex:1},scrollInner:{paddingBottom:30},
  searchBar:{flexDirection:'row',alignItems:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:14,paddingLeft:12,paddingRight:4,marginTop:10},
  searchInput:{flex:1,paddingVertical:12,paddingHorizontal:10,color:colors.text,fontSize:13},
  primaryButton:{backgroundColor:colors.accent,borderRadius:12,paddingVertical:12,paddingHorizontal:13,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:8,marginTop:9},primaryText:{color:colors.accentInk,fontSize:13,fontWeight:'700'},
  sectionTitle:{fontSize:15,fontWeight:'700',color:colors.text,marginTop:17,marginBottom:9},miniLabel:{color:colors.dim,fontSize:11,marginBottom:8},
  error:{color:colors.warning,fontSize:12,lineHeight:18,marginTop:9},statusError:{backgroundColor:colors.surface,borderRadius:12,padding:12,marginTop:8},
  musicRow:{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:12,flexDirection:'row',alignItems:'center',marginBottom:8,padding:6},
  musicRowSelected:{borderColor:colors.accentBorder},resultMain:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:9},thumbnail:{width:56,height:45,borderRadius:8,backgroundColor:colors.elevated},resultTitle:{fontSize:12,color:colors.text,fontWeight:'600'},
  messageCard:{backgroundColor:colors.surface,borderRadius:12,padding:14,marginTop:12,flexDirection:'row',alignItems:'center',gap:9},messageText:{fontSize:12,color:colors.muted,lineHeight:18,flex:1},
  rowBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},row:{flexDirection:'row',alignItems:'center'},outlinedButton:{borderColor:colors.accentBorder,borderWidth:1,backgroundColor:colors.accentSoft,paddingHorizontal:12,paddingVertical:9,borderRadius:11,flexDirection:'row',gap:6,alignItems:'center',justifyContent:'center'},actionText:{fontSize:12,color:colors.accent,fontWeight:'700'},
  libraryCard:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:14,padding:12,marginBottom:8},libraryIcon:{height:42,width:42,backgroundColor:colors.accentSoft,borderRadius:11,alignItems:'center',justifyContent:'center'},libraryName:{fontSize:14,color:colors.text,fontWeight:'600'},
  placeholder:{color:colors.dim,fontSize:12,lineHeight:19,marginVertical:13},backButton:{flexDirection:'row',alignItems:'center',marginTop:9},playlistTitle:{fontSize:20,fontWeight:'700',color:colors.text,marginTop:9},playAll:{flexDirection:'row',alignItems:'center',justifyContent:'center',backgroundColor:colors.accent,paddingVertical:11,borderRadius:12,marginTop:8,marginBottom:12,gap:7},
  queueRow:{flexDirection:'row',alignItems:'center',gap:2,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:12,padding:8,marginBottom:7},
  overlay:{flex:1,backgroundColor:'rgba(0,0,0,.68)',justifyContent:'flex-end'},dialog:{backgroundColor:colors.surface,borderTopLeftRadius:24,borderTopRightRadius:24,borderColor:colors.accentBorder,borderWidth:1,paddingHorizontal:20,paddingVertical:24,paddingBottom:40},dialogTitle:{fontSize:18,color:colors.text,fontWeight:'700'},formInput:{color:colors.text,backgroundColor:colors.background,borderColor:colors.border,borderWidth:1,borderRadius:12,padding:14,marginTop:18},choiceRow:{flexDirection:'row',gap:10,alignItems:'center',paddingVertical:13,borderBottomColor:colors.border,borderBottomWidth:1},
});
