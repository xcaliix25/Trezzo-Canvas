<template>
  <div class="tm-page">
    <div class="tm-hero">
      <div class="tm-title">
        <div class="tm-badge">📘 ROZEPSANÉ KNIHY</div>
        <h1>Pokračovat v rozepsané knize</h1>
        <p class="tm-sub">
          Tady vidíš svoje lokálně uložené drafty e-booků. Když vypadne internet,
          rozepsaná práce zůstane uložená a můžeš se k ní vrátit později.
        </p>
      </div>

      <div class="tm-actions">
        <button class="tm-btn" type="button" @click="goToNewEbook">
          ✍️ Nová kniha
        </button>
        <button class="tm-btn tm-btn-ghost" type="button" @click="reloadDrafts">
          Obnovit
        </button>
        <button class="tm-btn tm-btn-ghost" type="button" @click="goToCanvasStudio">
          ← Canvas Studio
        </button>
      </div>
    </div>

    <div v-if="message" class="tm-alert tm-alert--ok">
      {{ message }}
    </div>

    <div v-if="error" class="tm-alert tm-alert--err">
      {{ error }}
    </div>

    <div v-if="!drafts.length" class="tm-empty">
      <div class="tm-empty__title">Zatím tu není žádná rozepsaná kniha</div>
      <div class="tm-empty__text">
        Jakmile začneš psát v e-book editoru, draft se bude ukládat sem.
      </div>

      <div class="tm-empty__actions">
        <button class="tm-btn" type="button" @click="goToNewEbook">
          Otevřít e-book editor
        </button>
      </div>
    </div>

    <div v-else class="tm-grid">
      <article
        v-for="draft in drafts"
        :key="String(draft?.draftId || '')"
        class="tm-card"
      >
        <div class="tm-card-top">
          <div>
            <div class="tm-card-title">
              {{ draft.title || "Bez názvu" }}
            </div>
            <div class="tm-card-sub">
              {{ draft.author || "Bez autora" }}
            </div>
          </div>

          <div class="tm-card-pills">
            <span class="tm-pill">{{ draft.coverBadge || "E-book" }}</span>
            <span v-if="draft.projectId" class="tm-pill tm-pill--good">server projekt</span>
            <span v-else class="tm-pill tm-pill--soft">lokální draft</span>
          </div>
        </div>

        <div class="tm-card-meta">
          <span>{{ Number(draft.chapterCount || 0) }} kapitol</span>
          <span>•</span>
          <span>{{ Number(draft.pageCount || 0) }} stran</span>
          <span>•</span>
          <span>{{ Number(draft.wordCount || 0) }} slov</span>
        </div>

        <div class="tm-card-time">
          Uloženo {{ formatDraftDate(draft.updatedAt || draft.savedAt) }}
        </div>

        <div class="tm-card-actions">
          <button
            class="tm-btn tm-btn-sm"
            type="button"
            @click="continueDraft(draft)"
          >
            Pokračovat
          </button>

          <button
            class="tm-btn tm-btn-sm tm-btn-ghost"
            type="button"
            @click="openEditorForDraft(draft)"
          >
            Otevřít editor
          </button>

          <button
            class="tm-btn tm-btn-sm tm-btn-danger"
            type="button"
            @click="removeDraft(draft)"
          >
            Smazat
          </button>
        </div>

        <div class="tm-card-foot">
          <span class="tm-mono">draftId: {{ draft.draftId }}</span>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import {
  buildEbookDraftListItems,
  removeEbookDraftRecord,
} from "@/lib/canvas/ebookDraftsStore";

const router = useRouter();
const error = ref("");
const message = ref("");
const refreshTick = ref(0);

const drafts = computed(() => {
  void refreshTick.value;
  try {
    error.value = "";
    return buildEbookDraftListItems();
  } catch (e) {
    error.value = String(e?.message || e || "Nepodařilo se načíst drafty.");
    return [];
  }
});

function reloadDrafts() {
  message.value = "";
  error.value = "";
  refreshTick.value += 1;
}

function goToCanvasStudio() {
  router.push("/canvas").catch(() => {});
}

function goToNewEbook() {
  router.push("/canvas/ebook").catch(() => {});
}

function openEditorForDraft(draft) {
  const projectId = String(draft?.projectId || "").trim();
  if (projectId) {
    router.push({ path: "/canvas/ebook", query: { projectId } }).catch(() => {});
    return;
  }
  router.push("/canvas/ebook").catch(() => {});
}

function continueDraft(draft) {
  message.value = "";
  error.value = "";

  const projectId = String(draft?.projectId || "").trim();
  if (projectId) {
    router.push({ path: "/canvas/ebook", query: { projectId } }).catch(() => {});
    return;
  }

  router.push("/canvas/ebook").catch(() => {});
}

function removeDraft(draft) {
  try {
    const draftId = String(draft?.draftId || "").trim();
    if (!draftId) return;

    const ok = window.confirm("Opravdu smazat tento rozepsaný draft?");
    if (!ok) return;

    const removed = removeEbookDraftRecord(draftId);
    if (!removed) {
      error.value = "Draft se nepodařilo smazat.";
      return;
    }

    message.value = "Draft byl smazán.";
    refreshTick.value += 1;
  } catch (e) {
    error.value = String(e?.message || e || "Mazání draftu selhalo.");
  }
}

function formatDraftDate(value) {
  try {
    if (!value) return "neznámý čas";
    return new Date(value).toLocaleString("cs-CZ");
  } catch (_e) {
    return "neznámý čas";
  }
}
</script>

<style scoped>
.tm-page {
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
}
.tm-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}
.tm-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 800;
  font-size: 12px;
  letter-spacing: 0.12em;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
}
.tm-title h1 {
  margin: 10px 0 6px;
  font-size: 28px;
  line-height: 1.15;
}
.tm-sub {
  margin: 0;
  opacity: 0.78;
  max-width: 760px;
}
.tm-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.tm-btn {
  border: 0;
  border-radius: 14px;
  padding: 10px 14px;
  font-weight: 700;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.12);
  color: inherit;
}
.tm-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}
.tm-btn-ghost {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.18);
}
.tm-btn-ghost:hover {
  background: rgba(255, 255, 255, 0.08);
}
.tm-btn-danger {
  background: rgba(255, 0, 0, 0.16);
  border: 1px solid rgba(255, 0, 0, 0.25);
}
.tm-btn-danger:hover {
  background: rgba(255, 0, 0, 0.22);
}
.tm-btn-sm {
  padding: 8px 10px;
  border-radius: 12px;
  font-size: 13px;
}
.tm-alert {
  margin-bottom: 14px;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.tm-alert--ok {
  background: rgba(34, 197, 94, 0.12);
  border-color: rgba(34, 197, 94, 0.25);
}
.tm-alert--err {
  background: rgba(239, 68, 68, 0.12);
  border-color: rgba(239, 68, 68, 0.25);
}
.tm-empty {
  border-radius: 18px;
  padding: 24px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.tm-empty__title {
  font-size: 22px;
  font-weight: 800;
  margin-bottom: 8px;
}
.tm-empty__text {
  opacity: 0.76;
}
.tm-empty__actions {
  margin-top: 16px;
}
.tm-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.tm-card {
  border-radius: 18px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.tm-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.tm-card-title {
  font-size: 18px;
  font-weight: 800;
  line-height: 1.2;
}
.tm-card-sub {
  margin-top: 4px;
  opacity: 0.72;
}
.tm-card-pills {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.tm-pill {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 4px 8px;
  font-size: 12px;
  background: rgba(255, 255, 255, 0.08);
}
.tm-pill--soft {
  background: rgba(255, 255, 255, 0.06);
}
.tm-pill--good {
  background: rgba(34, 197, 94, 0.16);
}
.tm-card-meta {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  opacity: 0.8;
  font-size: 13px;
}
.tm-card-time {
  margin-top: 10px;
  font-size: 13px;
  opacity: 0.7;
}
.tm-card-actions {
  margin-top: 14px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.tm-card-foot {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.tm-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  opacity: 0.65;
}
@media (max-width: 1000px) {
  .tm-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  .tm-hero {
    flex-direction: column;
    align-items: flex-start;
  }
  .tm-grid {
    grid-template-columns: 1fr;
  }
}
</style>
