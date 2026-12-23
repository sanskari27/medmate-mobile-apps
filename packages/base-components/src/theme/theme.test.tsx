import { classicTheme, darkTheme, lightTheme } from '@medmate/theme';

import { renderUi } from '../../test/render';
import { Text } from '../text/Text';
import { ThemeProvider, themedStyles } from './theme';

const build = jest.fn((theme: typeof darkTheme) => ({ copy: { color: theme.semantic.text } }));
const useStyles = themedStyles(build);

function Probe({ label }: { label: string }) {
  const styles = useStyles();
  return <Text style={styles.copy}>{label}</Text>;
}

describe('theme', () => {
  it('uses the classic look without a provider and follows the nearest provider', () => {
    const view = renderUi(
      <>
        <Probe label="none" />
        <ThemeProvider theme={darkTheme}>
          <Probe label="dark" />
        </ThemeProvider>
      </>,
    );
    expect(view.getByText('none')).toHaveStyle({ color: classicTheme.semantic.text });
    expect(view.getByText('dark')).toHaveStyle({ color: darkTheme.semantic.text });
  });

  it('builds each theme once', () => {
    build.mockClear();
    renderUi(
      <ThemeProvider theme={lightTheme}>
        <Probe label="one" />
        <Probe label="two" />
      </ThemeProvider>,
    );
    expect(build).toHaveBeenCalledTimes(1);
  });
});
