import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

export default function SettingsScreen() {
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
          Configurações
        </Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              L
            </Text>
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              LayLay
            </Text>

            <Text style={styles.profileDescription}>
              Sua assistente
            </Text>

            <Text style={styles.profileStatus}>
              ● Sistema online
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          Conexões
        </Text>

        <SettingCard
          icon="🧠"
          title="Cérebro"
          subtitle="LayLay Cloud"
          online
        />

        <SettingCard
          icon="🖥️"
          title="Computador"
          subtitle="PC Gateway"
          online
        />

        <SettingCard
          icon="🏠"
          title="LayLay Home"
          subtitle="Automação residencial"
          online
        />

        <Text style={styles.sectionTitle}>
          Aplicativo
        </Text>

        <SettingCard
          icon="🔔"
          title="Notificações"
          subtitle="Alertas e avisos"
        />

        <SettingCard
          icon="🎨"
          title="Aparência"
          subtitle="Tema e personalização"
        />

        <SettingCard
          icon="🎙️"
          title="Voz da LayLay"
          subtitle="Microfone e respostas"
        />

        <SettingCard
          icon="🔐"
          title="Privacidade"
          subtitle="Permissões e dados"
        />

        <Text style={styles.sectionTitle}>
          Sobre
        </Text>

        <SettingCard
          icon="❤️"
          title="LayLay Mobile"
          subtitle="Versão 0.1.0"
        />

        <Text style={styles.footer}>
          LayLay
        </Text>

        <Text style={styles.footerSub}>
          Mobile • 0.1.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingCard({
  icon,
  title,
  subtitle,
  online = false,
}: {
  icon: string;
  title: string;
  subtitle: string;
  online?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.settingCard}>
      <View style={styles.settingIcon}>
        <Text style={styles.settingEmoji}>
          {icon}
        </Text>
      </View>

      <View style={styles.settingInfo}>
        <Text style={styles.settingTitle}>
          {title}
        </Text>

        <Text
          style={[
            styles.settingSubtitle,
            online && styles.onlineText,
          ]}
        >
          {online ? `● ${subtitle}` : subtitle}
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

  profileCard: {
    marginTop: 22,

    padding: 18,

    flexDirection: 'row',
    alignItems: 'center',

    borderRadius: 20,

    backgroundColor: '#151518',

    borderWidth: 1,
    borderColor: '#32191E',
  },

  avatar: {
    width: 62,
    height: 62,

    marginRight: 15,

    borderRadius: 31,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#C6283D',
  },

  avatarText: {
    color: '#FFFFFF',

    fontSize: 27,
    fontWeight: 'bold',
  },

  profileInfo: {
    flex: 1,
  },

  profileName: {
    color: '#FFFFFF',

    fontSize: 19,
    fontWeight: 'bold',
  },

  profileDescription: {
    color: '#85858D',

    fontSize: 12,

    marginTop: 2,
  },

  profileStatus: {
    color: '#3DDC84',

    fontSize: 12,

    marginTop: 5,
  },

  sectionTitle: {
    color: '#8C8C94',

    fontSize: 12,
    fontWeight: '600',

    textTransform: 'uppercase',

    marginTop: 27,
    marginBottom: 10,
  },

  settingCard: {
    padding: 14,

    marginBottom: 9,

    flexDirection: 'row',
    alignItems: 'center',

    borderRadius: 17,

    backgroundColor: '#151518',

    borderWidth: 1,
    borderColor: '#25252A',
  },

  settingIcon: {
    width: 48,
    height: 48,

    borderRadius: 14,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#29171B',
  },

  settingEmoji: {
    fontSize: 22,
  },

  settingInfo: {
    flex: 1,

    marginLeft: 13,
  },

  settingTitle: {
    color: '#FFFFFF',

    fontSize: 15,
    fontWeight: '600',
  },

  settingSubtitle: {
    color: '#77777F',

    fontSize: 12,

    marginTop: 3,
  },

  onlineText: {
    color: '#3DDC84',
  },

  arrow: {
    color: '#A5A5AB',

    fontSize: 30,
  },

  footer: {
    color: '#EF4057',

    fontSize: 14,
    fontWeight: 'bold',

    textAlign: 'center',

    marginTop: 38,
  },

  footerSub: {
    color: '#55555C',

    fontSize: 11,

    textAlign: 'center',

    marginTop: 4,
  },
});