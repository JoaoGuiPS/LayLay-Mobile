import React, { useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

type Message = {
  id: string;
  text: string;
  sender: 'user' | 'laylay';
};

export default function ChatScreen() {
  const [text, setText] = useState('');

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Oi! Tudo ligado por aqui ❤️ O que vamos fazer?',
      sender: 'laylay',
    },
  ]);

  function sendMessage() {
    const message = text.trim();

    if (!message) {
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      text: message,
      sender: 'user',
    };

    setMessages(previous => [
      ...previous,
      userMessage,
    ]);

    setText('');

    // Resposta temporária.
    // Depois será substituída pela API real da LayLay.
    setTimeout(() => {
      const laylayMessage: Message = {
        id: `${Date.now()}-laylay`,
        text: `Recebi: "${message}". Ainda estou funcionando no modo de testes mobile 😄`,
        sender: 'laylay',
      };

      setMessages(previous => [
        ...previous,
        laylayMessage,
      ]);
    }, 700);
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
      >
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              L
            </Text>
          </View>

          <View>
            <Text style={styles.title}>
              LayLay
            </Text>

            <View style={styles.statusRow}>
              <View style={styles.onlineDot} />

              <Text style={styles.statusText}>
                Online
              </Text>
            </View>
          </View>
        </View>

        <FlatList
          data={messages}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.messages}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View
              style={[
                styles.message,

                item.sender === 'user'
                  ? styles.userMessage
                  : styles.laylayMessage,
              ]}
            >
              <Text style={styles.messageText}>
                {item.text}
              </Text>
            </View>
          )}
        />

        <View style={styles.inputArea}>
          <TouchableOpacity style={styles.addButton}>
            <Text style={styles.addText}>
              +
            </Text>
          </TouchableOpacity>

          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Fale com a LayLay..."
            placeholderTextColor="#73737A"
            multiline
          />

          <TouchableOpacity style={styles.micButton}>
            <Text style={styles.micText}>
              🎙️
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.sendButton}
            onPress={sendMessage}
          >
            <Text style={styles.sendText}>
              ➤
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
  },

  header: {
    height: 76,

    flexDirection: 'row',
    alignItems: 'center',

    paddingHorizontal: 18,

    borderBottomWidth: 1,
    borderBottomColor: '#241417',

    backgroundColor: '#0D0D10',
  },

  avatar: {
    width: 48,
    height: 48,

    borderRadius: 24,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#C6283D',

    marginRight: 12,
  },

  avatarText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },

  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },

  onlineDot: {
    width: 7,
    height: 7,

    borderRadius: 4,

    backgroundColor: '#3DDC84',

    marginRight: 6,
  },

  statusText: {
    color: '#929299',
    fontSize: 12,
  },

  messages: {
    padding: 15,
    paddingBottom: 20,
  },

  message: {
    maxWidth: '82%',

    paddingHorizontal: 15,
    paddingVertical: 11,

    marginBottom: 12,

    borderRadius: 18,
  },

  laylayMessage: {
    alignSelf: 'flex-start',

    backgroundColor: '#18181D',

    borderWidth: 1,
    borderColor: '#242429',

    borderBottomLeftRadius: 5,
  },

  userMessage: {
    alignSelf: 'flex-end',

    backgroundColor: '#9E2435',

    borderBottomRightRadius: 5,
  },

  messageText: {
    color: '#FFFFFF',

    fontSize: 15,
    lineHeight: 21,
  },

  inputArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',

    padding: 10,

    borderTopWidth: 1,
    borderTopColor: '#241417',

    backgroundColor: '#0D0D10',
  },

  addButton: {
    width: 42,
    height: 46,

    alignItems: 'center',
    justifyContent: 'center',
  },

  addText: {
    color: '#EF4057',

    fontSize: 30,
    fontWeight: '300',
  },

  input: {
    flex: 1,

    minHeight: 46,
    maxHeight: 120,

    paddingHorizontal: 16,
    paddingVertical: 11,

    borderRadius: 23,

    backgroundColor: '#18181D',

    borderWidth: 1,
    borderColor: '#28282E',

    color: '#FFFFFF',

    fontSize: 15,
  },

  micButton: {
    width: 46,
    height: 46,

    marginLeft: 6,

    borderRadius: 23,

    backgroundColor: '#21171A',

    alignItems: 'center',
    justifyContent: 'center',
  },

  micText: {
    fontSize: 19,
  },

  sendButton: {
    width: 46,
    height: 46,

    marginLeft: 6,

    borderRadius: 23,

    backgroundColor: '#D32F46',

    alignItems: 'center',
    justifyContent: 'center',
  },

  sendText: {
    color: '#FFFFFF',
    fontSize: 21,
  },
});