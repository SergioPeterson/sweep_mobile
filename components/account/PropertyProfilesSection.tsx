import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAddress,
  deleteAddress,
  getAddresses,
  updateAddress,
  type AddressInput,
  type UserAddress,
} from '@/lib/api/addresses';
import {
  buildDefaultCleaningChecklist,
  buildPetInfo,
  CLEANING_ROOM_OPTIONS,
  createEmptyPropertyForm,
  parsePhotoUrls,
  PROPERTY_PET_STAY_OPTIONS,
  PROPERTY_PET_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  validatePropertyForm,
  type CleaningPriority,
  type PropertyFormState,
  type PropertyPetType,
  type PropertyType,
} from '@/lib/booking/property';
import { colors } from '@/lib/constants/colors';
import { Button, Card } from '@/components/ui';
import { PropertyPhotoPicker } from '@/components/booking/PropertyPhotoPicker';

const PRIORITY_OPTIONS: Array<{ value: CleaningPriority; label: string }> = [
  { value: 'skip', label: 'Skip' },
  { value: 'standard', label: 'Standard' },
  { value: 'priority', label: 'Priority' },
];

function addressToForm(address: UserAddress): PropertyFormState {
  return {
    id: address.id,
    label: address.label ?? '',
    propertyType: address.propertyType ?? '',
    street: address.street,
    unit: address.unit ?? '',
    city: address.city,
    state: address.state,
    zip: address.zip,
    bedrooms: String(address.bedrooms ?? 1),
    bathrooms: String(address.bathrooms ?? 1),
    squareFeet: address.squareFeet == null ? '' : String(address.squareFeet),
    accessInstructions: address.accessInstructions ?? '',
    parkingInfo: address.parkingInfo ?? '',
    specialInstructions: address.specialInstructions ?? '',
    photoUrlsText: (address.photoUrls ?? []).join('\n'),
    hasPets: Boolean(address.petInfo?.pets.length),
    pets: address.petInfo?.pets.map((pet) => ({
      type: pet.type,
      count: String(pet.count),
      names: (pet.names ?? []).join(', '),
    })) ?? [{ type: 'dog', count: '1', names: '' }],
    behaviorNotes: address.petInfo?.behaviorNotes ?? '',
    stayLocation: address.petInfo?.stayLocation ?? '',
    allergyNotes: address.petInfo?.allergyNotes ?? '',
    cleaningChecklist: address.cleaningChecklist ?? buildDefaultCleaningChecklist(),
    isDefault: address.isDefault,
  };
}

function formToPayload(form: PropertyFormState): AddressInput {
  return {
    label: form.label.trim() || undefined,
    propertyType: form.propertyType || undefined,
    street: form.street.trim(),
    unit: form.unit.trim() || undefined,
    city: form.city.trim(),
    state: form.state.trim(),
    zip: form.zip.trim(),
    bedrooms: Number(form.bedrooms),
    bathrooms: Number(form.bathrooms),
    squareFeet: form.squareFeet.trim() ? Number(form.squareFeet) : undefined,
    accessInstructions: form.accessInstructions.trim() || undefined,
    parkingInfo: form.parkingInfo.trim() || undefined,
    specialInstructions: form.specialInstructions.trim() || undefined,
    cleaningChecklist: form.cleaningChecklist,
    photoUrls: parsePhotoUrls(form.photoUrlsText),
    petInfo: buildPetInfo(form),
    isDefault: form.isDefault,
  };
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'number-pad';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        keyboardType={keyboardType}
        style={[styles.input, multiline && styles.multilineInput]}
      />
    </View>
  );
}

function ChoiceRow<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T | '';
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.choiceRow}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.choice, selected && styles.choiceSelected]}
          >
            <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function PropertyEditor({
  initialForm,
  saving,
  onSave,
  onCancel,
}: {
  initialForm: PropertyFormState;
  saving: boolean;
  onSave: (form: PropertyFormState) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState<string | null>(null);
  const setValue = <K extends keyof PropertyFormState>(key: K, value: PropertyFormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = () => {
    const validationError = validatePropertyForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    onSave(form);
  };

  return (
    <Card style={styles.editorCard}>
      <Text style={styles.editorTitle}>{form.id ? 'Edit property' : 'Add a property'}</Text>
      <Text style={styles.bodyText}>
        These details prefill future bookings and help your cleaner arrive prepared.
      </Text>

      <Field label="Property nickname" value={form.label} onChangeText={(value) => setValue('label', value)} placeholder="My apartment" />
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>Property type</Text>
        <ChoiceRow<PropertyType> options={PROPERTY_TYPE_OPTIONS} value={form.propertyType} onChange={(value) => setValue('propertyType', value)} />
      </View>
      <Field label="Street" value={form.street} onChangeText={(value) => setValue('street', value)} placeholder="123 Main St" />
      <Field label="Unit" value={form.unit} onChangeText={(value) => setValue('unit', value)} placeholder="Apt 4B" />
      <View style={styles.inlineFields}>
        <View style={styles.flexField}><Field label="City" value={form.city} onChangeText={(value) => setValue('city', value)} /></View>
        <View style={styles.smallField}><Field label="State" value={form.state} onChangeText={(value) => setValue('state', value)} /></View>
      </View>
      <Field label="ZIP" value={form.zip} onChangeText={(value) => setValue('zip', value)} keyboardType="number-pad" placeholder="94103" />
      <View style={styles.inlineFields}>
        <View style={styles.flexField}><Field label="Bedrooms" value={form.bedrooms} onChangeText={(value) => setValue('bedrooms', value)} keyboardType="number-pad" /></View>
        <View style={styles.flexField}><Field label="Bathrooms" value={form.bathrooms} onChangeText={(value) => setValue('bathrooms', value)} keyboardType="number-pad" /></View>
      </View>
      <Field label="Approx. square feet" value={form.squareFeet} onChangeText={(value) => setValue('squareFeet', value)} keyboardType="number-pad" placeholder="1500" />
      <Field label="Access instructions" value={form.accessInstructions} onChangeText={(value) => setValue('accessInstructions', value)} multiline placeholder="Gate code, lockbox, callbox, or arrival notes" />
      <Field label="Parking info" value={form.parkingInfo} onChangeText={(value) => setValue('parkingInfo', value)} multiline placeholder="Driveway, guest parking, street cleaning, or garage details" />
      <PropertyPhotoPicker value={form.photoUrlsText} onChange={(value) => setValue('photoUrlsText', value)} />

      <View style={styles.panel}>
        <View style={styles.switchRow}>
          <Text style={styles.panelTitle}>This property has pets</Text>
          <Switch
            value={form.hasPets}
            onValueChange={(value) => setValue('hasPets', value)}
            trackColor={{ false: colors.slate300, true: colors.forest200 }}
            thumbColor={form.hasPets ? colors.forest700 : colors.white}
          />
        </View>
        {form.hasPets ? (
          <View style={styles.subsection}>
            {form.pets.map((pet, index) => (
              <View key={`${pet.type}:${index}`} style={styles.petCard}>
                <Text style={styles.fieldLabel}>Pet type</Text>
                <ChoiceRow<PropertyPetType>
                  options={PROPERTY_PET_TYPE_OPTIONS}
                  value={pet.type}
                  onChange={(type) => setValue('pets', form.pets.map((entry, petIndex) => petIndex === index ? { ...entry, type } : entry))}
                />
                <Field label="Count" value={pet.count} onChangeText={(count) => setValue('pets', form.pets.map((entry, petIndex) => petIndex === index ? { ...entry, count } : entry))} keyboardType="number-pad" />
                <Field label="Names (optional)" value={pet.names} onChangeText={(names) => setValue('pets', form.pets.map((entry, petIndex) => petIndex === index ? { ...entry, names } : entry))} placeholder="Milo, Luna" />
                {form.pets.length > 1 ? <Button title="Remove pet type" size="sm" variant="ghost" onPress={() => setValue('pets', form.pets.filter((_, petIndex) => petIndex !== index))} /> : null}
              </View>
            ))}
            {form.pets.length < 4 ? <Button title="Add another pet type" size="sm" variant="secondary" onPress={() => setValue('pets', [...form.pets, { type: 'cat', count: '1', names: '' }])} /> : null}
            <Field label="Behavior notes" value={form.behaviorNotes} onChangeText={(value) => setValue('behaviorNotes', value)} multiline placeholder="Friendly, shy, may bark, or should stay crated" />
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Where pets stay</Text>
              <ChoiceRow options={PROPERTY_PET_STAY_OPTIONS} value={form.stayLocation} onChange={(value) => setValue('stayLocation', value)} />
            </View>
            <Field label="Allergy or product notes" value={form.allergyNotes} onChangeText={(value) => setValue('allergyNotes', value)} multiline placeholder="Anything the cleaner should avoid around your pets" />
          </View>
        ) : null}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Default cleaning checklist</Text>
        <Text style={styles.bodyText}>Choose which rooms to skip or prioritize for this property.</Text>
        {CLEANING_ROOM_OPTIONS.map((room) => {
          const current = form.cleaningChecklist.rooms.find((entry) => entry.roomKey === room.value)?.priority ?? 'standard';
          return (
            <View key={room.value} style={styles.checklistRow}>
              <Text style={styles.checklistLabel}>{room.label}</Text>
              <ChoiceRow
                options={PRIORITY_OPTIONS}
                value={current}
                onChange={(priority) => setValue('cleaningChecklist', {
                  version: 1,
                  rooms: form.cleaningChecklist.rooms.map((entry) => entry.roomKey === room.value ? { ...entry, priority } : entry),
                })}
              />
            </View>
          );
        })}
        <Field label="Special cleaning instructions" value={form.specialInstructions} onChangeText={(value) => setValue('specialInstructions', value)} multiline placeholder="Supplies, surfaces, or rooms needing extra care" />
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Use this as my default property</Text>
        <Switch
          value={form.isDefault}
          onValueChange={(value) => setValue('isDefault', value)}
          trackColor={{ false: colors.slate300, true: colors.forest200 }}
          thumbColor={form.isDefault ? colors.forest700 : colors.white}
        />
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <View style={styles.buttonRow}>
        <Button title={form.id ? 'Save changes' : 'Save property'} loading={saving} disabled={saving} onPress={submit} style={styles.flexButton} />
        <Button title="Cancel" variant="secondary" disabled={saving} onPress={onCancel} style={styles.flexButton} />
      </View>
    </Card>
  );
}

export function PropertyProfilesSection() {
  const queryClient = useQueryClient();
  const [editor, setEditor] = useState<PropertyFormState | null>(null);
  const addressesQuery = useQuery({ queryKey: ['addresses'], queryFn: getAddresses });
  const properties = useMemo(() => addressesQuery.data ?? [], [addressesQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async (form: PropertyFormState) => form.id
      ? updateAddress(form.id, formToPayload(form))
      : createAddress(formToPayload(form)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setEditor(null);
    },
    onError: () => Alert.alert('Property not saved', 'We could not save this property right now.'),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteAddress,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setEditor(null);
    },
    onError: () => Alert.alert('Property not deleted', 'We could not delete this property right now.'),
  });

  if (addressesQuery.isLoading) {
    return <Card style={styles.loadingCard}><ActivityIndicator color={colors.forest700} /><Text style={styles.bodyText}>Loading your properties...</Text></Card>;
  }

  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.title}>My properties</Text>
        <Text style={styles.bodyText}>Save each home, office, or rental once so booking details, access notes, parking, pets, and checklist defaults are ready next time.</Text>
      </View>
      {properties.length ? properties.map((property) => (
        <Card key={property.id} style={styles.propertyCard}>
          <View style={styles.propertyHeader}>
            <Text style={styles.propertyTitle}>{property.label ?? property.street}</Text>
            {property.isDefault ? <View style={styles.badge}><Text style={styles.badgeText}>Default</Text></View> : null}
          </View>
          <Text style={styles.addressText}>{property.street}{property.unit ? `, ${property.unit}` : ''}, {property.city}, {property.state} {property.zip}</Text>
          <Text style={styles.metaText}>{[
            property.propertyType,
            property.bedrooms == null ? null : `${property.bedrooms} bedrooms`,
            property.bathrooms == null ? null : `${property.bathrooms} bathrooms`,
            property.squareFeet == null ? null : `${property.squareFeet} sq ft`,
          ].filter(Boolean).join(' · ')}</Text>
          {property.parkingInfo ? <Text style={styles.detailText}>Parking: {property.parkingInfo}</Text> : null}
          {property.petInfo?.pets.length ? <Text style={styles.petText}>Pets: {property.petInfo.pets.map((pet) => `${pet.count} ${pet.type}${pet.count === 1 ? '' : 's'}`).join(', ')}</Text> : null}
          <View style={styles.buttonRow}>
            <Button title="Edit" size="sm" variant="secondary" onPress={() => setEditor(addressToForm(property))} style={styles.flexButton} />
            <Button title="Delete" size="sm" variant="ghost" disabled={deleteMutation.isPending} onPress={() => Alert.alert('Delete property', 'Delete this reusable property profile?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(property.id) },
            ])} style={styles.flexButton} />
          </View>
        </Card>
      )) : <Card><Text style={styles.emptyTitle}>No properties saved yet</Text><Text style={styles.bodyText}>Add a property once and Sweep will prefill its important details when you book again.</Text></Card>}
      {editor ? (
        <PropertyEditor
          key={editor.id ?? 'new'}
          initialForm={editor}
          saving={saveMutation.isPending}
          onSave={(form) => saveMutation.mutate(form)}
          onCancel={() => setEditor(null)}
        />
      ) : <Button title="Add property" onPress={() => setEditor(createEmptyPropertyForm())} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  title: { color: colors.foreground, fontSize: 22, fontWeight: '700', marginBottom: 4 },
  bodyText: { color: colors.slate600, fontSize: 14, lineHeight: 20 },
  loadingCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  propertyCard: { gap: 9 },
  propertyHeader: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  propertyTitle: { color: colors.foreground, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  badge: { backgroundColor: colors.forest50, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  badgeText: { color: colors.forest700, fontSize: 12, fontWeight: '700' },
  addressText: { color: colors.slate600, fontSize: 14, lineHeight: 20 },
  metaText: { color: colors.slate500, fontSize: 12, lineHeight: 18, textTransform: 'capitalize' },
  detailText: { color: colors.slate600, fontSize: 13, lineHeight: 19 },
  petText: { color: colors.foreground, backgroundColor: '#FFFBEB', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6, fontSize: 13, overflow: 'hidden' },
  emptyTitle: { color: colors.foreground, fontSize: 16, fontWeight: '700', marginBottom: 5 },
  editorCard: { gap: 15 },
  editorTitle: { color: colors.foreground, fontSize: 20, fontWeight: '700' },
  field: { gap: 6 },
  fieldLabel: { color: colors.foreground, fontSize: 13, fontWeight: '600' },
  input: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 10, color: colors.foreground, fontSize: 15, paddingHorizontal: 12, paddingVertical: 10 },
  multilineInput: { minHeight: 84, textAlignVertical: 'top' },
  inlineFields: { flexDirection: 'row', gap: 10 },
  flexField: { flex: 1 },
  smallField: { width: 82 },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choice: { borderColor: colors.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: colors.white },
  choiceSelected: { borderColor: colors.forest700, backgroundColor: colors.forest50 },
  choiceText: { color: colors.slate600, fontSize: 12, fontWeight: '600' },
  choiceTextSelected: { color: colors.forest700 },
  panel: { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 12, gap: 12 },
  panelTitle: { color: colors.foreground, fontSize: 15, fontWeight: '700', flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  switchLabel: { color: colors.foreground, fontSize: 14, fontWeight: '600', flex: 1 },
  subsection: { gap: 12 },
  petCard: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 11, gap: 10 },
  checklistRow: { gap: 7, paddingTop: 5 },
  checklistLabel: { color: colors.foreground, fontSize: 14, fontWeight: '600' },
  errorText: { color: colors.error, backgroundColor: '#FEF2F2', borderRadius: 9, padding: 10, fontSize: 13, lineHeight: 18 },
  buttonRow: { flexDirection: 'row', gap: 10 },
  flexButton: { flex: 1 },
});
