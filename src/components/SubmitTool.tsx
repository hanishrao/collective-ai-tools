import { useEffect, useRef, type FormEvent } from 'react';
import { useSubmitForm } from './submit/useSubmitForm';
import { useAuth } from '../context/AuthContext';
import { SubmitToolForm } from './submit/SubmitToolForm';
import { SubmissionSuccess } from './submit/views';
import type { ActiveTab, McpSubtype, SubmitFormData } from './submit/form';

/**
 * Preview-before-login: anyone can fill the form and see the live listing
 * preview. Sign-in is only required at the submit step, so the draft is kept
 * in sessionStorage (this tab only) and restored when the visitor returns
 * from /login or /register. The submission API is never called while signed
 * out; signed-in submission behaviour is unchanged.
 */
const DRAFT_KEY = 'collectiveai:submit-draft';

type Draft = {
  activeTab: ActiveTab;
  mcpSubtype: McpSubtype;
  data: SubmitFormData;
};

const STRING_FIELDS: (keyof SubmitFormData)[] = [
  'name',
  'description',
  'url',
  'pricing',
  'tags',
  'location',
  'author',
  'installCommand',
  'skillCategory',
  'useCases',
  'limitations',
  'examples',
  'alternatives',
  'pricingDetails',
  'pricingUrl',
  'pricingCheckedAt',
];

function readDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    if (!parsed.data || typeof parsed.data !== 'object') return null;
    return parsed as Draft;
  } catch {
    return null;
  }
}

export default function SubmitTool() {
  const form = useSubmitForm();
  const { loading: authLoading } = useAuth();
  const restored = useRef(false);

  // Restore a draft saved before the sign-in redirect, once, on mount.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const draft = readDraft();
    if (!draft) return;
    if (['tool', 'mcp', 'skill'].includes(draft.activeTab)) {
      form.setActiveTab(draft.activeTab);
    }
    if (draft.mcpSubtype === 'server' || draft.mcpSubtype === 'client') {
      form.setMcpSubtype(draft.mcpSubtype);
    }
    for (const key of STRING_FIELDS) {
      const value = draft.data[key];
      if (typeof value === 'string' && value) form.updateField(key, value);
    }
    if (Array.isArray(draft.data.categories)) {
      form.updateField(
        'categories',
        draft.data.categories.filter(id => typeof id === 'string')
      );
    }
    if (Array.isArray(draft.data.compatibleAgents)) {
      form.updateField(
        'compatibleAgents',
        draft.data.compatibleAgents.filter(agent => typeof agent === 'string')
      );
    }
    // Restore runs once on mount; form setters are stable for this purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the draft current so the sign-in redirect never loses typed work.
  useEffect(() => {
    if (form.success) {
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* storage unavailable; submission itself already succeeded */
      }
      return;
    }
    try {
      const draft: Draft = {
        activeTab: form.activeTab,
        mcpSubtype: form.mcpSubtype,
        data: form.data,
      };
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* storage unavailable (private mode etc.); form still works in-page */
    }
  }, [form.activeTab, form.mcpSubtype, form.data, form.success]);

  if (form.success) {
    return <SubmissionSuccess onSubmitAnother={form.resetSuccess} />;
  }

  const handleSubmit = (event: FormEvent) => {
    if (!form.user && authLoading) {
      // Session still resolving; don't bounce a signed-in user to /login.
      event.preventDefault();
      return;
    }
    if (!form.user) {
      // Draft is already persisted above; return here after sign-in.
      event.preventDefault();
      form.goToLogin();
      return;
    }
    form.handleSubmit(event);
  };

  return (
    <SubmitToolForm
      activeTab={form.activeTab}
      mcpSubtype={form.mcpSubtype}
      data={form.data}
      loading={form.loading}
      error={form.error}
      availableCategories={form.availableCategories}
      pricingTiers={form.pricingTiers}
      requiresSignIn={!form.user && !authLoading}
      onSignIn={form.goToLogin}
      onTabChange={form.setActiveTab}
      onMcpSubtypeChange={form.setMcpSubtype}
      onChange={form.updateField}
      onToggleAgent={form.toggleAgent}
      onSubmit={handleSubmit}
    />
  );
}
