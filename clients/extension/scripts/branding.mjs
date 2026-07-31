// ALLOY: build-time artifact branding; checked-in upstream assets remain unchanged and reversible.
export function isAlloyBrandingEnabled(raw = process.env.ALLOY_BRANDING) {
  return typeof raw === 'string' && raw.trim() === '1';
}

export function productName(raw = process.env.ALLOY_BRANDING) {
  return isAlloyBrandingEnabled(raw) ? 'Alloy.Meeting' : 'Vexa';
}

export function brandManifest(manifest, raw = process.env.ALLOY_BRANDING) {
  const output = structuredClone(manifest);
  if (!isAlloyBrandingEnabled(raw)) return output;

  output.name = output.name.replaceAll('Vexa', 'Alloy.Meeting');
  output.description = output.description.replaceAll('Vexa', 'Alloy.Meeting');
  output.action.default_title = output.action.default_title.replaceAll(
    'Vexa',
    'Alloy.Meeting',
  );
  return output;
}

export function brandStaticHtml(html, raw = process.env.ALLOY_BRANDING) {
  return isAlloyBrandingEnabled(raw)
    ? html.replaceAll('Vexa', 'Alloy.Meeting')
    : html;
}
