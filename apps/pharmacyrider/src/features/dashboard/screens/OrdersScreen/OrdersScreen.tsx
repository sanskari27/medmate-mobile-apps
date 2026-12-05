import { useEffect, useState } from 'react';

import { orderRefreshGeneration, subscribeOrderRefresh } from '../../../../services/push/target';
import { RiderPage } from '../../components/RiderPage/RiderPage';
import {
  emptyOrdersBody,
  emptyOrdersTitle,
  newDeliveryReady,
  ordersIntro,
  ordersTab,
} from '../../utils/copy';

export function OrdersScreen() {
  const [ready, setReady] = useState(() => orderRefreshGeneration() > 0);
  useEffect(() => subscribeOrderRefresh(() => setReady(true)), []);
  return (
    <RiderPage
      title={ordersTab}
      subtitle={ordersIntro}
      cardTitle={emptyOrdersTitle}
      cardBody={ready ? newDeliveryReady : emptyOrdersBody}
      icon="box"
    />
  );
}
