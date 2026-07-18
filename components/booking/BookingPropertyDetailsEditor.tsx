import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  CLEANING_ROOM_OPTIONS,
  PROPERTY_PET_STAY_OPTIONS,
  PROPERTY_PET_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  type CleaningPriority,
  type PropertyFormState,
  type PropertyPetType,
  type PropertyType,
} from '@/lib/booking/property';
import { colors } from '@/lib/constants/colors';
import { Button } from '@/components/ui';

const PRIORITIES: Array<{ value: CleaningPriority; label: string }> = [
  { value: 'skip', label: 'Skip' },
  { value: 'standard', label: 'Standard' },
  { value: 'priority', label: 'Priority' },
];

function Field({ label, value, onChangeText, placeholder, multiline = false, numeric = false }: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numeric?: boolean;
}) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} multiline={multiline} keyboardType={numeric ? 'number-pad' : 'default'} style={[styles.input, multiline && styles.multiline]} /></View>;
}

function Choices<T extends string>({ options, value, onChange }: {
  options: Array<{ value: T; label: string }>;
  value: T | '';
  onChange: (value: T) => void;
}) {
  return <View style={styles.choices}>{options.map((option) => { const selected = option.value === value; return <Pressable key={option.value} onPress={() => onChange(option.value)} style={[styles.choice, selected && styles.choiceSelected]}><Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{option.label}</Text></Pressable>; })}</View>;
}

export function BookingPropertyDetailsEditor({ value, onChange, bringSupplies, onBringSuppliesChange }: {
  value: PropertyFormState;
  onChange: (value: PropertyFormState) => void;
  bringSupplies: boolean;
  onBringSuppliesChange: (value: boolean) => void;
}) {
  const setValue = <K extends keyof PropertyFormState>(key: K, next: PropertyFormState[K]) => onChange({ ...value, [key]: next });

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Property and cleaning details</Text>
      <Text style={styles.body}>These details set the correct price and travel with the booking so your cleaner can prepare.</Text>
      <Field label="Property nickname" value={value.label} onChangeText={(next) => setValue('label', next)} placeholder="My apartment" />
      <View style={styles.field}><Text style={styles.label}>Property type</Text><Choices<PropertyType> options={PROPERTY_TYPE_OPTIONS} value={value.propertyType} onChange={(next) => setValue('propertyType', next)} /></View>
      <View style={styles.inline}>
        <View style={styles.flex}><Field label="Bedrooms" value={value.bedrooms} onChangeText={(next) => setValue('bedrooms', next)} numeric /></View>
        <View style={styles.flex}><Field label="Bathrooms" value={value.bathrooms} onChangeText={(next) => setValue('bathrooms', next)} numeric /></View>
      </View>
      <Field label="Approx. square feet" value={value.squareFeet} onChangeText={(next) => setValue('squareFeet', next)} numeric placeholder="1500" />
      <View style={styles.switchRow}><View style={styles.switchCopy}><Text style={styles.label}>Cleaner brings supplies</Text><Text style={styles.hint}>Adds the cleaner's configured supply surcharge.</Text></View><Switch value={bringSupplies} onValueChange={onBringSuppliesChange} trackColor={{ false: colors.slate300, true: colors.forest200 }} thumbColor={bringSupplies ? colors.forest700 : colors.white} /></View>
      <Field label="Access instructions" value={value.accessInstructions} onChangeText={(next) => setValue('accessInstructions', next)} multiline placeholder="Gate code, lockbox, callbox, or arrival notes" />
      <Field label="Parking info" value={value.parkingInfo} onChangeText={(next) => setValue('parkingInfo', next)} multiline placeholder="Driveway, guest parking, garage, or street restrictions" />
      <Field label="Property photo URLs" value={value.photoUrlsText} onChangeText={(next) => setValue('photoUrlsText', next)} multiline placeholder="Up to 6 photo URLs, one per line" />

      <View style={styles.panel}>
        <View style={styles.switchRow}><Text style={styles.panelTitle}>This property has pets</Text><Switch value={value.hasPets} onValueChange={(next) => setValue('hasPets', next)} trackColor={{ false: colors.slate300, true: colors.forest200 }} thumbColor={value.hasPets ? colors.forest700 : colors.white} /></View>
        {value.hasPets ? <View style={styles.group}>
          {value.pets.map((pet, index) => <View key={`${pet.type}:${index}`} style={styles.petCard}>
            <Text style={styles.label}>Pet type</Text>
            <Choices<PropertyPetType> options={PROPERTY_PET_TYPE_OPTIONS} value={pet.type} onChange={(type) => setValue('pets', value.pets.map((entry, petIndex) => petIndex === index ? { ...entry, type } : entry))} />
            <View style={styles.inline}><View style={styles.flex}><Field label="Count" value={pet.count} onChangeText={(count) => setValue('pets', value.pets.map((entry, petIndex) => petIndex === index ? { ...entry, count } : entry))} numeric /></View><View style={styles.flex}><Field label="Names" value={pet.names} onChangeText={(names) => setValue('pets', value.pets.map((entry, petIndex) => petIndex === index ? { ...entry, names } : entry))} placeholder="Milo, Luna" /></View></View>
            {value.pets.length > 1 ? <Button title="Remove pet type" size="sm" variant="ghost" onPress={() => setValue('pets', value.pets.filter((_, petIndex) => petIndex !== index))} /> : null}
          </View>)}
          {value.pets.length < 4 ? <Button title="Add another pet type" size="sm" variant="secondary" onPress={() => setValue('pets', [...value.pets, { type: 'cat', count: '1', names: '' }])} /> : null}
          <Field label="Behavior notes" value={value.behaviorNotes} onChangeText={(next) => setValue('behaviorNotes', next)} multiline placeholder="Friendly, shy, may bark, or should stay crated" />
          <View style={styles.field}><Text style={styles.label}>Where pets stay</Text><Choices options={PROPERTY_PET_STAY_OPTIONS} value={value.stayLocation} onChange={(next) => setValue('stayLocation', next)} /></View>
          <Field label="Allergy or product notes" value={value.allergyNotes} onChangeText={(next) => setValue('allergyNotes', next)} multiline />
        </View> : null}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Cleaning checklist</Text>
        <Text style={styles.hint}>Mark rooms to skip or prioritize.</Text>
        {CLEANING_ROOM_OPTIONS.map((room) => {
          const priority = value.cleaningChecklist.rooms.find((entry) => entry.roomKey === room.value)?.priority ?? 'standard';
          return <View key={room.value} style={styles.roomRow}><Text style={styles.label}>{room.label}</Text><Choices options={PRIORITIES} value={priority} onChange={(next) => setValue('cleaningChecklist', { version: 1, rooms: value.cleaningChecklist.rooms.map((entry) => entry.roomKey === room.value ? { ...entry, priority: next } : entry) })} /></View>;
        })}
        <Field label="Special cleaning instructions" value={value.specialInstructions} onChangeText={(next) => setValue('specialInstructions', next)} multiline placeholder="Surfaces, supplies, or rooms needing extra care" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 13, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 15 },
  heading: { color: colors.foreground, fontSize: 16, fontWeight: '700' },
  body: { color: colors.slate600, fontSize: 13, lineHeight: 19 },
  field: { gap: 6 },
  label: { color: colors.foreground, fontSize: 13, fontWeight: '600' },
  hint: { color: colors.slate600, fontSize: 12, lineHeight: 18 },
  input: { borderColor: colors.border, borderWidth: 1, borderRadius: 10, backgroundColor: colors.white, color: colors.foreground, fontSize: 14, paddingHorizontal: 11, paddingVertical: 10 },
  multiline: { minHeight: 76, textAlignVertical: 'top' },
  inline: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choice: { borderColor: colors.border, borderWidth: 1, borderRadius: 999, backgroundColor: colors.white, paddingHorizontal: 9, paddingVertical: 7 },
  choiceSelected: { borderColor: colors.forest700, backgroundColor: colors.forest50 },
  choiceText: { color: colors.slate600, fontSize: 11, fontWeight: '600' },
  choiceTextSelected: { color: colors.forest700 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  switchCopy: { flex: 1, gap: 3 },
  panel: { borderColor: colors.border, borderWidth: 1, borderRadius: 13, backgroundColor: colors.background, padding: 11, gap: 11 },
  panelTitle: { color: colors.foreground, fontSize: 14, fontWeight: '700', flex: 1 },
  group: { gap: 11 },
  petCard: { borderColor: colors.border, borderWidth: 1, borderRadius: 11, backgroundColor: colors.white, padding: 10, gap: 9 },
  roomRow: { gap: 6, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 8 },
});
