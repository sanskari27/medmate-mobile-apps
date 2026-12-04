import { RiderPage } from '../../components/RiderPage/RiderPage';
import { emptyOrdersBody, emptyOrdersTitle, ordersIntro, ordersTab } from '../../utils/copy';

export function OrdersScreen() {
  return (
    <RiderPage
      title={ordersTab}
      subtitle={ordersIntro}
      cardTitle={emptyOrdersTitle}
      cardBody={emptyOrdersBody}
      icon="box"
    />
  );
}
