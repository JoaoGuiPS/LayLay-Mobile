import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
} from 'firebase/firestore';
import { db } from './client';
import { ChatMode, cleanTitle } from '../chat/model';

export type Message = {
  id: string;
  sender: 'user' | 'laylay';
  text: string;
  time: number;
  mode: ChatMode;
};

export type Conversation = {
  id: string;
  title: string;
  updatedAt: number;
};

export type Exchange = {
  conversationId: string;
  requestId: string;
  text: string;
  reply: string;
  mode: ChatMode;
  time: number;
  origin?: string;
};

function requireDb() {
  if (!db) {
    throw new Error('Firebase ainda não configurado.');
  }
  return db;
}

export function newConversationId(uid: string): string {
  const firestore = requireDb();
  return doc(collection(firestore, 'users', uid, 'conversations')).id;
}

export function newRequestId(uid: string, conversationId: string): string {
  const firestore = requireDb();
  return doc(collection(firestore, 'users', uid, 'conversations', conversationId, 'messages')).id;
}

export function watchConversations(
  uid: string,
  onData: (items: Conversation[], fromCache: boolean) => void,
  onError: (error: unknown) => void,
): () => void {
  if (!db) {
    onData([], false);
    return () => {};
  }

  const q = query(
    collection(db, 'users', uid, 'conversations'),
    orderBy('updatedAt', 'desc'),
    limit(100),
  );

  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    snapshot => {
      const items: Conversation[] = snapshot.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          title: typeof data.title === 'string' && data.title.trim() ? data.title : 'Conversa',
          updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
        };
      });
      onData(items, snapshot.metadata.fromCache);
    },
    onError,
  );
}

export function watchMessages(
  uid: string,
  conversationId: string,
  onData: (items: Message[], fromCache: boolean) => void,
  onError: (error: unknown) => void,
): () => void {
  if (!db) {
    onData([], false);
    return () => {};
  }

  const q = query(
    collection(db, 'users', uid, 'conversations', conversationId, 'messages'),
    orderBy('time', 'desc'),
    limit(200),
  );

  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    snapshot => {
      const items: Message[] = snapshot.docs
        .map(d => {
          const data = d.data();
          return {
            id: d.id,
            sender: data.sender === 'user' ? ('user' as const) : ('laylay' as const),
            text: typeof data.text === 'string' ? data.text : '',
            time: typeof data.time === 'number' ? data.time : 0,
            mode: data.mode === 'desktop' ? ('desktop' as const) : ('demo' as const),
          };
        })
        .reverse();
      onData(items, snapshot.metadata.fromCache);
    },
    onError,
  );
}

export async function saveExchange(uid: string, exchange: Exchange): Promise<void> {
  const firestore = requireDb();
  const convRef = doc(firestore, 'users', uid, 'conversations', exchange.conversationId);
  const convSnap = await getDoc(convRef);

  const batch = writeBatch(firestore);
  if (!convSnap.exists()) {
    batch.set(convRef, {
      title: cleanTitle(exchange.text) || 'Conversa',
      updatedAt: exchange.time,
    });
  } else {
    batch.update(convRef, {
      updatedAt: exchange.time,
    });
  }

  const messagesCol = collection(
    firestore,
    'users',
    uid,
    'conversations',
    exchange.conversationId,
    'messages',
  );

  batch.set(doc(messagesCol, `${exchange.requestId}-user`), {
    sender: 'user',
    text: exchange.text,
    time: exchange.time,
    mode: exchange.mode,
  });

  batch.set(doc(messagesCol, `${exchange.requestId}-laylay`), {
    sender: 'laylay',
    text: exchange.reply,
    time: exchange.time + 1,
    mode: exchange.mode,
  });

  await batch.commit();
}

export async function renameConversation(
  uid: string,
  conversationId: string,
  title: string,
): Promise<void> {
  const firestore = requireDb();
  const nextTitle = cleanTitle(title);
  if (!nextTitle) {
    throw new Error('Informe um título válido.');
  }
  const convRef = doc(firestore, 'users', uid, 'conversations', conversationId);
  const batch = writeBatch(firestore);
  batch.set(convRef, { title: nextTitle }, { merge: true });
  await batch.commit();
}
