import { useCallback, useId, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Button, Dialog, Icon, Text, useTheme } from '@medmate/base-components';
import { brand, gold, mint, spacing } from '@medmate/theme';

import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { completeMedicine, loadDosage, markDose, type CareStatus } from '../../store/care.slice';
import type {
  DosageBoard,
  Dose,
  DoseAction,
  DoseGroup,
  LowStock,
  MedicineLine,
  WeekDay,
} from '../../types/care';
import {
  chipInitial,
  dayHeading,
  dayStatus,
  groupTaken,
  nextDose,
  progressSentence,
  slotIcon,
  slotTitle,
  weekCount,
} from '../../utils/care';
import {
  addMedicine,
  addPerson,
  allMedicines,
  careFailed,
  careLoading,
  completeCourseConfirm,
  completeCourseMessage,
  completeCourseTitle,
  dosageDisclaimer,
  dosageNote,
  dosageScreenTitle,
  dueNow,
  everyoneLabel,
  familyTitle,
  keepMedicineLabel,
  markCompleteLabel,
  markCompleteName,
  refillLabel,
  skipLabel,
  skipName,
  takeLabel,
  thisWeek,
  todayWord,
  tryAgain,
  undoLabel,
  undoName,
  weekHint,
} from '../../utils/copy';
import { CareHeader, CareScreen } from '../../components/CareHeader';
import { useDosageStyles } from './DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function leaveCare(navigation: { canGoBack: () => boolean; goBack: () => void }): void {
  if (navigation.canGoBack()) navigation.goBack();
}

export function dosagePhase(
  status: CareStatus,
  board: DosageBoard | null,
): 'loading' | 'failed' | 'ready' {
  if (status === 'failed') return 'failed';
  if (board !== null) return 'ready';
  return 'loading';
}

export function refillQuery(stock: LowStock, medicines: MedicineLine[]): string {
  const named = medicines.find((medicine) => medicine.id === stock.medicineId);
  if (named !== undefined) return named.name;
  const head = stock.title.split('·')[0].trim();
  if (head.length === 0) return stock.title;
  return head;
}

export function dayMark(
  day: WeekDay,
  today: string,
): 'done' | 'today' | 'missed' | 'partial' | 'open' {
  if (day.complete) return 'done';
  if (day.today) return 'today';
  if (day.total === 0) return 'open';
  if (day.date < today && day.percent === 0) return 'missed';
  if (day.date < today) return 'partial';
  return 'open';
}

export function DosageScreen() {
  const styles = useDosageStyles();
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<DashboardStackParamList, 'Dosage'>>();
  const dispatch = useAppDispatch();
  const board = useAppSelector((state) => state.care.board);
  const status = useAppSelector((state) => state.care.boardStatus);
  const phase = dosagePhase(status, board);
  const paramsMember = route.params?.memberId ?? null;
  const paramsDate = route.params?.date ?? null;
  const selection = useRef({
    memberId: paramsMember,
    date: paramsDate,
    paramsMember,
    paramsDate,
  });
  const memberId = selection.current.memberId;
  const date = selection.current.date;

  const reload = useCallback(
    (nextMember: string | null, nextDate: string | null) => {
      selection.current = { ...selection.current, memberId: nextMember, date: nextDate };
      void dispatch(loadDosage({ memberId: nextMember, date: nextDate }));
    },
    [dispatch],
  );

  useFocusEffect(
    useCallback(() => {
      if (
        selection.current.paramsMember !== paramsMember ||
        selection.current.paramsDate !== paramsDate
      ) {
        selection.current = { memberId: paramsMember, date: paramsDate, paramsMember, paramsDate };
      }
      reload(selection.current.memberId, selection.current.date);
    }, [paramsDate, paramsMember, reload]),
  );

  const ready = phase === 'ready' ? board : null;
  const [completing, setCompleting] = useState<MedicineLine | null>(null);

  return (
    <CareScreen>
      <ScrollView
        contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + spacing.giant }]}
      >
        <CareHeader
          title={dosageScreenTitle}
          tall
          actionLabel={familyTitle}
          onAction={() => navigation.navigate('Family')}
          onBack={() => leaveCare(navigation)}
        >
          {ready ? (
            <ZoneBody
              board={ready}
              onPerson={(id) => reload(id, ready.today)}
              onAddPerson={() => navigation.navigate('FamilyMember')}
            />
          ) : null}
        </CareHeader>
        {phase === 'failed' ? (
          <View style={styles.statusBlock}>
            <Text variant="body">{careFailed}</Text>
            <Button label={tryAgain} tone="outline" onPress={() => reload(memberId, date)} />
          </View>
        ) : null}
        {ready ? (
          <DosageBody
            board={ready}
            onDay={(day) => reload(ready.memberId, day)}
            onDose={(dose, action) => {
              void dispatch(
                markDose({ id: dose.id, action, memberId: ready.memberId, date: ready.date }),
              );
            }}
            onRefill={(name) => navigation.navigate('Search', { query: name })}
            onMedicine={(id) =>
              navigation.navigate('AddMedicine', {
                scheduleId: id,
                memberId: ready.memberId ?? undefined,
              })
            }
            onComplete={(medicine) => setCompleting(medicine)}
            onAddMedicine={() =>
              navigation.navigate('AddMedicine', { memberId: ready.memberId ?? undefined })
            }
          />
        ) : null}
        {phase === 'loading' ? (
          <Text variant="body" style={styles.status}>
            {careLoading}
          </Text>
        ) : null}
      </ScrollView>
      <Dialog
        visible={completing !== null}
        icon="badge-check"
        title={completeCourseTitle}
        message={completing ? completeCourseMessage(completing.name) : ''}
        confirmLabel={completeCourseConfirm}
        cancelLabel={keepMedicineLabel}
        onCancel={() => setCompleting(null)}
        onConfirm={() => {
          const medicineId = completing!.id;
          const memberId = ready!.memberId;
          const date = ready!.date;
          setCompleting(null);
          void dispatch(completeMedicine({ id: medicineId, memberId, date }));
        }}
      />
    </CareScreen>
  );
}

function ZoneBody({
  board,
  onPerson,
  onAddPerson,
}: {
  board: DosageBoard;
  onPerson: (id: string | null) => void;
  onAddPerson: () => void;
}) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const upcoming = nextDose(board.progress.next);
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.people}
      >
        <PersonChip
          label={everyoneLabel}
          initial="E"
          selected={board.memberId === null}
          onPress={() => onPerson(null)}
        />
        {board.people.map((person) => (
          <PersonChip
            key={person.id}
            label={person.name}
            initial={chipInitial(person.name)}
            selected={board.memberId === person.id}
            onPress={() => onPerson(person.id)}
          />
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={addPerson}
          onPress={onAddPerson}
          style={[styles.person, styles.personAdd]}
        >
          <Icon name="plus" size={14} color={semantic.textOnBrand} />
          <Text variant="button" color={semantic.textOnBrand}>
            {addPerson}
          </Text>
        </Pressable>
      </ScrollView>
      <View style={styles.progressRow}>
        <DoseRing percent={board.progress.percent} />
        <View style={styles.progressCopy}>
          <Text variant="sectionEyebrow" color={brand.gold}>
            {todayWord}
          </Text>
          <Text variant="storeTitle" color={semantic.textOnBrand}>
            {progressSentence(board.progress.taken, board.progress.total)}
          </Text>
          {upcoming ? (
            <Text variant="caption" color={mint[200]}>
              {upcoming}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function PersonChip({
  label,
  initial,
  selected,
  onPress,
}: {
  label: string;
  initial: string;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.person, selected ? styles.personOn : styles.personOff]}
    >
      <View style={[styles.initial, selected ? styles.initialOn : styles.initialOff]}>
        <Text variant="tag" color={selected ? brand.gold : semantic.textOnBrand}>
          {initial}
        </Text>
      </View>
      <Text variant="button" color={selected ? brand.forest : semantic.textOnBrand}>
        {label}
      </Text>
    </Pressable>
  );
}

function DoseRing({ percent }: { percent: number }) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const size = 88;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (percent / 100) * circumference;
  return (
    <View
      style={styles.ring}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={semantic.textOnBrand}
          strokeOpacity={0.22}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={brand.gold}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${dash} ${circumference}`}
          strokeLinecap="round"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.ringLabel}>
        <Text variant="resultName" color={brand.gold}>{`${percent}%`}</Text>
        <Text variant="caption" color={mint[200]}>
          {todayWord}
        </Text>
      </View>
    </View>
  );
}

type BodyProps = {
  board: DosageBoard;
  onDay: (date: string) => void;
  onDose: (dose: Dose, action: DoseAction) => void;
  onRefill: (name: string) => void;
  onMedicine: (id: string) => void;
  onComplete: (medicine: MedicineLine) => void;
  onAddMedicine: () => void;
};

function DosageBody({
  board,
  onDay,
  onDose,
  onRefill,
  onMedicine,
  onComplete,
  onAddMedicine,
}: BodyProps) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const complete = weekCount(board.week);
  return (
    <View>
      <View style={[styles.overlap, styles.overlapTall]}>
        <View style={styles.raised}>
          <View style={styles.weekHead}>
            <Text variant="resultName" style={{ flex: 1 }}>
              {thisWeek}
            </Text>
            {complete === null ? null : (
              <View style={styles.weekTag}>
                <Text variant="tag" color={semantic.textAccentStrong}>
                  {complete}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.week}>
            {board.week.map((day) => (
              <DayCell
                key={day.date}
                day={day}
                today={board.today}
                onPress={() => onDay(day.date)}
              />
            ))}
          </View>
          <Text variant="resultSub" color={semantic.textMuted}>
            {weekHint}
          </Text>
        </View>
      </View>
      <View style={styles.sheet}>
        {board.lowStock ? (
          <LowStockCard
            stock={board.lowStock}
            name={refillQuery(board.lowStock, board.medicines)}
            onRefill={onRefill}
          />
        ) : null}
        {board.groups.map((group) => (
          <GroupCard key={group.slot} group={group} onDose={onDose} />
        ))}
        {board.medicines.length > 0 ? (
          <View style={styles.card}>
            <Text variant="resultName">{allMedicines}</Text>
            {board.medicines.map((medicine, index) => (
              <MedicineRow
                key={medicine.id}
                medicine={medicine}
                urgent={board.lowStock?.medicineId === medicine.id}
                divided={index < board.medicines.length - 1}
                onPress={() => onMedicine(medicine.id)}
                onComplete={() => onComplete(medicine)}
              />
            ))}
          </View>
        ) : null}
        <Button
          label={addMedicine}
          tone="outline"
          icon="plus"
          size="large"
          onPress={onAddMedicine}
          style={{
            backgroundColor: semantic.surface,
            borderColor: semantic.borderStrong,
            height: 48,
          }}
        />
        <View style={styles.note}>
          <Icon name="info" size={16} color={semantic.textAccentStrong} />
          <Text variant="caption" color={semantic.textAccentStrong} style={styles.noteCopy}>
            {dosageNote}
          </Text>
        </View>
        <Text variant="resultSub" color={semantic.textMuted}>
          {dosageDisclaimer}
        </Text>
      </View>
    </View>
  );
}

function DayCell({ day, today, onPress }: { day: WeekDay; today: string; onPress: () => void }) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const mark = dayMark(day, today);
  const ink = day.today ? semantic.text : semantic.textMuted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dayHeading(day)}, ${dayStatus(day, today)}`}
      accessibilityState={{ selected: day.selected }}
      onPress={onPress}
      style={styles.day}
    >
      <View
        style={[
          styles.dayMark,
          mark === 'done' ? styles.dayDone : null,
          mark === 'today' ? styles.dayToday : null,
          mark === 'partial' ? styles.dayPartial : null,
          mark === 'missed' ? styles.dayMissed : null,
          mark === 'open' ? styles.dayOpen : null,
        ]}
      >
        {mark === 'done' ? <Icon name="check" size={14} color={semantic.textOnBrand} /> : null}
        {mark === 'today' ? (
          <Text variant="tag" color={brand.forest}>
            {day.percent}
          </Text>
        ) : null}
      </View>
      <Text variant="captionStrong" color={ink}>
        {dayHeading(day)}
      </Text>
      <Text variant="captionStrong" color={ink}>
        {day.day}
      </Text>
    </Pressable>
  );
}

function LowStockCard({
  stock,
  name,
  onRefill,
}: {
  stock: LowStock;
  name: string;
  onRefill: (name: string) => void;
}) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const wash = useId().replace(/:/g, '');
  const productId = stock.productId;
  return (
    <View style={styles.banner}>
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={wash} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={brand.gold} />
            <Stop offset="1" stopColor={gold[200]} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${wash})`} />
      </Svg>
      <View style={styles.bannerRow}>
        <View style={[styles.iconTile, styles.iconTileLg, styles.tileOn]}>
          <Icon name="refill" size={20} color={semantic.textOnBrand} />
        </View>
        <View style={styles.bannerCopy}>
          <Text variant="filterLabel" color={brand.forest} numberOfLines={1}>
            {stock.title}
          </Text>
          <Text variant="resultSub" color={brand.forest}>
            {stock.detail}
          </Text>
        </View>
        {productId ? (
          <Button
            label={refillLabel}
            tone="forest"
            chevron
            onPress={() => onRefill(name)}
            style={{ height: 40 }}
          />
        ) : null}
      </View>
    </View>
  );
}

function GroupCard({ group, onDose }: { group: DoseGroup; onDose: BodyProps['onDose'] }) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const complete = group.taken === group.total;
  return (
    <View style={styles.card}>
      <View style={styles.weekHead}>
        <View style={[styles.iconTile, complete ? styles.tileOn : styles.tileOff]}>
          <Icon
            name={slotIcon(group.slot)}
            size={18}
            color={complete ? semantic.textOnBrand : semantic.textAccent}
          />
        </View>
        <Text variant="resultName" style={{ flex: 1 }}>
          {slotTitle(group.slot)}
        </Text>
        <View style={[styles.weekTag, complete ? styles.weekTagOn : null]}>
          <Text variant="tag" color={complete ? brand.gold : semantic.textAccentStrong}>
            {groupTaken(group.taken, group.total)}
          </Text>
        </View>
      </View>
      {group.doses.map((dose) => (
        <DoseRow key={dose.id} dose={dose} onDose={onDose} />
      ))}
    </View>
  );
}

function DoseRow({ dose, onDose }: { dose: Dose; onDose: BodyProps['onDose'] }) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  const pending = dose.status === 'pending';
  const ink = pending ? semantic.text : semantic.textMuted;
  return (
    <View style={styles.dose}>
      {pending ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={takeLabel(dose.name)}
          onPress={() => onDose(dose, 'taken')}
          style={[styles.circle, dose.due ? styles.circleDue : styles.circleIdle]}
        />
      ) : (
        <View style={[styles.circle, styles.circleTaken]}>
          <Icon name="check" size={16} color={semantic.textOnBrand} />
        </View>
      )}
      <View style={styles.doseCopy}>
        <Text variant="filterLabel" color={ink} numberOfLines={1}>
          {dose.name}
        </Text>
        <Text variant="resultSub" color={semantic.textMuted} numberOfLines={1}>
          {dose.detail}
        </Text>
        {dose.due ? (
          <Text variant="captionStrong" color={semantic.textAccent}>
            {dueNow}
          </Text>
        ) : null}
      </View>
      {pending ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={skipName(dose.name)}
          onPress={() => onDose(dose, 'skipped')}
          style={styles.skip}
        >
          <Text variant="button" color={semantic.textSecondary}>
            {skipLabel}
          </Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={undoName(dose.name)}
          onPress={() => onDose(dose, 'pending')}
        >
          <Text variant="button" color={semantic.textAccent}>
            {undoLabel}
          </Text>
        </Pressable>
      )}
      <View style={[styles.timeTag, pending ? styles.timeLive : styles.timeQuiet]}>
        <Text
          variant="captionStrong"
          color={pending ? semantic.textAccentStrong : semantic.textSecondary}
        >
          {dose.timeLabel}
        </Text>
      </View>
    </View>
  );
}

function MedicineRow({
  medicine,
  urgent,
  divided,
  onPress,
  onComplete,
}: {
  medicine: MedicineLine;
  urgent: boolean;
  divided: boolean;
  onPress: () => void;
  onComplete: () => void;
}) {
  const styles = useDosageStyles();
  const { semantic } = useTheme();
  return (
    <View>
      <View style={styles.medicine}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={medicine.name}
          onPress={onPress}
          style={styles.medicineMain}
        >
          <View style={[styles.iconTile, styles.tileOff]}>
            <Icon name="pill" size={18} color={semantic.textAccent} />
          </View>
          <View style={styles.doseCopy}>
            <Text variant="filterLabel" numberOfLines={1}>
              {medicine.name}
            </Text>
            <Text variant="resultSub" color={semantic.textMuted}>
              {medicine.summary}
            </Text>
            <Text
              variant="captionStrong"
              color={urgent ? semantic.danger : semantic.textAccentStrong}
            >
              {medicine.stockLine}
            </Text>
          </View>
          <Icon name="chev-r" size={16} color={semantic.textMuted} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={markCompleteName(medicine.name)}
          onPress={onComplete}
          style={styles.medicineDone}
        >
          <Text variant="button" color={semantic.textAccent}>
            {markCompleteLabel}
          </Text>
        </Pressable>
      </View>
      {divided ? <View style={styles.divider} /> : null}
    </View>
  );
}
