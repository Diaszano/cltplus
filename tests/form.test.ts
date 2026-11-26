import { expect, test } from 'bun:test';
import { uniqueName } from '../src/scripts/form';

test('uniqueName numbers repeated suggestions', () => {
  expect(uniqueName([], 'Bônus')).toBe('Bônus');
  expect(uniqueName(['Bônus'], 'Bônus')).toBe('Bônus 2');
  expect(uniqueName(['Bônus', 'Bônus 2'], 'Bônus')).toBe('Bônus 3');
});
