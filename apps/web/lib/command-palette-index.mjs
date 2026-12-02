/**
 * Track 2: Universal Action, 17-Entity Ontology & 16-Role Skill Index
 * for the instant 0ms Ctrl+K command palette.
 * Client-safe, zero secrets, zero network calls.
 */

export const UNIVERSAL_QUICK_ACTIONS = Object.freeze([
  Object.freeze({ label: 'Run 18-month FP&A & FX stress simulator', href: '/prelaunch-workspace.html#fpa-18m-panel', keywords: 'fpa runway cash fx moq bom forecast finance' }),
  Object.freeze({ label: 'Open Founder Decision Queue', href: '/founder-console.html#founder-decision-queue', keywords: 'morning brief approvals holds anomalies decision queue' }),
  Object.freeze({ label: 'Open Factory Twin Inspector', href: '/factory-command-v5.html#command-next-panel', keywords: '3d twin layout scenario qr passport curing bottleneck' }),
  Object.freeze({ label: 'Browse 16 Production Skills', href: '/skills.html', keywords: 'skills registry router capabilities digital employees' }),
  Object.freeze({ label: 'Inspect 17-Entity Enterprise Ontology', href: '/neural-knowledge.html', keywords: 'ontology knowledge graph provenance lineage contradictions' }),
  Object.freeze({ label: 'Open Multi-Tenant Enterprise Admin', href: '/tenants.html', keywords: 'tenants enterprise rls onboarding quotas rbac branding' }),
]);

const ONTOLOGY_TYPES = Object.freeze([
  'company', 'department', 'employee_digital', 'employee_human', 'product',
  'engineering_document', 'bom', 'supplier', 'purchase_order', 'inventory',
  'production_order', 'quality_record', 'customer', 'sales_order',
  'financial_record', 'decision', 'risk',
]);

export const ONTOLOGY_PALETTE_ENTRIES = Object.freeze(
  ONTOLOGY_TYPES.map((type) => Object.freeze({
    label: `Ontology · ${type.replace(/_/g, ' ')}`,
    href: `/neural-knowledge.html?entity=${encodeURIComponent(type)}`,
    keywords: `ontology entity ${type} ${type.replace(/_/g, ' ')} graph provenance`,
  })),
);

const WORKFORCE_ROLES = Object.freeze([
  'orchestrator', 'project', 'vibpe', 'qa', 'risk', 'security', 'knowledge', 'release',
  'commercial', 'procurement', 'inventory', 'production', 'maintenance', 'finance',
  'people', 'engineering-configuration',
]);

export const SKILL_PALETTE_ENTRIES = Object.freeze(
  WORKFORCE_ROLES.map((role) => Object.freeze({
    label: `Skill role · ${role}`,
    href: `/skills.html?role=${encodeURIComponent(role)}`,
    keywords: `skill agent digital employee ${role} router`,
  })),
);

export function attachUniversalPaletteIndex(registerFn = (typeof window !== 'undefined' ? window.vaosRegisterPaletteGroup : null)) {
  if (typeof registerFn !== 'function') return false;
  registerFn('Quick actions', UNIVERSAL_QUICK_ACTIONS);
  registerFn('Enterprise ontology (17)', ONTOLOGY_PALETTE_ENTRIES);
  registerFn('Production skills (16)', SKILL_PALETTE_ENTRIES);
  return true;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const boot = () => attachUniversalPaletteIndex(window.vaosRegisterPaletteGroup);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}
