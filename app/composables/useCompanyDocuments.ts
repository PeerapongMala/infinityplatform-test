/**
 * Company Documents Composable
 * State management for fetching and accepting company documents during registration
 */

import type { CompanyDocumentDefinition } from "~/types/api/company-document";
import { API_BASE } from "~/constants/api";

interface DocumentGroup {
  ids: number[];
  text: string;
}

export function useCompanyDocuments() {
  const { authFetch } = useAuthFetch();

  const documents = ref<CompanyDocumentDefinition[]>([]);
  const groupedDocuments = ref<DocumentGroup[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  // Shared state: whether there are documents pending acceptance (for sidebar visibility)
  const hasDocumentsForAccept = useState<boolean>('companyDocs:hasForAccept', () => false);

  // Track accepted state per document: { [id]: boolean }
  const acceptedMap = ref<Record<number, boolean>>({});

  const allAccepted = computed(() => {
    if (documents.value.length === 0) return false;
    return documents.value.every(
      (doc) => doc.id != null && acceptedMap.value[doc.id],
    );
  });

  // Toggle a single document's accepted state
  function toggleAccept(id: number, value: boolean) {
    acceptedMap.value = { ...acceptedMap.value, [id]: value };
  }

  // Initialize acceptedMap from a document list
  function initAcceptedMap(docs: CompanyDocumentDefinition[]) {
    const map: Record<number, boolean> = {};
    for (const doc of docs) {
      if (doc.id != null) map[doc.id] = false;
    }
    acceptedMap.value = map;
  }

  // Escape HTML special characters to prevent XSS
  function escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  }

  // Replace %document% placeholder in acceptText with an actual <a> link
  function resolveAcceptText(doc: CompanyDocumentDefinition): string {
    if (!doc.acceptText) return "";
    if (!doc.acceptText.includes("%document%")) return doc.acceptText;

    const safeName = doc.name ? escapeHtml(doc.name) : ""
    const safePath = doc.path ? encodeURI(doc.path) : ""

    const link =
      safePath && safeName
        ? `<a href="${safePath}" target="_blank" class="underline text-cnx-primary-light">${safeName}</a>`
        : safeName;

    return doc.acceptText.replace("%document%", link);
  }


  // Categorize a document by name pattern
  type DocumentCategory = "legal" | "promotions" | "own_initiatives";
  function categorizeDocument(name: string | null): DocumentCategory {
    if (!name) return "legal";
    const lower = name.toLowerCase();
    if (lower.includes("own initiatives")) return "own_initiatives";
    if (
      lower.includes("bonus") ||
      lower.includes("stack up") ||
      lower.includes("promotion")
    )
      return "promotions";
    return "legal";
  }

  // Fetch documents that need to be accepted
  async function fetchDocuments() {
    fetchAcceptedDocuments();
    loading.value = true;
    error.value = null;
    try {
      const response = await authFetch<CompanyDocumentDefinition[]>(
        `${API_BASE}/company-documents/for-accept`,
      );
      documents.value = response.map((doc) => ({
        ...doc,
        acceptText: resolveAcceptText(doc),
      }));

      initAcceptedMap(documents.value);

      // Group documents by name pattern: legal, promotions, own_initiatives
      const categoryMap = new Map<
        DocumentCategory,
        CompanyDocumentDefinition[]
      >();
      for (const doc of response) {
        const category = categorizeDocument(doc.name);
        if (!categoryMap.has(category)) categoryMap.set(category, []);
        categoryMap.get(category)!.push(doc);
      }

      const groups: DocumentGroup[] = [];

      // Each document is its own group (1 checkbox per document)
      for (const doc of response) {
        groups.push({
          ids: doc.id != null ? [doc.id] : [],
          text: resolveAcceptText(doc),
        });
      }

      groupedDocuments.value = groups;
      hasDocumentsForAccept.value = response.length > 0;
    } catch (e: any) {
      error.value = useNuxtApp().$i18n.t('common.errorLoadFailed');
      throw e;
    } finally {
      loading.value = false;
    }
  }

  // Already-accepted documents
  const acceptedDocuments = ref<CompanyDocumentDefinition[]>([]);

  // Fetch documents that have already been accepted
  async function fetchAcceptedDocuments() {
    loading.value = true;
    error.value = null;
    try {
      const response = await authFetch<CompanyDocumentDefinition[]>(
        `${API_BASE}/company-documents/accepted`,
      );
      acceptedDocuments.value = response;
    } catch (e: any) {
      error.value = useNuxtApp().$i18n.t('common.errorLoadFailed');
      throw e;
    } finally {
      loading.value = false;
    }
  }

  // Accept all documents via API
  async function acceptDocuments() {
    const ids = documents.value
      .map((d) => d.id)
      .filter((id): id is number => id != null);
    if (ids.length === 0) return;

    loading.value = true;
    error.value = null;
    try {
      await authFetch(`${API_BASE}/company-documents/accept`, {
        method: "PUT",
        body: { acceptedIdList: ids },
      });

      // Optimistic update — sidebar "Accept Documents" menu hides immediately
      hasDocumentsForAccept.value = false;
      documents.value = [];
      groupedDocuments.value = [];
      acceptedMap.value = {};
    } catch (e: any) {
      error.value = useNuxtApp().$i18n.t('common.genericError');
      throw e;
    } finally {
      loading.value = false;
    }

    // Re-fetch to sync true state (backend may have added new docs in the meantime)
    await fetchDocuments();
  }

  return {
    documents,
    groupedDocuments,
    loading,
    error,
    acceptedMap,
    allAccepted,
    toggleAccept,
    fetchDocuments,
    hasDocumentsForAccept,
    acceptedDocuments,
    fetchAcceptedDocuments,
    acceptDocuments,
  };
}
