
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  AppState,
} from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

const YOUTUBE_API_KEY =
  process.env.EXPO_PUBLIC_YOUTUBE_API_KEY || '';

type Music = {
  id: string;
  title: string;
  channel: string;
};

export default function MusicScreen() {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Music[]>([]);
  const [current, setCurrent] = useState<Music | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [queue, setQueue] = useState<Music[]>([]);
  const [repeat, setRepeat] = useState(false);
  const [shuffle, setShuffle] = useState(false);

  const playerRef = useRef<any>(null);

  // Pausar quando o aplicativo fica em segundo plano.
  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      state => {
        if (state !== 'active') {
          setPlaying(false);
        }
      }
    );
    return () => subscription.remove();
  }, []);

  // Extrair ID de um link do YouTube.
  function getYoutubeId(url: string): string | null {
    const match = url.match(
      /(?:youtu\.be\/|youtube\.com\/watch\?v=|youtube\.com\/shorts\/)([\w-]{11})/
    );
    return match ? match[1] : null;
  }

  // Pesquisar música por nome ou abrir link.
  async function searchMusic() {
    const query = search.trim();
    if (!query) return;

    setLoading(true);
    setError('');

    try {
      const videoId = getYoutubeId(query);

      if (videoId) {
        const track = {
          id: videoId,
          title: 'Vídeo do YouTube',
          channel: 'YouTube',
        };
        setResults([track]);
        playMusic(track);
        return;
      }

      if (!YOUTUBE_API_KEY) {
        setError(
          'Configure a chave do YouTube ou cole um link de vídeo.'
        );
        return;
      }

      const params = new URLSearchParams({
        part: 'snippet',
        type: 'video',
        videoCategoryId: '10',
        videoEmbeddable: 'true',
        maxResults: '15',
        q: query,
        key: YOUTUBE_API_KEY,
      });

      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?${params}`
      );

      if (!response.ok) {
        throw new Error('Erro ao pesquisar no YouTube.');
      }

      const data = await response.json();

      const tracks: Music[] = data.items.map(
        (item: any) => ({
          id: item.id.videoId,
          title: item.snippet.title,
          channel: item.snippet.channelTitle,
        })
      );

      setResults(tracks);
    } catch (err) {
      setError('Não foi possível carregar as músicas.');
    } finally {
      setLoading(false);
    }
  }

  // Iniciar uma música.
  function playMusic(track: Music) {
    setCurrent(track);
    setPlaying(true);
  }

  // Adicionar música à fila.
  function addToQueue(track: Music) {
    setQueue(previous => [...previous, track]);
  }

  // Próxima música.
  function nextMusic() {
    if (queue.length === 0) {
      setPlaying(false);
      return;
    }

    const index = shuffle
      ? Math.floor(Math.random() * queue.length)
      : 0;

    const next = queue[index];

    setQueue(previous =>
      previous.filter((_, i) => i !== index)
    );

    playMusic(next);
  }

  // Quando o vídeo terminar.
  function onVideoStateChange(state: string) {
    if (state === 'ended') {
      if (repeat && current) {
        setPlaying(false);
        setTimeout(() => setPlaying(true), 100);
      } else {
        nextMusic();
      }
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>🎵 Música</Text>
      <Text style={styles.subtitle}>
        Sua trilha sonora, do seu jeito.
      </Text>

      {/* Player */}
      <View style={styles.player}>
        {current ? (
          <>
            <YoutubePlayer
              ref={playerRef}
              height={200}
              videoId={current.id}
              play={playing}
              onChangeState={onVideoStateChange}
            />

            <Text style={styles.trackTitle}>
              {current.title}
            </Text>
            <Text style={styles.artist}>
              {current.channel}
            </Text>
          </>
        ) : (
          <Text style={styles.empty}>
            Nenhuma música reproduzindo.
          </Text>
        )}

        <View style={styles.controls}>
          <Pressable onPress={() => setShuffle(!shuffle)}>
            <Text style={styles.control}>
              {shuffle ? '🔀' : '↝'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setPlaying(!playing)}
            disabled={!current}
          >
            <Text style={styles.control}>
              {playing ? '⏸' : '▶️'}
            </Text>
          </Pressable>

          <Pressable onPress={nextMusic}>
            <Text style={styles.control}>⏭</Text>
          </Pressable>

          <Pressable onPress={() => setRepeat(!repeat)}>
            <Text style={styles.control}>
              {repeat ? '🔂' : '🔁'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Pesquisa */}
      <TextInput
        style={styles.input}
        placeholder="Buscar música ou colar link"
        placeholderTextColor="#8490A0"
        value={search}
        onChangeText={setSearch}
        onSubmitEditing={searchMusic}
      />

      <Pressable style={styles.button} onPress={searchMusic}>
        <Text style={styles.buttonText}>Pesquisar</Text>
      </Pressable>

      {loading && <ActivityIndicator color="#BEA6EF" />}
      {!!error && <Text style={styles.error}>{error}</Text>}

      {/* Resultados */}
      <FlatList
        data={results}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={styles.result}>
            <Pressable
              style={styles.resultInfo}
              onPress={() => playMusic(item)}
            >
              <Image
                source={{
                  uri: `https://img.youtube.com/vi/${item.id}/mqdefault.jpg`,
                }}
                style={styles.thumbnail}
              />

              <View style={{ flex: 1 }}>
                <Text style={styles.trackTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.artist}>
                  {item.channel}
                </Text>
              </View>
            </Pressable>

            <Pressable onPress={() => addToQueue(item)}>
              <Text style={styles.control}>＋</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#10151C',
    padding: 20,
  },
  heading: {
    color: '#E6EBF2',
    fontSize: 28,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#A7B2C1',
    marginBottom: 18,
  },
  player: {
    backgroundColor: '#171E27',
    padding: 14,
    borderRadius: 18,
    marginBottom: 16,
  },
  empty: {
    color: '#A7B2C1',
    textAlign: 'center',
    padding: 40,
  },
  trackTitle: {
    color: '#E6EBF2',
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: 6,
  },
  artist: {
    color: '#A7B2C1',
    fontSize: 12,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
  },
  control: {
    color: '#BEA6EF',
    fontSize: 25,
  },
  input: {
    backgroundColor: '#171E27',
    color: '#E6EBF2',
    borderRadius: 12,
    padding: 14,
  },
  button: {
    backgroundColor: '#BEA6EF',
    padding: 12,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 15,
    alignItems: 'center',
  },
  buttonText: {
    color: '#10151C',
    fontWeight: 'bold',
  },
  error: {
    color: '#FF9090',
    marginBottom: 10,
  },
  result: {
    backgroundColor: '#171E27',
    padding: 8,
    marginBottom: 8,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumbnail: {
    width: 60,
    height: 48,
    borderRadius: 8,
  },
});
