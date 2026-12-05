import {
  brand,
  elevation,
  fontFamily,
  neutral,
  radii,
  semantic,
  spacing,
  status,
} from '@medmate/theme';
import { StyleSheet } from 'react-native';

/** Home header frame. These sizes are not on the spacing scale. */
export const headerContentInset = 10;
const headerGap = 18;
const clusterGap = 10;
const controlSize = 44;
const controlRadius = 22;
const panelPad = 14;
const pulse = 12;
const pulseHalo = 19;
const dutyOnlineHeight = 48;
const dutyOfflineHeight = 60;
const glassFill = 'rgba(255, 255, 255, 0.14)';
const ghostBorder = 'rgba(255, 255, 255, 0.32)';
const ghostFill = 'rgba(255, 255, 255, 0.1)';
const goldDutyShadow = {
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.14,
  shadowRadius: 0,
  elevation: 2,
};

export const homeStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: semantic.page },
  statusFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    backgroundColor: brand.forest,
  },
  scroll: { flex: 1 },
  content: { flexGrow: 1 },
  header: {
    gap: headerGap,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: spacing.xxxl,
    borderBottomRightRadius: spacing.xxxl,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: clusterGap,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: clusterGap,
    flexShrink: 0,
  },
  avatar: {
    width: controlSize,
    height: controlSize,
    borderRadius: radii.card,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.gold,
    flexShrink: 0,
  },
  initials: {
    fontFamily: fontFamily['700'],
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  identityCopy: { flex: 1, minWidth: 0 },
  greeting: {
    fontFamily: fontFamily['700'],
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  zone: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  zoneLabel: {
    flex: 1,
    fontFamily: fontFamily['500'],
    fontSize: 13,
    lineHeight: 18,
  },
  bell: {
    width: controlSize,
    height: controlSize,
    borderRadius: controlRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: glassFill,
    flexShrink: 0,
  },
  sos: {
    height: controlSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: controlRadius,
    backgroundColor: status.red,
    flexShrink: 0,
  },
  sosLabel: {
    fontFamily: fontFamily['700'],
    fontSize: 14,
    lineHeight: 18,
  },
  duty: {
    gap: spacing.md,
    padding: panelPad,
    borderRadius: radii.xxxl,
    backgroundColor: ghostFill,
  },
  dutyStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: clusterGap,
    minHeight: 44,
  },
  dutyCopy: { flex: 1, minWidth: 0 },
  statusCopy: {
    fontFamily: fontFamily['700'],
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  statusMeta: {
    fontFamily: fontFamily['500'],
    fontSize: 13,
    lineHeight: 18,
  },
  mark: {
    width: pulse,
    height: pulse,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: pulseHalo,
    height: pulseHalo,
    borderRadius: radii.circle,
    backgroundColor: brand.mint,
    opacity: 0.28,
  },
  core: {
    width: pulse,
    height: pulse,
    borderRadius: radii.circle,
    backgroundColor: brand.mint,
  },
  dotOffline: {
    width: pulse,
    height: pulse,
    borderRadius: radii.xs,
    backgroundColor: neutral.faint,
  },
  dutySlot: { alignSelf: 'stretch', width: '100%' },
  dutyButtonLabel: {
    fontFamily: fontFamily['700'],
    fontSize: 14,
    lineHeight: 18,
  },
  dutyButtonLabelGold: {
    fontFamily: fontFamily['700'],
    fontSize: 18,
    lineHeight: 20,
  },
  offlineButton: {
    alignSelf: 'stretch',
    width: '100%',
    height: dutyOfflineHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.card,
    paddingHorizontal: 22,
    backgroundColor: brand.gold,
    ...goldDutyShadow,
  },
  onlineButton: {
    alignSelf: 'stretch',
    width: '100%',
    height: dutyOnlineHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.card,
    paddingHorizontal: spacing.lg,
    borderWidth: 1.5,
    borderColor: ghostBorder,
    backgroundColor: ghostFill,
  },
  body: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  card: {
    ...elevation.medium,
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: semantic.surface,
    overflow: 'hidden',
  },
  searchTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  searchTitleCopy: {
    flex: 1,
    fontFamily: fontFamily['700'],
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  searchDot: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radii.circle,
    backgroundColor: brand.green,
  },
  map: {
    height: spacing.huge * 5,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: semantic.surfaceMuted,
  },
  mapFill: { flex: 1 },
  marker: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    width: spacing.xxgiant,
    height: spacing.xxgiant,
    borderRadius: radii.circle,
    backgroundColor: brand.mint,
  },
  riderBadge: {
    width: spacing.xxgiant,
    height: spacing.xxgiant,
    borderRadius: radii.circle,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.gold,
  },
});
