import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Button } from '@/components/ui';
import { uploadImage } from '@/lib/api/uploads';
import { parsePhotoUrls } from '@/lib/booking/property';
import { colors } from '@/lib/constants/colors';

const MAX_PROPERTY_PHOTOS = 6;

export function PropertyPhotoPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const photoUrls = parsePhotoUrls(value);

  const choosePhotos = async () => {
    const remaining = MAX_PROPERTY_PHOTOS - photoUrls.length;
    if (remaining <= 0) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo access needed', 'Allow photo access to add property photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.85,
    });
    if (result.canceled) return;

    setUploading(true);
    try {
      const uploaded = [...photoUrls];
      for (const asset of result.assets.slice(0, remaining)) {
        uploaded.push(await uploadImage(asset, 'profile'));
      }
      onChange(uploaded.join('\n'));
    } catch (error) {
      Alert.alert(
        'Photo upload failed',
        error instanceof Error ? error.message : 'Could not upload the selected photo.',
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Property photos</Text>
      <Text style={styles.hint}>
        {photoUrls.length > 0
          ? `${photoUrls.length} of ${MAX_PROPERTY_PHOTOS} photos uploaded`
          : 'Add up to 6 photos to help your cleaner prepare.'}
      </Text>
      <View style={styles.actions}>
        <Button
          title={uploading ? 'Uploading...' : 'Choose photos'}
          size="sm"
          variant="secondary"
          onPress={() => void choosePhotos()}
          loading={uploading}
          disabled={uploading || photoUrls.length >= MAX_PROPERTY_PHOTOS}
          style={styles.action}
        />
        {photoUrls.length > 0 ? (
          <Button
            title="Remove all"
            size="sm"
            variant="ghost"
            onPress={() => onChange('')}
            disabled={uploading}
            style={styles.action}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: { color: colors.foreground, fontSize: 13, fontWeight: '600' },
  hint: { color: colors.slate600, fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
});
