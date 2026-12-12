import { describe, expect, it } from 'vitest';
import { AppShellComponent } from './app-shell.component';

describe('AppShellComponent sidebar styles', () => {
  it('clips horizontal overflow and constrains labels to the sidebar width', () => {
    const styles = (AppShellComponent as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('\n');
    expect(styles).toMatch(/overflow-x:\s*hidden/);
    expect(styles).toMatch(/max-width:\s*100%/);
    expect(styles).toMatch(/text-overflow:\s*ellipsis/);
  });
});
