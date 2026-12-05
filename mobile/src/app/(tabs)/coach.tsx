import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Heading, T } from '@/components/ui';
import { useClient } from '@/lib/auth';
import { Space, useColors } from '@/lib/theme';
import type { ChatMessage } from '@/lib/types';

/**
 * The same AI coach as the website, with the same memory: every message is stored on the
 * server, so a chat started here continues on the web and the other way round.
 */
export default function CoachScreen() {
  const client = useClient();
  const c = useColors();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    client
      .coachHistory()
      .then((r) => {
        setMessages(r.messages);
        setHasMore(r.hasMore);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [client]);

  async function loadEarlier() {
    const first = messages[0];
    if (!first) return;
    const r = await client.coachHistory(first.createdAt);
    setMessages((m) => [...r.messages, ...m]);
    setHasMore(r.hasMore);
  }

  async function send() {
    const q = text.trim();
    if (!q || sending) return;
    setSending(true);
    setError(null);
    setText('');
    try {
      const { user, reply } = await client.askCoach(q);
      setMessages((m) => [...m, user, reply]);
    } catch (e) {
      setText(q);
      setError(e instanceof Error ? e.message : 'The coach could not answer');
    } finally {
      setSending(false);
    }
  }

  // Newest at the bottom: the list is inverted, so feed it newest first.
  const data = [...messages].reverse();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        <View style={{ paddingHorizontal: Space.lg }}>
          <Heading title="Coach" />
        </View>
        {loading ? (
          <ActivityIndicator style={{ marginTop: Space.xl }} />
        ) : (
          <FlatList
            ref={list}
            inverted
            data={data}
            keyExtractor={(m) => m.id}
            contentContainerStyle={{ padding: Space.lg, gap: Space.sm }}
            keyboardDismissMode="interactive"
            ListHeaderComponent={
              sending ? (
                <View style={[styles.bubble, { backgroundColor: c.card, alignSelf: 'flex-start' }]}>
                  <T tone="muted">Thinking…</T>
                </View>
              ) : undefined
            }
            ListFooterComponent={
              hasMore ? (
                <Button small variant="secondary" title="Load earlier messages" onPress={loadEarlier} />
              ) : messages.length === 0 ? (
                <T tone="muted">
                  Ask about your training, food or progress. The coach sees your logs and remembers
                  every chat.
                </T>
              ) : undefined
            }
            renderItem={({ item }) => (
              <View
                style={[
                  styles.bubble,
                  item.role === 'user'
                    ? { backgroundColor: c.brand, alignSelf: 'flex-end' }
                    : { backgroundColor: c.card, alignSelf: 'flex-start' },
                ]}>
                <T selectable style={item.role === 'user' ? { color: '#fff' } : undefined}>
                  {item.content}
                </T>
              </View>
            )}
          />
        )}
        {error ? (
          <T tone="danger" style={{ paddingHorizontal: Space.lg }}>
            {error}
          </T>
        ) : null}
        <View style={[styles.composer, { borderTopColor: c.border }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Ask your coach"
            placeholderTextColor={c.muted}
            multiline
            style={[styles.input, { color: c.text, borderColor: c.border }]}
          />
          <Button small title="Send" onPress={send} busy={sending} disabled={!text.trim()} />
        </View>
        <View style={{ height: Platform.OS === 'ios' ? 84 : 0 }} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bubble: { maxWidth: '85%', borderRadius: 16, borderCurve: 'continuous', padding: Space.md },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Space.sm,
    padding: Space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 140,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: Space.md,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 16,
  },
});
