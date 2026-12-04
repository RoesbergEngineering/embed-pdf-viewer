/**
 * The selection chrome's settings, for the parts that paint it: the plugin's `chrome` settings
 * and the viewer's accent, which a chrome color left `null` follows. Settings belong to the
 * plugin, not to a document, so they read before any document opens.
 */
import { computed, type Signal } from '@angular/core';
import { injectKernelHost, type EpdfKernelHost } from '@embedpdf/angular/runtime';
import {
  ANNOTATION_DEFAULTS,
  AnnotationToken,
  type AnnotationSettings,
  type ChromeSettings,
  type OutsidePage,
} from '@embedpdf/plugin-annotation';

export interface ChromeSettingsSignals {
  /** The `chrome` settings: the same object until one of them changes. */
  readonly chrome: Signal<ChromeSettings>;
  /** The viewer's accent. */
  readonly accent: Signal<string>;
}

/** The annotation plugin's settings, or its defaults without the plugin. */
function annotationSettingsOf(host: EpdfKernelHost): Signal<AnnotationSettings> {
  // Without the plugin there is nothing to paint; the defaults keep the reads simple.
  return host.provides(AnnotationToken)
    ? host.settingsOf<AnnotationSettings>(AnnotationToken).current
    : computed(() => ANNOTATION_DEFAULTS);
}

/** The chrome settings and the accent, as signals. Call it in an injection context. */
export function injectChromeSettings(): ChromeSettingsSignals {
  const host = injectKernelHost('<epdf-annotation-layer>');
  const settings = annotationSettingsOf(host);
  return {
    chrome: computed(() => settings().chrome),
    accent: computed(() => host.viewerSettings().accent),
  };
}

/**
 * The `outsidePage` setting, as a signal: whether the layer cuts its drawings at the page's
 * edge. Call it in an injection context.
 *
 * Changed by Roesberg Engineering (not in upstream embedpdf).
 */
export function injectOutsidePage(): Signal<OutsidePage> {
  const settings = annotationSettingsOf(injectKernelHost('<epdf-annotation-layer>'));
  return computed(() => settings().outsidePage);
}
