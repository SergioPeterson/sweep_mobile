import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui';
import { uploadProfilePhoto } from '@/lib/api/profilePhoto';

export function ProfilePhotoUploader() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: uploadProfilePhoto,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cleaner-profile'] }),
    onError: (error: Error) => Alert.alert('Photo upload failed', error.message),
  });

  const choosePhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo access needed', 'Allow photo access to update your profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    const asset = result.assets?.[0];
    if (!result.canceled && asset) {
      mutation.mutate({ uri: asset.uri, fileName: asset.fileName, mimeType: asset.mimeType });
    }
  };

  return <Button title={mutation.isPending ? 'Uploading...' : 'Update photo'} variant="secondary" size="sm" onPress={() => void choosePhoto()} loading={mutation.isPending} />;
}
