/**
 * The `outsidePage` setting: what shows of an annotation outside its page. `'show'` by default,
 * `'clip'` registered or changed live; the layer reads it and cuts its drawings
 * (`@embedpdf/angular/annotation`'s test covers the drawing).
 *
 * Changed by Roesberg Engineering (not in upstream embedpdf).
 */
import { describe, expect, it } from 'vitest';

import { ANNOTATION_DEFAULTS } from '../src/contract';
import { annotationHarness } from './harness';

describe('outsidePage', () => {
  it("is 'show' by default, as registered, and changes live", () => {
    expect(ANNOTATION_DEFAULTS.outsidePage).toBe('show');
    expect(annotationHarness().capability.getSettings().outsidePage).toBe('show');

    const harness = annotationHarness({ config: { outsidePage: 'clip' } });
    expect(harness.capability.getSettings().outsidePage).toBe('clip');
    harness.capability.updateSettings({ outsidePage: 'show' });
    expect(harness.capability.getSettings().outsidePage).toBe('show');
  });
});
