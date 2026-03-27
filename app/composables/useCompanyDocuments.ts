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

  // Replace %document% placeholder in acceptText with an actual <a> link
  function resolveAcceptText(doc: CompanyDocumentDefinition): string {
    if (!doc.acceptText) return "";
    if (!doc.acceptText.includes("%document%")) return doc.acceptText;

    const link =
      doc.path && doc.name
        ? `<a href="${doc.path}" target="_blank" class="underline text-cnx-primary-light">${doc.name}</a>`
        : doc.name || "";

    return doc.acceptText.replace("%document%", link);
  }

  // Build display text for a group of documents, joining their names as links
  function resolveGroupAcceptText(
    template: string,
    docs: CompanyDocumentDefinition[],
  ): string {
    const links = docs.map((doc) =>
      doc.path && doc.name
        ? `<a href="${doc.path}" target="_blank" class="underline text-cnx-primary-light">${doc.name}</a>`
        : doc.name || "",
    );

    let joined: string;
    if (links.length <= 1) {
      joined = links.join("");
    } else {
      joined =
        links.slice(0, -1).join(", ") + " and " + links[links.length - 1];
    }

    if (template.includes("%document%")) {
      return template.replace("%document%", joined);
    }
    return joined;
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

      // Legal & Promotions: group all docs together, join names into one line
      for (const cat of ["legal", "promotions"] as const) {
        const docs = categoryMap.get(cat);
        if (!docs) continue;
        const template = docs[0]?.acceptText || "I accept %document%";
        groups.push({
          ids: docs.map((d) => d.id).filter((id): id is number => id != null),
          text: resolveGroupAcceptText(template, docs),
        });
      }

      // Own initiatives: each doc is its own group, using its acceptText directly
      const ownDocs = categoryMap.get("own_initiatives");
      if (ownDocs) {
        for (const doc of ownDocs) {
          groups.push({
            ids: doc.id != null ? [doc.id] : [],
            text: resolveAcceptText(doc),
          });
        }
      }

      groupedDocuments.value = groups;
    } catch (e: any) {
      error.value =
        e?.data?.message || e?.message || "Failed to load documents";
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
      error.value =
        e?.data?.message || e?.message || "Failed to load accepted documents";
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
    } catch (e: any) {
      error.value =
        e?.data?.message || e?.message || "Failed to accept documents";
      throw e;
    } finally {
      loading.value = false;
    }

    fetchAcceptedDocuments();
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
    acceptedDocuments,
    fetchAcceptedDocuments,
    acceptDocuments,
  };
}
