import { createElement, type ReactNode } from 'react';
import { renderHook, act, cleanup } from '@testing-library/react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from '../ThemeProvider';
let systemDark = false;
let listeners = new Set<() => void>();
const wrapper = ({ children }: { children: ReactNode }) => createElement(ThemeProvider, null, children);
function changeSystem(dark: boolean) {
  act(() => { systemDark = dark; listeners.forEach(listener => listener()); });
}
describe('shared theme preference', () => {
  beforeEach(() => {
    localStorage.clear(); systemDark = false; listeners = new Set();
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      get matches() { return systemDark; }, media: '(prefers-color-scheme: dark)',
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    })));
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  it.each([false, true])('uses system preference initially (dark=%s)', dark => {
    systemDark = dark;
    const { result } = renderHook(useTheme, { wrapper });
    expect(result.current.theme).toBe(dark ? 'dark' : 'light');
    expect(result.current.preference).toBe('system');
    expect(localStorage.getItem('astra-villa-theme')).toBeNull();
  });
  it.each([['light', true], ['dark', false]] as const)('restores saved %s instead of system', (saved, dark) => {
    localStorage.setItem('astra-villa-theme', saved); systemDark = dark;
    const { result } = renderHook(useTheme, { wrapper });
    expect(result.current.theme).toBe(saved);
  });
  it('persists the explicit toggle across remounts', () => {
    const first = renderHook(useTheme, { wrapper });
    act(() => first.result.current.toggleTheme());
    expect(first.result.current.theme).toBe('dark');
    expect(localStorage.getItem('astra-villa-theme')).toBe('astra-black-gold');
    first.unmount();
    expect(renderHook(useTheme, { wrapper }).result.current.theme).toBe('dark');
  });
  it('updates the context when the system changes and toggles from the visible mood', () => {
    const { result } = renderHook(useTheme, { wrapper });
    changeSystem(true);
    expect(result.current.theme).toBe('dark');
    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe('light');
  });
  it('does not override an explicit choice after the system changes', () => {
    const { result } = renderHook(useTheme, { wrapper });
    act(() => result.current.setTheme('light'));
    changeSystem(true);
    expect(result.current.theme).toBe('light');
  });
  it('synchronizes a saved choice from another tab', () => {
    const { result } = renderHook(useTheme, { wrapper });
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'astra-villa-theme', newValue: 'dark' })));
    expect(result.current.theme).toBe('dark');
  });
  it('still switches when browser storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Unavailable'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Unavailable'); });
    const { result } = renderHook(useTheme, { wrapper });
    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe('dark');
  });
});
