import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';

import { shareRiderFix } from '../../../../services/location/share-fix';
import {
  currentOfferHint,
  orderRefreshGeneration,
  subscribeOfferHint,
  subscribeOrderRefresh,
} from '../../../../services/push/target';
import { RiderPage } from '../../components/RiderPage/RiderPage';
import {
  emptyOrdersBody,
  emptyOrdersTitle,
  newDeliveryReady,
  offerDistance,
  ordersIntro,
  ordersTab,
} from '../../utils/copy';

export function OrdersScreen({ token }: { token: string }) {
  const [ready, setReady] = useState(() => orderRefreshGeneration() > 0);
  const [hint, setHint] = useState(currentOfferHint);
  useEffect(() => subscribeOrderRefresh(() => setReady(true)), []);
  useEffect(() => subscribeOfferHint(() => setHint(currentOfferHint())), []);
  useFocusEffect(
    useCallback(() => {
      void shareRiderFix(token);
    }, [token]),
  );
  const distance =
    hint?.distanceMeters != null && hint.durationSeconds != null
      ? offerDistance(hint.distanceMeters, hint.durationSeconds)
      : null;
  return (
    <RiderPage
      title={ordersTab}
      subtitle={ordersIntro}
      cardTitle={emptyOrdersTitle}
      cardBody={
        ready ? (distance ? `${newDeliveryReady} ${distance}` : newDeliveryReady) : emptyOrdersBody
      }
      icon="box"
    />
  );
}
