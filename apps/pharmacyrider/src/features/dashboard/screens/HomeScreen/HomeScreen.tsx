import { RiderPage } from '../../components/RiderPage/RiderPage';
import { useRiderName } from '../../rider-name';
import { dashboardBody, dashboardGreeting, dashboardTitle, homeCardTitle } from '../../utils/copy';

export function HomeScreen() {
  const name = useRiderName();
  return (
    <RiderPage
      title={dashboardTitle}
      subtitle={dashboardGreeting(name)}
      cardTitle={homeCardTitle}
      cardBody={dashboardBody}
      icon="scooter"
    />
  );
}
