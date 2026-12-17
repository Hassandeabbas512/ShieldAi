/**
 * ShieldAI App Shell
 *
 * Navigation chrome that wraps the existing tab navigator. It only pushes
 * to routes that already exist, so routes, params and handlers are unchanged.
 *
 * - Phones (width < 768): floating white bottom bar with a black centre
 *   "Scan" button (Home · History · Scan · Learn · Analytics).
 *   Settings stays reachable from the Home header.
 * - Wide screens / web (width >= 768): light left sidebar that collapses
 *   to an icon strip via the toggle button.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../theme/colors';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const NAV_ITEMS: {
  key: 'home' | 'analyze' | 'history' | 'analytics' | 'learn' | 'settings';
  icon: IconName;
  iconActive: IconName;
  label: string;
  href: string;
}[] = [
  { key: 'home', icon: 'home-outline', iconActive: 'home', label: 'Home', href: '/(tabs)' },
  { key: 'analyze', icon: 'scan-outline', iconActive: 'scan', label: 'Scanner', href: '/(tabs)/analyze' },
  { key: 'history', icon: 'time-outline', iconActive: 'time', label: 'History', href: '/(tabs)/history' },
  { key: 'analytics', icon: 'stats-chart-outline', iconActive: 'stats-chart', label: 'Analytics', href: '/(tabs)/analytics' },
  { key: 'learn', icon: 'school-outline', iconActive: 'school', label: 'Learn', href: '/(tabs)/learn' },
  { key: 'settings', icon: 'settings-outline', iconActive: 'settings', label: 'Settings', href: '/settings' },
];

type NavKey = (typeof NAV_ITEMS)[number]['key'];

/** Order of the phone bottom bar; 'analyze' is drawn as the centre button. */
const BOTTOM_ORDER: NavKey[] = ['home', 'history', 'analyze', 'learn', 'analytics'];

function useActiveNav(): NavKey {
  const pathname = usePathname() ?? '';
  if (pathname.includes('analyze')) return 'analyze';
  if (pathname.includes('history')) return 'history';
  if (pathname.includes('analytics')) return 'analytics';
  if (pathname.includes('learn')) return 'learn';
  if (pathname.includes('settings')) return 'settings';
  return 'home';
}

function SideNavButton({
  item,
  active,
  collapsed,
  onPress,
}: {
  item: (typeof NAV_ITEMS)[number];
  active: boolean;
  collapsed: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.navItem, active && styles.navItemActive, collapsed && styles.navItemCollapsed]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={item.label}
    >
      <Ionicons
        name={active ? item.iconActive : item.icon}
        size={19}
        color={active ? Colors.text.inverse : Colors.text.secondary}
      />
      {!collapsed && (
        <Text style={[styles.navLabel, active && styles.navLabelActive]} numberOfLines={1}>
          {item.label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const active = useActiveNav();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [collapsed, setCollapsed] = useState(false);

  const go = useCallback(
    (href: string) => {
      router.push(href as never);
    },
    [router],
  );

  // --- Phones: content + floating bottom bar ------------------------------
  if (!isDesktop) {
    return (
      <View style={[styles.shell, { paddingTop: insets.top }]}>
        <View style={styles.content}>{children}</View>

        <View style={[styles.bottomWrap, { paddingBottom: Math.max(insets.bottom, Spacing.sm) + 4 }]}>
          <View style={styles.bottomBar}>
            {BOTTOM_ORDER.map((key) => {
              const item = NAV_ITEMS.find((n) => n.key === key)!;
              const isActive = active === key;

              if (key === 'analyze') {
                return (
                  <TouchableOpacity
                    key={key}
                    style={[styles.centerBtn, isActive && styles.centerBtnActive]}
                    onPress={() => go(item.href)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                  >
                    <Ionicons name="scan" size={22} color={Colors.text.inverse} />
                  </TouchableOpacity>
                );
              }

              return (
                <TouchableOpacity
                  key={key}
                  style={styles.bottomItem}
                  onPress={() => go(item.href)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                >
                  <View style={[styles.bottomIconWrap, isActive && styles.bottomIconWrapActive]}>
                    <Ionicons
                      name={isActive ? item.iconActive : item.icon}
                      size={21}
                      color={isActive ? Colors.text.inverse : Colors.text.secondary}
                    />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    );
  }

  // --- Wide screens: persistent collapsible sidebar -----------------------
  return (
    <View style={styles.shellRow}>
      <View style={[styles.rail, collapsed && styles.railCollapsed]}>
        <ScrollView contentContainerStyle={styles.railContent} showsVerticalScrollIndicator={false}>
          <View style={[styles.brandRow, collapsed && styles.brandRowCollapsed]}>
            <View style={styles.brandIcon}>
              <Ionicons name="shield-checkmark" size={18} color={Colors.text.inverse} />
            </View>
            {!collapsed && (
              <View>
                <Text style={styles.brandName}>ShieldAI</Text>
                <Text style={styles.brandSub}>Scam Defense</Text>
              </View>
            )}
          </View>

          <View style={styles.navList}>
            {NAV_ITEMS.map((item) => (
              <SideNavButton
                key={item.key}
                item={item}
                active={active === item.key}
                collapsed={collapsed}
                onPress={() => go(item.href)}
              />
            ))}
          </View>

          <TouchableOpacity
            style={styles.collapseBtn}
            onPress={() => setCollapsed((c) => !c)}
            activeOpacity={0.7}
            accessibilityLabel="Toggle sidebar"
          >
            <Ionicons
              name={collapsed ? 'chevron-forward' : 'chevron-back'}
              size={16}
              color={Colors.text.muted}
            />
          </TouchableOpacity>
        </ScrollView>
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: Colors.bg.primary },
  shellRow: { flex: 1, flexDirection: 'row', backgroundColor: Colors.bg.primary },
  content: { flex: 1, backgroundColor: Colors.bg.primary },

  // Phone bottom bar
  bottomWrap: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    backgroundColor: Colors.bg.primary,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.sm,
    ...Shadow.card,
    elevation: 6,
    shadowOpacity: 0.1,
  },
  bottomItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomIconWrap: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomIconWrapActive: {
    backgroundColor: Colors.accent.primary,
  },
  centerBtn: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.xs,
  },
  centerBtnActive: {
    backgroundColor: Colors.accent.secondary,
  },

  // Sidebar
  rail: {
    width: 216,
    backgroundColor: Colors.bg.card,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  railCollapsed: { width: 72 },
  railContent: { padding: Spacing.md - 4, paddingBottom: Spacing.xl },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  brandRowCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.text.primary },
  brandSub: { fontSize: FontSize.xs, color: Colors.text.muted, marginTop: 1 },
  navList: { gap: 4 },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    paddingVertical: Spacing.sm + 3,
    paddingHorizontal: Spacing.md - 2,
    borderRadius: BorderRadius.full,
  },
  navItemActive: {
    backgroundColor: Colors.accent.primary,
  },
  navItemCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  navLabel: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text.secondary },
  navLabelActive: { color: Colors.text.inverse },
  collapseBtn: {
    marginTop: Spacing.md,
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.elevated,
  },
});
