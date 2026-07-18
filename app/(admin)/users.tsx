import { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { colors } from '@/lib/constants/colors';
import {
  getAdminUsers,
  suspendUser,
  updateCleanerBackgroundCheckStatus,
  updateCleanerInsuranceStatus,
  type AdminUser,
} from '@/lib/api/admin';
import {
  Avatar,
  StatusBadge,
  SegmentedControl,
  LoadingScreen,
  EmptyState,
} from '@/components/ui';

const ROLE_SEGMENTS = [
  { label: 'All', value: 'all' },
  { label: 'Customers', value: 'customer' },
  { label: 'Cleaners', value: 'cleaner' },
  { label: 'Admins', value: 'admin' },
];

const ROLE_BADGE_MAP: Record<string, string> = {
  customer: 'active',
  cleaner: 'confirmed',
  admin: 'investigating',
};

function formatJoinDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function UserCard({
  user,
  onManage,
}: {
  user: AdminUser;
  onManage: (user: AdminUser) => void;
}) {
  return (
    <TouchableOpacity
      style={styles.userCard}
      activeOpacity={0.7}
      onPress={() => onManage(user)}
    >
      <Avatar name={user.name} size={44} />
      <View style={styles.userInfo}>
        <View style={styles.userTop}>
          <Text style={styles.userName} numberOfLines={1}>
            {user.name}
          </Text>
          <StatusBadge
            status={ROLE_BADGE_MAP[user.role] ?? 'pending'}
            label={user.role.charAt(0).toUpperCase() + user.role.slice(1)}
          />
        </View>
        <Text style={styles.userEmail} numberOfLines={1}>
          {user.email}
        </Text>
        <View style={styles.userMeta}>
          <Text style={styles.userMetaText}>
            Joined {formatJoinDate(user.joinedAt)}
          </Text>
          <Text style={styles.userMetaDot}> · </Text>
          <Text style={styles.userMetaText}>
            {user.bookings} booking{user.bookings !== 1 ? 's' : ''}
          </Text>
          {user.status !== 'active' && (
            <>
              <Text style={styles.userMetaDot}> · </Text>
              <StatusBadge status={user.status} />
            </>
          )}
          {user.role === 'cleaner' ? (
            <Text style={styles.userMetaText}>
              {' · '}Background: {user.backgroundCheckStatus ?? 'not started'}
              {' · '}Insurance: {user.hasOwnInsurance ? user.insuranceStatus ?? 'not started' : 'Sweep coverage'}
            </Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function AdminUsersScreen() {
  const queryClient = useQueryClient();
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchText]);

  const queryParams = {
    role: roleFilter !== 'all' ? roleFilter : undefined,
    search: debouncedSearch || undefined,
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'users', queryParams],
    queryFn: () => getAdminUsers(queryParams),
  });

  const suspendMutation = useMutation({
    mutationFn: (userId: string) => suspendUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: () => {
      Alert.alert('Error', 'Failed to suspend user. Please try again.');
    },
  });

  const verificationMutation = useMutation({
    mutationFn: (params: { userId: string; type: 'background' | 'insurance'; status: 'approved' | 'action_required' }) =>
      params.type === 'background'
        ? updateCleanerBackgroundCheckStatus(params.userId, params.status)
        : updateCleanerInsuranceStatus(params.userId, params.status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
    onError: () => Alert.alert('Error', 'Could not update verification status.'),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleManage = useCallback(
    (user: AdminUser) => {
      if (user.role === 'cleaner') {
        const buttons: Array<{ text: string; style?: 'cancel' | 'destructive'; onPress?: () => void }> = [];
        if (user.backgroundCheckStatus === 'pending') {
          buttons.push(
            { text: 'Approve background', onPress: () => verificationMutation.mutate({ userId: user.id, type: 'background', status: 'approved' }) },
            { text: 'Background needs action', onPress: () => verificationMutation.mutate({ userId: user.id, type: 'background', status: 'action_required' }) },
          );
        }
        if (user.hasOwnInsurance && user.insuranceStatus === 'pending') {
          buttons.push(
            { text: 'Approve insurance', onPress: () => verificationMutation.mutate({ userId: user.id, type: 'insurance', status: 'approved' }) },
            { text: 'Insurance needs action', onPress: () => verificationMutation.mutate({ userId: user.id, type: 'insurance', status: 'action_required' }) },
          );
        }
        if (user.status === 'active') {
          buttons.push({ text: 'Suspend user', style: 'destructive', onPress: () => suspendMutation.mutate(user.id) });
        }
        buttons.push({ text: 'Cancel', style: 'cancel' });
        Alert.alert('Manage cleaner', `${user.name}\nBackground: ${user.backgroundCheckStatus ?? 'not started'}\nInsurance: ${user.hasOwnInsurance ? user.insuranceStatus ?? 'not started' : 'Sweep coverage'}`, buttons);
        return;
      }

      if (user.role === 'admin' || user.status !== 'active') return;
      Alert.alert(
        'Suspend User?',
        `Are you sure you want to suspend ${user.name}? They will lose access to the platform.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Suspend',
            style: 'destructive',
            onPress: () => suspendMutation.mutate(user.id),
          },
        ],
      );
    },
    [suspendMutation, verificationMutation],
  );

  const users = data ?? [];

  const header = (
    <View style={styles.headerSection}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search by name or email..."
        placeholderTextColor={colors.muted}
        value={searchText}
        onChangeText={setSearchText}
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
      />
      <SegmentedControl
        segments={ROLE_SEGMENTS}
        selected={roleFilter}
        onSelect={setRoleFilter}
      />
    </View>
  );

  if (isLoading && !refreshing) {
    return (
      <View style={styles.container}>
        {header}
        <LoadingScreen />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.container}>
        {header}
        <View style={styles.errorContainer}>
          <EmptyState
            title="Unable to load users"
            subtitle="Pull down to retry"
          />
        </View>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={users}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <UserCard user={item} onManage={handleManage} />
      )}
      ListEmptyComponent={
        <EmptyState
          title="No users found"
          subtitle={
            debouncedSearch
              ? `No results for "${debouncedSearch}"`
              : 'No users match the current filter'
          }
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.forest700}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: 32,
  },
  headerSection: {
    padding: 16,
    gap: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
  },

  // Search
  searchInput: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.foreground,
  },

  // User card
  userCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
    alignItems: 'flex-start',
  },
  userInfo: {
    flex: 1,
  },
  userTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.foreground,
    flex: 1,
    marginRight: 8,
  },
  userEmail: {
    fontSize: 13,
    color: colors.muted,
    marginBottom: 6,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  userMetaText: {
    fontSize: 12,
    color: colors.slate500,
  },
  userMetaDot: {
    fontSize: 12,
    color: colors.slate300,
  },
});
