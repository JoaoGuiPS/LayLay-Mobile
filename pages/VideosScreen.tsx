import React, { useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

export default function VideosScreen() {
  const [search, setSearch] = useState('');

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>
          Vídeos
        </Text>

        <Text style={styles.subtitle}>
          Assista onde quiser
        </Text>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>
            🔎
          </Text>

          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Pesquisar vídeos..."
            placeholderTextColor="#73737A"
          />
        </View>

        <Text style={styles.sectionTitle}>
          Assistir de
        </Text>

        <VideoSource
          icon="▶"
          title="YouTube"
          description="Pesquisar vídeos online"
        />

        <VideoSource
          icon="▣"
          title="Meu celular"
          description="Vídeos da sua galeria"
        />

        <VideoSource
          icon="PC"
          title="Meu computador"
          description="Vídeos disponíveis no PC"
        />

        <Text style={styles.sectionTitle}>
          Continuar assistindo
        </Text>

        <View style={styles.emptyCard}>
          <View style={styles.emptyIconContainer}>
            <Text style={styles.emptyIcon}>
              ▶
            </Text>
          </View>

          <Text style={styles.emptyTitle}>
            Nenhum vídeo recente
          </Text>

          <Text style={styles.emptyDescription}>
            Os vídeos que você assistir aparecerão aqui.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function VideoSource({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <TouchableOpacity style={styles.sourceCard}>
      <View style={styles.sourceIcon}>
        <Text style={styles.sourceEmoji}>
          {icon}
        </Text>
      </View>

      <View style={styles.sourceInfo}>
        <Text style={styles.sourceTitle}>
          {title}
        </Text>

        <Text style={styles.sourceDescription}>
          {description}
        </Text>
      </View>

      <Text style={styles.arrow}>
        ›
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
  },

  content: {
    paddingHorizontal: 20,
    paddingBottom: 35,
  },

  title: {
    color: '#FFFFFF',

    fontSize: 28,
    fontWeight: 'bold',

    marginTop: 10,
  },

  subtitle: {
    color: '#85858D',

    marginTop: 5,
  },

  searchBox: {
    height: 52,

    marginTop: 22,

    flexDirection: 'row',
    alignItems: 'center',

    paddingHorizontal: 15,

    borderRadius: 17,

    backgroundColor: '#18181D',

    borderWidth: 1,
    borderColor: '#29292F',
  },

  searchIcon: {
    fontSize: 17,

    marginRight: 9,
  },

  searchInput: {
    flex: 1,

    color: '#FFFFFF',

    fontSize: 15,
  },

  sectionTitle: {
    color: '#FFFFFF',

    fontSize: 18,
    fontWeight: '600',

    marginTop: 26,
    marginBottom: 12,
  },

  sourceCard: {
    padding: 15,

    marginBottom: 10,

    flexDirection: 'row',
    alignItems: 'center',

    borderRadius: 18,

    backgroundColor: '#151518',

    borderWidth: 1,
    borderColor: '#26262B',
  },

  sourceIcon: {
    width: 55,
    height: 55,

    alignItems: 'center',
    justifyContent: 'center',

    borderRadius: 16,

    backgroundColor: '#29171B',
  },

  sourceEmoji: {
    color: '#EF4057',

    fontSize: 18,
    fontWeight: 'bold',
  },

  sourceInfo: {
    flex: 1,

    marginLeft: 14,
  },

  sourceTitle: {
    color: '#FFFFFF',

    fontSize: 16,
    fontWeight: '600',
  },

  sourceDescription: {
    color: '#77777F',

    fontSize: 12,

    marginTop: 4,
  },

  arrow: {
    color: '#A5A5AB',

    fontSize: 30,
  },

  emptyCard: {
    paddingVertical: 42,
    paddingHorizontal: 20,

    alignItems: 'center',

    borderRadius: 20,

    backgroundColor: '#121215',

    borderWidth: 1,
    borderColor: '#28282D',
  },

  emptyIconContainer: {
    width: 65,
    height: 65,

    borderRadius: 33,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#29171B',
  },

  emptyIcon: {
    color: '#EF4057',

    fontSize: 29,
  },

  emptyTitle: {
    color: '#D4D4D8',

    fontSize: 15,
    fontWeight: '600',

    marginTop: 14,
  },

  emptyDescription: {
    color: '#707078',

    fontSize: 12,

    textAlign: 'center',

    marginTop: 5,
  },
});