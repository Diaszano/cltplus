import { afterEach, beforeEach, expect, test } from 'bun:test';
import {
  clearSimulationData,
  isTemporarySimulation,
  readSharedProfile,
  readSimulationItem,
  setTemporarySimulation,
  simulationClearRevision,
  updateSharedProfile,
  writeSimulationItem,
} from '../src/scripts/persist';

function memoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key) => entries.get(key) ?? null,
    key: (index) => [...entries.keys()][index] ?? null,
    removeItem: (key) => {
      entries.delete(key);
    },
    setItem: (key, value) => {
      entries.set(key, value);
    },
  };
}

const originalLocal = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const originalSession = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memoryStorage() });
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: memoryStorage(),
  });
});
afterEach(() => {
  for (const [key, descriptor] of [
    ['localStorage', originalLocal],
    ['sessionStorage', originalSession],
  ] as const) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

test('temporary mode isolates the first edit and leaves the saved profile and tool data intact', () => {
  const key = 'cltplus:form:ferias:v1';
  writeSimulationItem(key, 'old form');
  updateSharedProfile({ salario: '1000' });
  setTemporarySimulation(true);
  expect(isTemporarySimulation()).toBe(true);
  expect(readSimulationItem(key)).toBeNull();
  expect(readSharedProfile()).toEqual({});
  expect(writeSimulationItem(key, 'private form')).toBe(false);
  updateSharedProfile({ admissao: '2025-01-01', pensao: '200' });
  expect(localStorage.getItem(key)).toBe('old form');
  expect(sessionStorage.length).toBe(1);
  setTemporarySimulation(false);
  expect(readSharedProfile()).toEqual({ salario: '1000' });
  expect(readSimulationItem(key)).toBe('old form');
});

test('deletion clears every simulation namespace while keeping theme, unrelated data and mode', () => {
  for (const key of [
    'cltplus:profile:v1',
    'cltplus:items:v1',
    'cltplus:form:a:v1',
    'cltplus:future:v2',
  ]) {
    writeSimulationItem(key, 'saved data');
  }
  localStorage.setItem('theme', 'mocha');
  localStorage.setItem('other-app:one', 'keep');
  setTemporarySimulation(true);
  clearSimulationData();
  expect(simulationClearRevision()).toBeTruthy();
  expect(
    Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((key) =>
      key?.startsWith('cltplus:'),
    ),
  ).toEqual([]);
  expect(localStorage.getItem('theme')).toBe('mocha');
  expect(localStorage.getItem('other-app:one')).toBe('keep');
  expect(isTemporarySimulation()).toBe(true);
});

test('blocked mode storage prevents financial reads and writes', () => {
  localStorage.setItem('cltplus:form:test', 'old form');
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    get() {
      throw new Error('blocked');
    },
  });
  expect(readSimulationItem('cltplus:form:test')).toBeNull();
  expect(writeSimulationItem('cltplus:form:test', 'private form')).toBe(false);
  expect(localStorage.getItem('cltplus:form:test')).toBe('old form');
});
