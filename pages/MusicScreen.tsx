import React, { useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

import YoutubePlayer from 'react-native-youtube-iframe';

type MusicItem = {
  id: string;
  title: string;
  channel: string;
  thumbnail: string;
};

export default function MusicScreen() {
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const [results, setResults] = useState<MusicItem[]>([]);

  const [currentMusic, setCurrentMusic] =
    useState<MusicItem | null>(null);

  const [playing, setPlaying] = useState(false);

  /*
   * TEMPORÁRIO PARA TESTE.
   *
   * Depois vamos mover isso para:
   *
   * services/youtubeService.ts
   *
   * e futuramente para o backend da LayLay.
   */
  const YOUTUBE_API_KEY =
    'COLOQUE_SUA_CHAVE_AQUI';

  async function searchMusic() {
    const query = search.trim();

    if (!query) {
      return;
    }

    try {
      setLoading(true);

      const url =
        'https://www.googleapis.com/youtube/v3/search' +
        '?part=snippet' +
        '&type=video' +
        '&videoCategoryId=10' +
        '&maxResults=10' +
        `&q=${encodeURIComponent(query)}` +
        `&key=${YOUTUBE_API_KEY}`;

      const response = await fetch(url);

      const data = await response.json();

      if (!response.ok) {
        console.log('Erro YouTube:', data);
        return;
      }

      const musics: MusicItem[] =
        data.items.map((item: any) => ({
          id: item.id.videoId,

          title: decodeHtml(
            item.snippet.title,
          ),

          channel: decodeHtml(
            item.snippet.channelTitle,
          ),

          thumbnail:
            item.snippet.thumbnails?.high?.url ||
            item.snippet.thumbnails?.medium?.url ||
            item.snippet.thumbnails?.default?.url,
        }));

      setResults(musics);
    } catch (error) {
      console.log(
        'Erro ao pesquisar música:',
        error,
      );
    } finally {
      setLoading(false);
    }
  }

  function selectMusic(music: MusicItem) {
    setCurrentMusic(music);

    setPlaying(true);
  }

  function playNext() {
    if (!currentMusic || results.length === 0) {
      return;
    }

    const index = results.findIndex(
      music => music.id === currentMusic.id,
    );

    if (index === -1) {
      return;
    }

    const nextIndex =
      index + 1 >= results.length
        ? 0
        : index + 1;

    setCurrentMusic(results[nextIndex]);
    setPlaying(true);
  }

  function playPrevious() {
    if (!currentMusic || results.length === 0) {
      return;
    }

    const index = results.findIndex(
      music => music.id === currentMusic.id,
    );

    if (index === -1) {
      return;
    }

    const previousIndex =
      index - 1 < 0
        ? results.length - 1
        : index - 1;

    setCurrentMusic(
      results[previousIndex],
    );

    setPlaying(true);
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <FlatList
        data={results}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          styles.content
        }

        ListHeaderComponent={
          <>
            {/* CABEÇALHO */}

            <View style={styles.header}>
              <View>
                <Text style={styles.title}>
                  Música
                </Text>

                <Text style={styles.subtitle}>
                  Sua música com a LayLay
                </Text>
              </View>

              <TouchableOpacity
                style={styles.historyButton}
              >
                <MaterialCommunityIcons
                  name="history"
                  size={24}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </View>

            {/* BUSCA */}

            <View style={styles.searchContainer}>
              <MaterialCommunityIcons
                name="magnify"
                size={24}
                color="#88888F"
              />

              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar música..."
                placeholderTextColor="#74747B"
                returnKeyType="search"
                onSubmitEditing={
                  searchMusic
                }
              />

              {search.length > 0 && (
                <TouchableOpacity
                  onPress={() =>
                    setSearch('')
                  }
                >
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={21}
                    color="#77777F"
                  />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.searchButton}
              onPress={searchMusic}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator
                  color="#FFFFFF"
                />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="youtube"
                    size={24}
                    color="#FFFFFF"
                  />

                  <Text
                    style={
                      styles.searchButtonText
                    }
                  >
                    Pesquisar
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* PLAYER */}

            <Text style={styles.sectionTitle}>
              Tocando agora
            </Text>

            <View style={styles.playerCard}>
              {currentMusic ? (
                <>
                  <View
                    style={
                      styles.youtubePlayerContainer
                    }
                  >
                    <YoutubePlayer
                      height={205}
                      videoId={currentMusic.id}
                      play={playing}
                      onChangeState={state => {
                        if (
                          state === 'ended'
                        ) {
                          playNext();
                        }

                        if (
                          state === 'paused'
                        ) {
                          setPlaying(false);
                        }

                        if (
                          state === 'playing'
                        ) {
                          setPlaying(true);
                        }
                      }}
                    />
                  </View>

                  <Text
                    style={styles.musicTitle}
                    numberOfLines={2}
                  >
                    {currentMusic.title}
                  </Text>

                  <Text
                    style={styles.artist}
                    numberOfLines={1}
                  >
                    {currentMusic.channel}
                  </Text>
                </>
              ) : (
                <>
                  <View
                    style={
                      styles.emptyAlbum
                    }
                  >
                    <MaterialCommunityIcons
                      name="music-note"
                      size={65}
                      color="#E3364D"
                    />
                  </View>

                  <Text
                    style={styles.musicTitle}
                  >
                    Nenhuma música
                  </Text>

                  <Text
                    style={styles.artist}
                  >
                    Pesquise uma música para começar
                  </Text>
                </>
              )}

              {/* CONTROLES */}

              <View style={styles.controls}>
                <ControlButton
                  icon="shuffle-variant"
                  secondary
                />

                <ControlButton
                  icon="skip-previous"
                  onPress={playPrevious}
                />

                <TouchableOpacity
                  style={styles.playButton}
                  onPress={() =>
                    setPlaying(
                      current => !current,
                    )
                  }
                  disabled={!currentMusic}
                >
                  <MaterialCommunityIcons
                    name={
                      playing
                        ? 'pause'
                        : 'play'
                    }
                    size={38}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                <ControlButton
                  icon="skip-next"
                  onPress={playNext}
                />

                <ControlButton
                  icon="repeat"
                  secondary
                />
              </View>
            </View>

            {/* FONTES */}

            <Text style={styles.sectionTitle}>
              Fontes
            </Text>

            <View style={styles.sources}>
              <SourceButton
                icon="youtube"
                title="YouTube"
                active
              />

              <SourceButton
                icon="cellphone-music"
                title="Celular"
              />

              <SourceButton
                icon="monitor-speaker"
                title="PC"
              />
            </View>

            {results.length > 0 && (
              <Text
                style={styles.sectionTitle}
              >
                Resultados
              </Text>
            )}
          </>
        }

        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.musicResult,

              currentMusic?.id === item.id &&
                styles.musicResultActive,
            ]}
            onPress={() =>
              selectMusic(item)
            }
          >
            <Image
              source={{
                uri: item.thumbnail,
              }}
              style={styles.thumbnail}
            />

            <View
              style={styles.resultInfo}
            >
              <Text
                style={
                  styles.resultTitle
                }
                numberOfLines={2}
              >
                {item.title}
              </Text>

              <Text
                style={
                  styles.resultChannel
                }
                numberOfLines={1}
              >
                {item.channel}
              </Text>
            </View>

            <TouchableOpacity
              style={
                styles.resultPlayButton
              }
              onPress={() =>
                selectMusic(item)
              }
            >
              <MaterialCommunityIcons
                name={
                  currentMusic?.id ===
                    item.id && playing
                    ? 'pause'
                    : 'play'
                }
                size={24}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

/* -----------------------
   COMPONENTES
----------------------- */

function ControlButton({
  icon,
  secondary = false,
  onPress,
}: {
  icon: any;
  secondary?: boolean;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.controlButton}
      onPress={onPress}
    >
      <MaterialCommunityIcons
        name={icon}
        size={secondary ? 23 : 33}
        color={
          secondary
            ? '#88888F'
            : '#FFFFFF'
        }
      />
    </TouchableOpacity>
  );
}

function SourceButton({
  icon,
  title,
  active = false,
}: {
  icon: any;
  title: string;
  active?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.sourceButton,

        active &&
          styles.sourceButtonActive,
      ]}
    >
      <View
        style={[
          styles.sourceIcon,

          active &&
            styles.sourceIconActive,
        ]}
      >
        <MaterialCommunityIcons
          name={icon}
          size={27}
          color={
            active
              ? '#FFFFFF'
              : '#AAAAAF'
          }
        />
      </View>

      <Text
        style={[
          styles.sourceText,

          active &&
            styles.sourceTextActive,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

/* Corrige alguns caracteres HTML
   que podem vir dos títulos do YouTube. */
function decodeHtml(text: string) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

/* -----------------------
   ESTILOS
----------------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,

    backgroundColor: '#09090B',
  },

  content: {
    paddingHorizontal: 20,

    paddingBottom: 35,
  },

  header: {
    marginTop: 10,

    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  title: {
    color: '#FFFFFF',

    fontSize: 30,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#85858D',

    fontSize: 13,

    marginTop: 4,
  },

  historyButton: {
    width: 46,
    height: 46,

    borderRadius: 15,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#17171B',

    borderWidth: 1,
    borderColor: '#29292E',
  },

  searchContainer: {
    height: 54,

    marginTop: 24,

    paddingHorizontal: 15,

    flexDirection: 'row',
    alignItems: 'center',

    borderRadius: 18,

    backgroundColor: '#17171B',

    borderWidth: 1,
    borderColor: '#2A2A2F',
  },

  searchInput: {
    flex: 1,

    marginHorizontal: 10,

    color: '#FFFFFF',

    fontSize: 15,
  },

  searchButton: {
    height: 48,

    marginTop: 10,

    borderRadius: 16,

    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#C92E43',

    gap: 8,
  },

  searchButtonText: {
    color: '#FFFFFF',

    fontSize: 14,
    fontWeight: '600',
  },

  sectionTitle: {
    color: '#FFFFFF',

    fontSize: 18,
    fontWeight: '600',

    marginTop: 27,
    marginBottom: 12,
  },

  playerCard: {
    padding: 16,

    borderRadius: 24,

    backgroundColor: '#141417',

    borderWidth: 1,
    borderColor: '#32191E',
  },

  youtubePlayerContainer: {
    overflow: 'hidden',

    borderRadius: 18,

    backgroundColor: '#000000',
  },

  emptyAlbum: {
    height: 200,

    borderRadius: 18,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#231317',
  },

  musicTitle: {
    color: '#FFFFFF',

    fontSize: 18,
    fontWeight: '700',

    marginTop: 17,

    textAlign: 'center',
  },

  artist: {
    color: '#85858D',

    fontSize: 13,

    marginTop: 5,

    textAlign: 'center',
  },

  controls: {
    marginTop: 22,

    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  controlButton: {
    width: 44,
    height: 44,

    alignItems: 'center',
    justifyContent: 'center',
  },

  playButton: {
    width: 68,
    height: 68,

    borderRadius: 34,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#D32F46',
  },

  sources: {
    flexDirection: 'row',

    gap: 10,
  },

  sourceButton: {
    flex: 1,

    paddingVertical: 15,

    alignItems: 'center',

    borderRadius: 18,

    backgroundColor: '#151518',

    borderWidth: 1,
    borderColor: '#27272C',
  },

  sourceButtonActive: {
    borderColor: '#8F2636',

    backgroundColor: '#1D1215',
  },

  sourceIcon: {
    width: 46,
    height: 46,

    borderRadius: 14,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#242429',
  },

  sourceIconActive: {
    backgroundColor: '#B82B40',
  },

  sourceText: {
    color: '#88888F',

    fontSize: 12,
    fontWeight: '600',

    marginTop: 9,
  },

  sourceTextActive: {
    color: '#FFFFFF',
  },

  musicResult: {
    minHeight: 76,

    padding: 10,

    marginBottom: 9,

    flexDirection: 'row',
    alignItems: 'center',

    borderRadius: 17,

    backgroundColor: '#151518',

    borderWidth: 1,
    borderColor: '#25252A',
  },

  musicResultActive: {
    backgroundColor: '#1E1215',

    borderColor: '#70242F',
  },

  thumbnail: {
    width: 60,
    height: 60,

    borderRadius: 12,

    backgroundColor: '#222227',
  },

  resultInfo: {
    flex: 1,

    marginLeft: 12,
    marginRight: 8,
  },

  resultTitle: {
    color: '#FFFFFF',

    fontSize: 14,
    fontWeight: '600',

    lineHeight: 18,
  },

  resultChannel: {
    color: '#77777F',

    fontSize: 12,

    marginTop: 5,
  },

  resultPlayButton: {
    width: 42,
    height: 42,

    borderRadius: 21,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#A9293B',
  },
});