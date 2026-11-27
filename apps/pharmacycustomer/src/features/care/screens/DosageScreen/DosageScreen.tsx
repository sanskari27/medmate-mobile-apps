import { useCallback, useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, Card, FilterChip, Icon, InfoNote, ProgressRing } from '@medmate/base-components';
import { brand, semantic } from '@medmate/theme';

import { dosageTitle } from '../../../home/utils/copy';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { loadDosage, markDose, refillMedicine, type CareStatus } from '../../store/care.slice';
import type { DosageBoard, Dose, DoseAction, LowStock } from '../../types/care';
import {
  dayHeading,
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
  dosageDisclaimer,
  dosageNote,
  dueNow,
  everyoneLabel,
  familyTitle,
  fromPrescription,
  refillLabel,
  skipName,
  takeLabel,
  thisWeek,
  todayWord,
  tryAgain,
  undoName,
} from '../../utils/copy';
import { CareHeader } from '../../components/CareHeader';
import { styles } from './DosageScreen.styles';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

export function leaveCare(navigation: { canGoBack: () => boolean; goBack: () => void }): void {
  if (navigation.canGoBack()) navigation.goBack();
}

export function dosagePhase(status: CareStatus, board: DosageBoard | null): 'loading' | 'failed' | 'ready' {
  if (status === 'failed') return 'failed';
  if (status === 'ready' && board !== null) return 'ready';
  return 'loading';
}

export function DosageScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'Dosage'>>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const board = useAppSelector((state) => state.care.board);
  const status = useAppSelector((state) => state.care.boardStatus);
  const phase = dosagePhase(status, board);
  const memberId = route.params?.memberId ?? board?.memberId ?? null;
  const date = route.params?.date ?? board?.date ?? null;

  const reload = useCallback(
    (nextMember: string | null, nextDate: string | null) => {
      void dispatch(loadDosage({ memberId: nextMember, date: nextDate }));
    },
    [dispatch],
  );

  useEffect(() => {
    reload(route.params?.memberId ?? null, route.params?.date ?? null);
  }, [reload, route.params?.date, route.params?.memberId]);

  const ready = phase === 'ready' ? board : null;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top }]}>
        <CareHeader title={dosageTitle} onBack={() => leaveCare(navigation)} />
        {phase === 'failed' ? (
          <View style={styles.statusBlock}>
            <Text style={styles.status}>{careFailed}</Text>
            <Button label={tryAgain} tone="outline" onPress={() => reload(memberId, date)} />
          </View>
        ) : null}
        {ready ? (
          <DosageBody
            board={ready}
            onPerson={(id) => reload(id, ready.today)}
            onDay={(day) => reload(ready.memberId, day)}
            onDose={(dose, action) => {
              void dispatch(markDose({ id: dose.id, action, memberId: ready.memberId, date: ready.date }));
            }}
            onRefill={(productId) => {
              void dispatch(refillMedicine(productId));
            }}
            onMedicine={(id) =>
              navigation.navigate('AddMedicine', { scheduleId: id, memberId: ready.memberId ?? undefined })
            }
            onAddMedicine={() => navigation.navigate('AddMedicine', { memberId: ready.memberId ?? undefined })}
            onAddPerson={() => navigation.navigate('FamilyMember')}
            onFamily={() => navigation.navigate('Family')}
            onPrescription={() =>
              navigation.navigate('ScheduleFromPrescription', {
                prescriptionId: ready.prescriptionId ?? undefined,
              })
            }
          />
        ) : null}
        {phase === 'loading' ? <Text style={styles.status}>{careLoading}</Text> : null}
      </ScrollView>
    </View>
  );
}

type BodyProps = {
  board: DosageBoard;
  onPerson: (id: string | null) => void;
  onDay: (date: string) => void;
  onDose: (dose: Dose, action: DoseAction) => void;
  onRefill: (productId: string) => void;
  onMedicine: (id: string) => void;
  onAddMedicine: () => void;
  onAddPerson: () => void;
  onFamily: () => void;
  onPrescription: () => void;
};

function DosageBody({
  board,
  onPerson,
  onDay,
  onDose,
  onRefill,
  onMedicine,
  onAddMedicine,
  onAddPerson,
  onFamily,
  onPrescription,
}: BodyProps) {
  const upcoming = nextDose(board.progress.next);
  return (
    <View style={styles.body}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.people}>
        <FilterChip label={everyoneLabel} selected={board.memberId === null} onPress={() => onPerson(null)} />
        {board.people.map((person) => (
          <FilterChip
            key={person.id}
            label={person.name}
            selected={board.memberId === person.id}
            onPress={() => onPerson(person.id)}
          />
        ))}
        <FilterChip label={addPerson} selected={false} onPress={onAddPerson} />
      </ScrollView>
      <Card>
        <View style={styles.progress}>
          <ProgressRing progress={board.progress.percent / 100} label={`${board.progress.percent}%`} />
          <Text style={styles.caption}>{todayWord}</Text>
          <Text style={styles.sentence}>{progressSentence(board.progress.taken, board.progress.total)}</Text>
          {upcoming ? <Text style={styles.next}>{upcoming}</Text> : null}
        </View>
      </Card>
      <Card>
        <View style={styles.weekHead}>
          <Text style={styles.section}>{thisWeek}</Text>
          <Text style={styles.meta}>{weekCount(board.week)}</Text>
        </View>
        <View style={styles.week}>
          {board.week.map((day) => (
            <Pressable
              key={day.date}
              accessibilityRole="button"
              accessibilityLabel={dayHeading(day)}
              accessibilityState={{ selected: day.selected }}
              onPress={() => onDay(day.date)}
              style={styles.day}
            >
              <Text style={styles.weekday}>{dayHeading(day)}</Text>
              {day.complete ? (
                <Icon name="check" size={18} color={semantic.action} />
              ) : (
                <Text style={styles.dayNumber}>{day.today ? `${day.percent}%` : day.day}</Text>
              )}
            </Pressable>
          ))}
        </View>
      </Card>
      {board.lowStock ? <LowStockCard stock={board.lowStock} onRefill={onRefill} /> : null}
      {board.groups.map((group) => (
        <Card key={group.slot}>
          <View style={styles.weekHead}>
            <Icon name={slotIcon(group.slot)} size={18} color={brand.green} />
            <Text style={styles.section}>{slotTitle(group.slot)}</Text>
            <Text style={styles.meta}>{groupTaken(group.taken, group.total)}</Text>
          </View>
          {group.doses.map((dose) => (
            <DoseRow key={dose.id} dose={dose} onDose={onDose} />
          ))}
        </Card>
      ))}
      <Text style={styles.section}>{allMedicines}</Text>
      {board.medicines.map((medicine) => (
        <Pressable
          key={medicine.id}
          accessibilityRole="button"
          accessibilityLabel={medicine.name}
          onPress={() => onMedicine(medicine.id)}
        >
          <Card>
            <Text style={styles.section}>{medicine.name}</Text>
            <Text style={styles.meta}>{medicine.summary}</Text>
            <Text style={styles.meta}>{medicine.stockLine}</Text>
          </Card>
        </Pressable>
      ))}
      <Button label={addMedicine} icon="plus" onPress={onAddMedicine} />
      <Button label={familyTitle} tone="outline" onPress={onFamily} />
      <Button label={fromPrescription} tone="outline" onPress={onPrescription} />
      <InfoNote message={dosageNote} />
      <Text style={styles.disclaimer}>{dosageDisclaimer}</Text>
    </View>
  );
}

function LowStockCard({ stock, onRefill }: { stock: LowStock; onRefill: (productId: string) => void }) {
  const productId = stock.productId;
  return (
    <Card>
      <Text style={styles.section}>{stock.title}</Text>
      <Text style={styles.meta}>{stock.detail}</Text>
      {productId ? <Button label={refillLabel} icon="refill" onPress={() => onRefill(productId)} /> : null}
    </Card>
  );
}

function DoseRow({ dose, onDose }: { dose: Dose; onDose: BodyProps['onDose'] }) {
  const pending = dose.status === 'pending';
  return (
    <View style={styles.dose}>
      <View style={styles.copy}>
        <Text style={styles.section}>{dose.name}</Text>
        <Text style={styles.meta}>{`${dose.detail} · ${dose.timeLabel}`}</Text>
        {dose.due ? <Badge label={dueNow} tone="warning" /> : null}
      </View>
      {pending ? (
        <Button label={takeLabel(dose.name)} icon="check" onPress={() => onDose(dose, 'taken')} />
      ) : (
        <Button label={undoName(dose.name)} tone="outline" onPress={() => onDose(dose, 'pending')} />
      )}
      {pending ? <Button label={skipName(dose.name)} tone="muted" onPress={() => onDose(dose, 'skipped')} /> : null}
    </View>
  );
}
