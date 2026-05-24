<template>
  <div class="tm-page">
    <div class="tm-hero">
      <div class="tm-title">
        <div class="tm-badge">CANVAS</div>
        <h1>Canvas Studio</h1>
        <p class="tm-sub">
          Tvoje projekty (Mongo). Vytvoř, otevři, duplikuj, archivuj.
        </p>
      </div>

      <div class="tm-actions">
        <button class="tm-btn" @click="createNew" :disabled="busy">
          {{ busy ? "Vytvářím..." : "Nový projekt" }}
        </button>
        <button
          class="tm-btn tm-btn-ghost"
          @click="goToEbookEditor"
          :disabled="busy"
        >
          📘 E-book editor
        </button>

        <button
          class="tm-btn tm-btn-ghost"
          type="button"
          @click="goToEbookDrafts"
          :disabled="busy"
        >
          📚 Rozepsané knihy
        </button>

        <button
          class="tm-btn tm-btn--ghost"
          type="button"
          @click="router.push('/studio/audio')"
        >
          🎧 Přejít do audio editoru
        </button>
        <button class="tm-btn tm-btn-ghost" @click="reload" :disabled="busy">
          Obnovit
        </button>
      </div>
    </div>

    <div v-if="err" class="tm-alert">
      <div class="tm-alert-title">Chyba</div>
      <div class="tm-alert-body">{{ err }}</div>
    </div>

    <div class="tm-grid">
      <div v-if="items.length === 0 && !busy" class="tm-empty">
        Zatím nemáš žádný Canvas projekt.
      </div>

      <div v-for="p in items" :key="p._id" class="tm-card">
        <div class="tm-card-top">
          <div class="tm-card-title">{{ p.title }}</div>
          <div class="tm-card-meta">
            <span class="tm-pill">{{ p.status }}</span>
            <span class="tm-pill">{{ p.kind }}</span>
            <span class="tm-pill">{{ p?.meta?.w }}×{{ p?.meta?.h }}</span>
          </div>
        </div>

        <div class="tm-card-bottom">
          <button class="tm-btn tm-btn-sm" @click="open(p._id)">Otevřít</button>
          <button
            class="tm-btn tm-btn-sm tm-btn-ghost"
            @click="duplicate(p._id)"
            :disabled="busy"
          >
            Duplikovat
          </button>
          <button
            class="tm-btn tm-btn-sm tm-btn-danger"
            @click="archive(p._id)"
            :disabled="busy"
          >
            Archivovat
          </button>
        </div>

        <div class="tm-card-foot">
          <span class="tm-mono">id: {{ p._id }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import CanvasAPI from "@/api/canvasApi";

const router = useRouter();
const items = ref([]);
const busy = ref(false);
const err = ref("");

function normErr(e) {
  return e?.message || e?.error?.message || String(e);
}

async function reload() {
  err.value = "";
  busy.value = true;
  try {
    const data = await CanvasAPI.listMy();
    items.value = Array.isArray(data?.items) ? data.items : [];
  } catch (e) {
    err.value = normErr(e);
  } finally {
    busy.value = false;
  }
}

async function createNew() {
  err.value = "";
  busy.value = true;
  try {
    const data = await CanvasAPI.create({
      title: "Untitled Canvas",
      doc: { nodes: [] },
      meta: { w: 1080, h: 1350 },
    });
    const id = data?.projectId || data?.project?._id;
    if (id) router.push(`/canvas/${id}`);
    else await reload();
  } catch (e) {
    err.value = normErr(e);
  } finally {
    busy.value = false;
  }
}

function open(id) {
  router.push(`/canvas/${id}`);
}

function goToEbookEditor() {
  router.push("/canvas/ebook");
}

function goToEbookDrafts() {
  router.push("/canvas/ebook/drafts");
}

async function duplicate(id) {
  err.value = "";
  busy.value = true;
  try {
    const data = await CanvasAPI.duplicate(id);
    const newId = data?.projectId || data?.project?._id;
    if (newId) router.push(`/canvas/${newId}`);
    else await reload();
  } catch (e) {
    err.value = normErr(e);
  } finally {
    busy.value = false;
  }
}

async function archive(id) {
  err.value = "";
  busy.value = true;
  try {
    await CanvasAPI.archive(id);
    await reload();
  } catch (e) {
    err.value = normErr(e);
  } finally {
    busy.value = false;
  }
}

onMounted(reload);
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
  opacity: 0.75;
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
.tm-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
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
.tm-card {
  border-radius: 18px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.tm-card-top {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}
.tm-card-title {
  font-weight: 800;
  font-size: 16px;
}
.tm-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  opacity: 0.9;
}
.tm-pill {
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.22);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.tm-card-bottom {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.tm-card-foot {
  margin-top: 10px;
  opacity: 0.65;
}
.tm-mono {
  font-family:
    ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono",
    "Courier New", monospace;
  font-size: 12px;
}
.tm-alert {
  border-radius: 16px;
  padding: 12px 14px;
  margin: 12px 0;
  background: rgba(255, 0, 0, 0.12);
  border: 1px solid rgba(255, 0, 0, 0.22);
}
.tm-alert-title {
  font-weight: 800;
  margin-bottom: 6px;
}
.tm-empty {
  opacity: 0.75;
  padding: 20px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px dashed rgba(255, 255, 255, 0.14);
}
</style>
