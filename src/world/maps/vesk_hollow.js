// The winter settlement retains its original hilltop layout.
import * as WENDFORD from './_vesk_base.js';
import { variant, fromLegacyLite } from './_variant.js';

export const DEF = variant(fromLegacyLite(WENDFORD, 'vesk_hollow', 'Vesk Hollow'), {
  id: 'vesk_hollow', name: 'Vesk Hollow', mood: 'snow',
  blurb: 'A walled hill village under one bell tower, snowed in. The Crown\'s wardens stand between the houses and the graves.',
  drop: ['flowers'],
  swap: (p) => (p.type === 'tower' ? { ...p, type: 'belfry', th: 3.6 } : null),
});
