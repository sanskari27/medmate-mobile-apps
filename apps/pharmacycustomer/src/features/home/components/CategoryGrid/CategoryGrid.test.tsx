import { fireEvent } from '@testing-library/react-native';

import { renderWithStore } from '../../../../../test/render';
import type { AppSection, SectionCategory } from '../../types/home';
import { CategoryGrid, categoryTiles } from './CategoryGrid';

function category(overrides: Partial<SectionCategory> = {}): SectionCategory {
  return {
    id: 'category-1',
    category: 'Vitamins',
    position: 0,
    images: [{ id: 'image-1', contentType: 'image/jpeg', url: 'https://cdn.example/vitamins.jpg' }],
    ...overrides,
  };
}

function section(overrides: Partial<AppSection> = {}): AppSection {
  return {
    id: 'section-1',
    title: 'Health and wellness',
    position: 0,
    image: { contentType: 'image/png', url: 'https://cdn.example/section.png' },
    banner: { contentType: 'image/webp', url: 'https://cdn.example/section.webp' },
    categories: [category()],
    ...overrides,
  };
}

describe('CategoryGrid', () => {
  it('renders nothing when there are no category tiles', () => {
    const view = renderWithStore(<CategoryGrid sections={[]} />);
    expect(view.queryByRole('button')).toBeNull();
    expect(view.queryByText('Health and wellness')).toBeNull();
    const empty = renderWithStore(
      <CategoryGrid sections={[section({ categories: [category({ images: [] })] })]} />,
    );
    expect(empty.queryByText('Health and wellness')).toBeNull();
    expect(categoryTiles([category({ images: [] })])).toEqual([]);
  });

  it('shows each section title and its categories in position order', () => {
    const view = renderWithStore(
      <CategoryGrid
        sections={[
          section({
            id: 'section-2',
            title: 'Personal and family care',
            position: 2,
            categories: [
              category({ id: 'skin', category: 'Skin Care', position: 1 }),
              category({ id: 'hair', category: 'Hair Care', position: 0 }),
            ],
          }),
          section(),
        ]}
      />,
    );
    expect(view.getByText('Health and wellness')).toBeTruthy();
    expect(view.getByText('Personal and family care')).toBeTruthy();
    const buttons = view.getAllByRole('button');
    expect(buttons.map((button) => button.props.accessibilityLabel)).toEqual([
      'Vitamins',
      'Hair Care',
      'Skin Care',
    ]);
    fireEvent.press(view.getByLabelText('Vitamins'));
    expect(view.getByLabelText('Skin Care')).toBeTruthy();
  });

  it('opens the category that was pressed', () => {
    const onCategoryPress = jest.fn();
    const view = renderWithStore(
      <CategoryGrid sections={[section()]} onCategoryPress={onCategoryPress} />,
    );
    fireEvent.press(view.getByLabelText('Vitamins'));
    expect(onCategoryPress).toHaveBeenCalledWith('Vitamins');
  });
});
