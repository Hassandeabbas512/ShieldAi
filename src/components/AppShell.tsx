/**
 * ShieldAI App Shell
 *
 * A collapsible left sidebar navigation chrome that wraps the existing
 * tab navigator. It only navigates to routes that already exist, so
 * routes, params, and handlers are unchanged.
 *
 * - Desktop / web (width >= 768): persistent left rail that collapses
 *   to an icon strip via the toggle button.
 * - Small screens: slim top header with a hamburger that opens an
 *   overlay drawer.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
  Pressable,
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '../theme/colors';

const NAV_ITEMS = [
  { key: 'home', icon: '🛡️', label: 'Dashboard', href: '/(tabs)' },
  { key: 'analyze', icon: '🔍', label: 'Scanner', href: '/(tabs)/analyze' },
  { key: 'history', icon: '📋', label: 'History', href: '/(tabs)/history' },
  { key: 'analytics', icon: '📊', label: 'Analytics', href: '/(tabs)/analytics' },
  { key: 'learn', icon: '📚', label: 'Learn', href: '/(tabs)/learn' },
  { key: 'settings', icon: '⚙️', label: 'Settings', href: '/settings' },
] as const;

type NavKey = (typeof NAV_ITEMS)[number]['key'];

function useActiveNav(): NavKey {
  const pathname = usePathname() ?? '';
  if (pathname.includes('analyze')) return 'analyze';
  if (pathname.includes('history')) return 'history';
  if (pathname.includes('analytics')) return 'analytics';
  if (pathname.includes('learn')) return 'learn';
  if (pathname.includes('settings')) return 'settings';
  return 'home';
}

function NavButton({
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
      <Text style={[styles.navIcon, active && styles.navIconActive]}>{item.icon}</Text>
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
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const go = useCallback(
    (href: string) => {
      setDrawerOpen(false);
      router.push(href as never);
    },
    [router],
  );

  const navList = (isCollapsed: boolean) => (
    <>
      <View style={[styles.brandRow, isCollapsed && styles.brandRowCollapsed]}>
        <Text style={styles.brandIcon}>🛡️</Text>
        {!isCollapsed && (
          <View>
            <Text style={styles.brandName}>ShieldAI</Text>
            <Text style={styles.brandSub}>Scam Defense</Text>
          </View>
        )}
      </View>

      <View style={styles.navList}>
        {NAV_ITEMS.map((item) => (
          <NavButton
            key={item.key}
            item={item}
            active={active === item.key}
            collapsed={isCollapsed}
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
        <Text style={styles.collapseIcon}>{collapsed ? '»' : '«'}</Text>
      </TouchableOpacity>
    </>
  );

  // --- Small screens: top bar + overlay drawer -----------------------------
  if (!isDesktop) {
    return (
      <View style={styles.shell}>
        <View style={styles.mobileHeader}>
          <TouchableOpacity
            style={styles.hamburger}
            onPress={() => setDrawerOpen(true)}
            activeOpacity={0.7}
            accessibilityLabel="Open navigation"
          >
            <Text style={styles.hamburgerIcon}>☰</Text>
          </TouchableOpacity>
          <Text style={styles.mobileTitle}>🛡️ ShieldAI</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.content}>{children}</View>

        {drawerOpen && (
          <View style={styles.drawerOverlay}>
            <Pressable style={styles.drawerBackdrop} onPress={() => setDrawerOpen(false)} />
            <View style={styles.drawer}>
              <ScrollView contentContainerStyle={styles.drawerContent} showsVerticalScrollIndicator={false}>
                {navList(false)}
              </ScrollView>
            </View>
          </View>
        )}
      </View>
    );
  }

  // --- Desktop: persistent collapsible rail -------------------------------
  return (
    <View style={styles.shellRow}>
      <View style={[styles.rail, collapsed && styles.railCollapsed]}>
        <ScrollView contentContainerStyle={styles.railContent} showsVerticalScrollIndicator={false}>
          {navList(collapsed)}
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
  // Rail / drawer shared chrome
  rail: {
    width: 208,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    backgroundColor: Colors.bg.card,
  },
  railCollapsed: { width: 68 },
  railContent: { padding: Spacing.sm + 2, paddingBottom: Spacing.xl },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    padding: Spacing.sm + 2,
    marginBottom: Spacing.md,
  },
  brandRowCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  brandIcon: { fontSize: 26 },
  brandName: { fontSize: FontSize.lg, fontWeight: '800', color: Colors.text.primary, letterSpacing: 0.3 },
  brandSub: { fontSize: FontSize.xs, color: Colors.text.muted, marginTop: 1 },
  navList: { gap: 4 },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.sm + 4,
    borderRadius: BorderRadius.md,
  },
  navItemActive: {
    backgroundColor: Colors.accent.primaryMuted,
    borderWidth: 1,
    borderColor: Colors.accent.primary,
  },
  navItemCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  navIcon: { fontSize: 18, opacity: 0.65 },
  navIconActive: { opacity: 1 },
  navLabel: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text.secondary },
  navLabelActive: { color: Colors.accent.primary },
  collapseBtn: {
    marginTop: Spacing.md,
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  collapseIcon: { fontSize: 14, color: Colors.text.muted, fontWeight: '700' },
  // Mobile chrome
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.bg.card,
  },
  hamburger: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hamburgerIcon: { fontSize: 18, color: Colors.text.primary },
  mobileTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.text.primary },
  drawerOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100 },
  drawerBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(2, 6, 23, 0.6)' },
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 232,
    backgroundColor: Colors.bg.card,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  drawerContent: { padding: Spacing.sm + 2, paddingBottom: Spacing.xl },
});