import { useMemo, useState } from 'react';
import { Alert, FlatList, Image, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, EmptyState, LoadingScreen, StatusBadge } from '@/components/ui';
import { getBookingMessageThread, moderateBookingMessage, sendBookingMessage, type BookingMessage } from '@/lib/api/messages';
import { uploadBookingMessageImage } from '@/lib/api/messageUploads';
import { appendMessageQuickReply, getMessageQuickReplies, isOwnBookingMessage, type MessageActorRole } from '@/lib/messages/presentation';
import { colors } from '@/lib/constants/colors';

interface BookingMessageThreadProps {
  bookingId: string;
  actorRole: MessageActorRole;
}

function MessageBubble({ message, own, actorRole, onModerate, moderating }: { message: BookingMessage; own: boolean; actorRole: MessageActorRole; onModerate: (action: 'flag' | 'remove' | 'restore') => void; moderating: boolean }) {
  return (
    <View style={[styles.bubbleRow, own && styles.bubbleRowOwn]}>
      <View style={[styles.bubble, own ? styles.bubbleOwn : styles.bubbleOther]}>
        <Text style={[styles.sender, own && styles.textOwn]}>{message.sender.name || 'Sweep user'}</Text>
        {message.body ? <Text style={[styles.body, own && styles.textOwn]}>{message.body}</Text> : null}
        {message.originalBody ? (
          <View style={styles.translation}>
            <Text style={styles.translationText}>Translated from {message.translatedFromLanguage === 'es' ? 'Spanish' : 'English'}: {message.originalBody}</Text>
          </View>
        ) : null}
        {message.photoUrls.map((url) => <Image key={url} source={{ uri: url }} style={styles.photo} accessibilityLabel="Booking message attachment" />)}
        <Text style={[styles.time, own && styles.timeOwn]}>{new Date(message.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</Text>
        {actorRole === 'admin' ? (
          <View style={styles.moderationRow}>
            <Button title="Flag" size="sm" variant="secondary" onPress={() => onModerate('flag')} disabled={moderating} style={styles.moderationButton} />
            <Button title={message.moderationStatus === 'removed' ? 'Restore' : 'Remove'} size="sm" variant={message.moderationStatus === 'removed' ? 'secondary' : 'destructive'} onPress={() => onModerate(message.moderationStatus === 'removed' ? 'restore' : 'remove')} disabled={moderating} style={styles.moderationButton} />
          </View>
        ) : null}
        {actorRole === 'admin' && message.moderationStatus !== 'visible' ? <StatusBadge status={message.moderationStatus} /> : null}
      </View>
    </View>
  );
}

export function BookingMessageThread({ bookingId, actorRole }: BookingMessageThreadProps) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const threadQuery = useQuery({ queryKey: ['booking', bookingId, 'messages'], queryFn: () => getBookingMessageThread(bookingId) });
  const thread = threadQuery.data;
  const replies = useMemo(() => getMessageQuickReplies(actorRole), [actorRole]);

  const sendMutation = useMutation({
    mutationFn: async () => {
      const photoUrls: string[] = [];
      for (const photo of photos) photoUrls.push(await uploadBookingMessageImage(photo));
      return sendBookingMessage(bookingId, { ...(draft.trim() ? { body: draft.trim() } : {}), ...(photoUrls.length ? { photoUrls } : {}) });
    },
    onSuccess: async () => {
      setDraft('');
      setPhotos([]);
      await queryClient.invalidateQueries({ queryKey: ['booking', bookingId, 'messages'] });
      await queryClient.invalidateQueries({ queryKey: ['messages', 'unread-count'] });
    },
    onError: () => Alert.alert('Message not sent', 'Check your connection and try again.'),
  });
  const moderateMutation = useMutation({
    mutationFn: ({ messageId, action }: { messageId: string; action: 'flag' | 'remove' | 'restore' }) => moderateBookingMessage({ bookingId, messageId, action }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['booking', bookingId, 'messages'] }),
    onError: () => Alert.alert('Moderation failed', 'The message was not changed.'),
  });

  const pickPhotos = async () => {
    const remaining = 5 - photos.length;
    if (remaining <= 0) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsMultipleSelection: true, selectionLimit: remaining, quality: 0.85 });
    if (!result.canceled) setPhotos((current) => [...current, ...result.assets.filter((asset) => !current.some((item) => item.uri === asset.uri))].slice(0, 5));
  };

  if (threadQuery.isLoading) return <LoadingScreen />;
  if (!thread) return <EmptyState title="Conversation unavailable" subtitle="This booking conversation could not be loaded." actionLabel="Retry" onAction={threadQuery.refetch} />;
  const retainedUntil = thread.retainedUntil ? new Date(thread.retainedUntil).toLocaleDateString() : null;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <FlatList
        contentContainerStyle={styles.list}
        data={thread.messages}
        keyExtractor={(message) => message.id}
        refreshing={threadQuery.isRefetching}
        onRefresh={threadQuery.refetch}
        ListHeaderComponent={<View style={styles.header}><Text style={styles.title}>Messages with {thread.counterpart.name || 'your booking contact'}</Text><Text style={styles.subtitle}>{thread.readOnly ? retainedUntil ? `This conversation is read-only and retained until ${retainedUntil}.` : 'This conversation is read-only.' : 'Share arrival notes, entry details, and photos for this booking.'}</Text></View>}
        ListEmptyComponent={<EmptyState title="No messages yet" subtitle="Use this thread for booking-specific details." />}
        renderItem={({ item }) => <MessageBubble message={item} own={isOwnBookingMessage(actorRole, thread.counterpart.id, item.senderId)} actorRole={actorRole} moderating={moderateMutation.isPending && moderateMutation.variables?.messageId === item.id} onModerate={(action) => Alert.alert(`${action.charAt(0).toUpperCase()}${action.slice(1)} message?`, 'This changes what booking participants can see.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Confirm', style: action === 'remove' ? 'destructive' : 'default', onPress: () => moderateMutation.mutate({ messageId: item.id, action }) }])} />}
      />
      {thread.canSend ? (
        <View style={styles.composer}>
          {replies.length ? <View style={styles.quickReplies}>{replies.map((reply) => <TouchableOpacity key={reply} style={styles.quickReply} onPress={() => setDraft((current) => appendMessageQuickReply(current, reply))}><Text style={styles.quickReplyText}>{reply}</Text></TouchableOpacity>)}</View> : null}
          <TextInput value={draft} onChangeText={setDraft} placeholder="Write a message about this booking..." placeholderTextColor={colors.muted} multiline style={styles.input} />
          {photos.map((photo, index) => <View key={photo.uri} style={styles.attachment}><Text numberOfLines={1} style={styles.attachmentName}>{photo.fileName ?? `Photo ${index + 1}`}</Text><TouchableOpacity onPress={() => setPhotos((current) => current.filter((item) => item.uri !== photo.uri))}><Text style={styles.remove}>Remove</Text></TouchableOpacity></View>)}
          <View style={styles.composerActions}><Button title={`Photos (${photos.length}/5)`} variant="secondary" size="sm" onPress={pickPhotos} disabled={photos.length >= 5 || sendMutation.isPending} style={styles.actionButton} /><Button title="Send" size="sm" onPress={() => sendMutation.mutate()} loading={sendMutation.isPending} disabled={!draft.trim() && photos.length === 0} style={styles.actionButton} /></View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, paddingBottom: 24 },
  header: { gap: 5, marginBottom: 18 },
  title: { fontSize: 22, fontWeight: '700', color: colors.foreground },
  subtitle: { fontSize: 13, lineHeight: 19, color: colors.slate600 },
  bubbleRow: { alignItems: 'flex-start', marginBottom: 12 },
  bubbleRowOwn: { alignItems: 'flex-end' },
  bubble: { maxWidth: '86%', borderRadius: 16, padding: 12, gap: 6 },
  bubbleOwn: { backgroundColor: colors.forest700 },
  bubbleOther: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  sender: { fontSize: 11, color: colors.muted },
  body: { fontSize: 15, lineHeight: 21, color: colors.foreground },
  textOwn: { color: colors.white },
  translation: { borderRadius: 10, padding: 8, backgroundColor: 'rgba(255,255,255,0.15)' },
  translationText: { fontSize: 12, lineHeight: 17, color: colors.slate600 },
  photo: { width: 220, height: 160, borderRadius: 10, backgroundColor: colors.slate100 },
  time: { fontSize: 10, color: colors.muted },
  timeOwn: { color: colors.forest100 },
  moderationRow: { flexDirection: 'row', gap: 6 },
  moderationButton: { flex: 1 },
  composer: { borderTopWidth: 1, borderTopColor: colors.border, padding: 12, gap: 9, backgroundColor: colors.white },
  quickReplies: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  quickReply: { borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.slate100 },
  quickReplyText: { fontSize: 11, color: colors.slate600 },
  input: { minHeight: 70, maxHeight: 130, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 10, color: colors.foreground, textAlignVertical: 'top' },
  attachment: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  attachmentName: { flex: 1, fontSize: 12, color: colors.slate600 },
  remove: { color: colors.error, fontWeight: '600', fontSize: 12 },
  composerActions: { flexDirection: 'row', gap: 8 },
  actionButton: { flex: 1 },
});
