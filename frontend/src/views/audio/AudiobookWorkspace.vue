<template>
  <section class="tm-audiobookWorkspace">
    <div class="tm-audiobookWorkspace__grid">
      <aside class="tm-audiobookWorkspace__sidebar">
        <div class="tm-panel tm-audiobookWorkspace__session">
          <div class="tm-panel__head tm-audiobookWorkspace__sessionHead">
            <div>
              <div class="tm-panel__eyebrow">Audiobook session</div>
              <h2>Studio pro audioknihu</h2>
              <p class="tm-audiobookWorkspace__sessionLead">
                Kompaktní produkční panel pro kapitoly, metadata a text před
                samotnou editací v timeline.
              </p>
            </div>

            <div class="tm-panel__actions">
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="$emit('activate-mode')"
              >
                Studio režim
              </button>
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="$emit('load-audiobook-preset')"
              >
                Audio preset
              </button>
            </div>
          </div>

          <div class="tm-audiobookWorkspace__sessionProject">
            <div class="tm-audiobookWorkspace__sessionTitleWrap">
              <span class="tm-audiobookWorkspace__sessionLabel">Projekt</span>
              <strong class="tm-audiobookWorkspace__sessionTitle">
                {{ projectTitle || safeBookMeta.title || "Bez názvu audioknihy" }}
              </strong>
            </div>

            <div class="tm-audiobookWorkspace__sessionStats">
              <div class="tm-audiobookStat">
                <span class="tm-audiobookStat__label">Kapitoly</span>
                <strong class="tm-audiobookStat__value">{{ chapters.length }}</strong>
              </div>
              <div class="tm-audiobookStat">
                <span class="tm-audiobookStat__label">Tracky</span>
                <strong class="tm-audiobookStat__value">{{ totalTracks }}</strong>
              </div>
              <div class="tm-audiobookStat">
                <span class="tm-audiobookStat__label">Klipy</span>
                <strong class="tm-audiobookStat__value">{{ totalClips }}</strong>
              </div>
              <div class="tm-audiobookStat">
                <span class="tm-audiobookStat__label">Délka</span>
                <strong class="tm-audiobookStat__value">
                  {{ projectDurationLabel || "—" }}
                </strong>
              </div>
            </div>
          </div>
        </div>

        <div class="tm-panel tm-audiobookWorkspace__bookPanel">
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">Metadata knihy</div>
              <h3>Identita projektu</h3>
            </div>

            <div class="tm-panel__actions">
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="$emit('apply-chapter-to-project')"
              >
                Propsat do projektu
              </button>
            </div>
          </div>

          <div class="tm-form tm-audiobookWorkspace__bookForm">
            <label class="tm-field">
              <span>Název knihy</span>
              <input
                :value="safeBookMeta.title"
                type="text"
                placeholder="Např. Moje první audiokniha"
                @input="updateBookMeta('title', $event.target.value)"
              />
            </label>

            <label class="tm-field">
              <span>Autor</span>
              <input
                :value="safeBookMeta.author"
                type="text"
                placeholder="Jméno autora"
                @input="updateBookMeta('author', $event.target.value)"
              />
            </label>

            <label class="tm-field">
              <span>Interpret</span>
              <input
                :value="safeBookMeta.narrator"
                type="text"
                placeholder="Hlas / interpret"
                @input="updateBookMeta('narrator', $event.target.value)"
              />
            </label>

            <label class="tm-field">
              <span>Jazyk</span>
              <input
                :value="safeBookMeta.language"
                type="text"
                placeholder="cs-CZ"
                @input="updateBookMeta('language', $event.target.value)"
              />
            </label>

            <label class="tm-field tm-field--full">
              <span>Produkční poznámka</span>
              <textarea
                :value="safeBookMeta.description"
                rows="4"
                placeholder="Tón vyprávění, režie, tempo, produkční poznámky..."
                @input="updateBookMeta('description', $event.target.value)"
              ></textarea>
            </label>
          </div>
        </div>

        <div class="tm-panel tm-audiobookWorkspace__chaptersPanel">
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">Kapitoly</div>
              <h3>Session navigator</h3>
            </div>

            <div class="tm-panel__actions">
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="$emit('add-chapter')"
              >
                + Přidat
              </button>

              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                :disabled="!activeChapter"
                @click="$emit('remove-active-chapter')"
              >
                Odebrat
              </button>
            </div>
          </div>

          <div class="tm-audiobookWorkspace__chaptersMeta">
            <span class="tm-pill">Celkem: {{ chapters.length }}</span>
            <span class="tm-pill">
              Aktivní:
              {{ activeChapter ? activeChapter.title : "—" }}
            </span>
          </div>

          <div class="tm-audiobookWorkspace__chapters">
            <button
              v-for="chapter in chapters"
              :key="chapter.id"
              class="tm-audiobookChapter"
              :class="{ 'is-active': isActiveChapter(chapter.id) }"
              type="button"
              @click="$emit('select-chapter', chapter.id)"
            >
              <div class="tm-audiobookChapter__top">
                <div class="tm-audiobookChapter__order">
                  {{ chapter.order || "?" }}
                </div>

                <div class="tm-audiobookChapter__body">
                  <div class="tm-audiobookChapter__titleRow">
                    <strong class="tm-audiobookChapter__title">
                      {{ chapter.title || "Bez názvu kapitoly" }}
                    </strong>
                    <span class="tm-audiobookChapter__status">
                      {{ chapter.status || "draft" }}
                    </span>
                  </div>

                  <div class="tm-audiobookChapter__sub">
                    {{ chapter.note || "Bez poznámky" }}
                  </div>
                </div>
              </div>
            </button>

            <div v-if="!chapters.length" class="tm-empty">
              Zatím tu nejsou žádné kapitoly.
            </div>
          </div>
        </div>
      </aside>

      <main class="tm-audiobookWorkspace__editorColumn">
        <div class="tm-panel tm-panel--editor">
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">Chapter editor</div>
              <h3>Aktivní kapitola</h3>
            </div>

            <div v-if="activeChapter" class="tm-audiobookWorkspace__editorHeadPills">
              <span class="tm-pill">{{ activeChapter.status || "draft" }}</span>
              <span class="tm-pill">{{ chapterScriptLength }} znaků</span>
            </div>
          </div>

          <template v-if="activeChapter">
            <div class="tm-audiobookWorkspace__editorShell">
              <div class="tm-audiobookWorkspace__editorMetaBar">
                <label class="tm-field tm-audiobookWorkspace__fieldTitle">
                  <span>Název kapitoly</span>
                  <input
                    :value="activeChapter.title"
                    type="text"
                    @input="updateActiveChapter('title', $event.target.value)"
                  />
                </label>

                <label class="tm-field tm-audiobookWorkspace__fieldStatus">
                  <span>Stav</span>
                  <select
                    :value="activeChapter.status || 'draft'"
                    @change="updateActiveChapter('status', $event.target.value)"
                  >
                    <option value="draft">Draft</option>
                    <option value="recording">Recording</option>
                    <option value="edited">Edited</option>
                    <option value="mastered">Mastered</option>
                    <option value="ready">Ready</option>
                  </select>
                </label>
              </div>

              <label class="tm-field tm-field--full">
                <span>Produkční poznámka ke kapitole</span>
                <input
                  :value="activeChapter.note"
                  type="text"
                  placeholder="Obsah kapitoly / interní poznámka / režie"
                  @input="updateActiveChapter('note', $event.target.value)"
                />
              </label>

              <section class="tm-audiobookWorkspace__scriptPanel">
                <div class="tm-audiobookWorkspace__scriptHead">
                  <div>
                    <div class="tm-panel__eyebrow">Script</div>
                    <h4>Naration script / režijní poznámky</h4>
                  </div>
                  <strong>{{ chapterScriptLength }} znaků</strong>
                </div>

                <label class="tm-field tm-field--full">
                  <textarea
                    :value="activeChapter.script || ''"
                    rows="18"
                    placeholder="Sem patří text kapitoly, pauzy, důrazy, výslovnost, emoce a interpretační značky..."
                    @input="updateActiveChapter('script', $event.target.value)"
                  ></textarea>
                </label>
              </section>

              <div class="tm-audiobookWorkspace__chapterActions">
                <button
                  class="tm-btn tm-btn--ghost tm-btn--sm"
                  type="button"
                  @click="$emit('apply-chapter-to-project')"
                >
                  Propsat název do projektu
                </button>

                <button
                  class="tm-btn tm-btn--ghost tm-btn--sm"
                  type="button"
                  @click="$emit('load-audiobook-preset')"
                >
                  Připravit zvukový preset
                </button>
              </div>
            </div>
          </template>

          <div v-else class="tm-empty">
            Vyber kapitolu a zobrazí se editor scriptu.
          </div>
        </div>
      </main>
    </div>
  </section>
</template>


<script setup>
import { computed } from "vue";

const props = defineProps({
  bookMeta: {
    type: Object,
    default: () => ({}),
  },
  chapters: {
    type: Array,
    default: () => [],
  },
  activeChapterId: {
    type: String,
    default: "",
  },
  projectTitle: {
    type: String,
    default: "",
  },
  totalTracks: {
    type: Number,
    default: 0,
  },
  totalClips: {
    type: Number,
    default: 0,
  },
  projectDurationLabel: {
    type: String,
    default: "—",
  },
});

const emit = defineEmits([
  "update-book-meta",
  "select-chapter",
  "add-chapter",
  "remove-active-chapter",
  "activate-mode",
  "apply-chapter-to-project",
  "load-audiobook-preset",
  "update-active-chapter",
]);

const safeBookMeta = computed(() => ({
  title: String(props.bookMeta?.title || ""),
  author: String(props.bookMeta?.author || ""),
  narrator: String(props.bookMeta?.narrator || ""),
  language: String(props.bookMeta?.language || "cs-CZ"),
  description: String(props.bookMeta?.description || ""),
  coverUrl: String(props.bookMeta?.coverUrl || ""),
}));

const activeChapter = computed(() => {
  return (
    props.chapters.find(
      (chapter) =>
        String(chapter?.id || "") === String(props.activeChapterId || ""),
    ) || null
  );
});

const chapterScriptLength = computed(() => {
  return String(activeChapter.value?.script || "").length;
});

function updateBookMeta(key, value) {
  emit("update-book-meta", key, value);
}

function updateActiveChapter(key, value) {
  if (!activeChapter.value) return;
  emit("update-active-chapter", activeChapter.value.id, key, value);
}

function isActiveChapter(chapterId) {
  return String(chapterId || "") === String(props.activeChapterId || "");
}
</script>

<style scoped>
.tm-audiobookWorkspace {
  display: block;
}

.tm-audiobookWorkspace__grid {
  display: grid;
  grid-template-columns: minmax(320px, 420px) minmax(0, 1fr);
  gap: 18px;
  margin-bottom: 18px;
  align-items: start;
}
.tm-audiobookWorkspace__sidebar,
.tm-audiobookWorkspace__editorColumn {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.tm-audiobookWorkspace__session,
.tm-audiobookWorkspace__bookPanel,
.tm-audiobookWorkspace__chaptersPanel,
.tm-panel--editor {
  overflow: hidden;
}

.tm-audiobookWorkspace__sessionHead {
  align-items: flex-start;
}

.tm-audiobookWorkspace__sessionLead {
  margin: 8px 0 0;
  color: #93a4c5;
  line-height: 1.55;
  max-width: 680px;
}

.tm-audiobookWorkspace__sessionProject {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 14px;
}

.tm-audiobookWorkspace__sessionTitleWrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 18px;
  border-radius: 22px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background:
    linear-gradient(180deg, rgba(124, 92, 255, 0.14), rgba(15, 23, 42, 0.16)),
    rgba(15, 23, 42, 0.72);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
}
.tm-audiobookWorkspace__sessionLabel {
  font-size: 11px;
  color: #93a4c5;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.tm-audiobookWorkspace__sessionTitle {
  color: #eef2ff;
  font-size: 20px;
  line-height: 1.2;
  font-weight: 900;
}

.tm-audiobookWorkspace__sessionStats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.tm-audiobookStat {
  border-radius: 18px;
  padding: 14px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.035), rgba(255, 255, 255, 0)),
    rgba(15, 23, 42, 0.62);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tm-audiobookStat__label {
  font-size: 11px;
  color: #93a4c5;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.tm-audiobookStat__value {
  font-size: 14px;
  font-weight: 800;
  color: #eef2ff;
}

.tm-audiobookWorkspace__bookForm {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.tm-field--full {
  grid-column: 1 / -1;
}

.tm-field textarea {
  width: 100%;
  min-height: 140px;
  border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(15, 23, 42, 0.82);
  color: #eef2ff;
  padding: 12px 14px;
  resize: vertical;
  outline: none;
}
.tm-field textarea::placeholder {
  color: #7f8ea8;
}

.tm-audiobookWorkspace__chaptersMeta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 4px;
}

.tm-audiobookWorkspace__chapters {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 14px;
}

.tm-audiobookChapter {
  width: 100%;
  text-align: left;
  border-radius: 20px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.03), rgba(255, 255, 255, 0)),
    rgba(15, 23, 42, 0.74);
  color: #eef2ff;
  padding: 15px;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}
.tm-audiobookChapter:hover {
  transform: translateY(-1px);
  border-color: rgba(124, 92, 255, 0.35);
  box-shadow: 0 10px 24px rgba(2, 6, 23, 0.18);
}
.tm-audiobookChapter.is-active {
  box-shadow:
    inset 0 0 0 2px rgba(124, 92, 255, 0.35),
    0 12px 28px rgba(2, 6, 23, 0.18);
  border-color: rgba(124, 92, 255, 0.35);
}
.tm-audiobookChapter__top {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.tm-audiobookChapter__order {
  width: 36px;
  min-width: 36px;
  height: 36px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-weight: 900;
  font-size: 13px;
  background: rgba(124, 92, 255, 0.18);
  color: #d8ccff;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}
.tm-audiobookChapter__body {
  min-width: 0;
  flex: 1;
}

.tm-audiobookChapter__titleRow {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: space-between;
}

.tm-audiobookChapter__title {
  display: block;
  font-size: 15px;
  font-weight: 800;
  min-width: 0;
}

.tm-audiobookChapter__status {
  flex-shrink: 0;
  border-radius: 999px;
  padding: 5px 9px;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #d8ccff;
  background: rgba(124, 92, 255, 0.18);
  border: 1px solid rgba(124, 92, 255, 0.18);
}
.tm-audiobookChapter__sub {
  margin-top: 4px;
  font-size: 12px;
  color: #93a4c5;
  line-height: 1.45;
}

.tm-audiobookWorkspace__editorHeadPills {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tm-audiobookWorkspace__editorShell {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tm-audiobookWorkspace__editorMetaBar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 200px;
  gap: 12px;
}

.tm-audiobookWorkspace__fieldTitle,
.tm-audiobookWorkspace__fieldStatus {
  margin: 0;
}

.tm-audiobookWorkspace__scriptPanel {
  border-radius: 24px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background:
    radial-gradient(circle at top left, rgba(56, 189, 248, 0.1), transparent 40%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.035), rgba(255, 255, 255, 0)),
    rgba(15, 23, 42, 0.62);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
  padding: 18px;
}
.tm-audiobookWorkspace__scriptHead {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.tm-audiobookWorkspace__scriptHead h4 {
  margin: 6px 0 0;
  color: #eef2ff;
  font-size: 18px;
  line-height: 1.25;
}

.tm-audiobookWorkspace__scriptHead strong {
  color: #d8ccff;
  font-size: 13px;
  white-space: nowrap;
}

.tm-audiobookWorkspace__scriptPanel .tm-field {
  display: flex;
  flex: 1;
  margin: 0;
}

.tm-audiobookWorkspace__scriptPanel textarea {
  min-height: 420px;
  height: 100%;
  font-size: 14px;
  line-height: 1.72;
}

.tm-audiobookWorkspace__chapterActions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
  margin-top: 2px;
}
@media (max-width: 1180px) {
  .tm-audiobookWorkspace__grid {
    grid-template-columns: 1fr;
  }

  .tm-audiobookWorkspace__bookForm {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .tm-audiobookWorkspace__editorMetaBar {
    grid-template-columns: 1fr;
  }

  .tm-audiobookWorkspace__scriptHead {
    flex-direction: column;
  }

  .tm-audiobookWorkspace__chapterActions {
    justify-content: stretch;
  }

  .tm-audiobookWorkspace__chapterActions .tm-btn {
    width: 100%;
  }
}

@media (max-width: 640px) {
  .tm-audiobookWorkspace__sessionStats {
    grid-template-columns: 1fr;
  }

  .tm-audiobookChapter__titleRow {
    flex-direction: column;
    align-items: flex-start;
  }
}
/* TM_AUDIOBOOK_WORKSPACE_CARDS_VISUAL_V2 */
.tm-audiobookStat {
  position: relative;
  overflow: hidden;
  border-radius: 22px;
  padding: 16px 16px 15px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.018)),
    linear-gradient(135deg, rgba(16, 24, 48, 0.96), rgba(8, 14, 30, 0.96));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 16px 34px rgba(2, 6, 23, 0.22);
}
.tm-audiobookStat::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  background: linear-gradient(
    135deg,
    rgba(124, 92, 255, 0.14),
    rgba(96, 165, 250, 0.05) 58%,
    rgba(255,255,255,0.02)
  );
}
.tm-audiobookStat > * {
  position: relative;
  z-index: 1;
}

.tm-field input,
.tm-field select,
.tm-field textarea {
  width: 100%;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.055), rgba(255, 255, 255, 0.02)),
    rgba(11, 18, 36, 0.94);
  color: #eef2ff;
  padding: 13px 14px;
  outline: none;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.04);
  transition: border-color 140ms ease, box-shadow 140ms ease, background 140ms ease;
}
.tm-field textarea {
  min-height: 140px;
  resize: vertical;
}
.tm-field input:hover,
.tm-field select:hover,
.tm-field textarea:hover {
  border-color: rgba(124, 92, 255, 0.22);
}
.tm-field input:focus,
.tm-field select:focus,
.tm-field textarea:focus {
  border-color: rgba(124, 92, 255, 0.38);
  box-shadow: 0 0 0 3px rgba(124, 92, 255, 0.12);
}
.tm-field span {
  display: inline-block;
  margin-bottom: 7px;
  color: #c9d5ee;
  font-size: 12px;
  font-weight: 700;
}

.tm-audiobookChapter {
  position: relative;
  overflow: hidden;
  width: 100%;
  text-align: left;
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.018)),
    linear-gradient(135deg, rgba(18, 26, 50, 0.96), rgba(8, 15, 31, 0.96));
  color: #eef2ff;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.05),
    0 16px 32px rgba(2, 6, 23, 0.22);
  transition: transform 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}
.tm-audiobookChapter::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  background: linear-gradient(
    135deg,
    rgba(124, 92, 255, 0.16),
    rgba(96, 165, 250, 0.05) 58%,
    rgba(255,255,255,0.02)
  );
}
.tm-audiobookChapter > * {
  position: relative;
  z-index: 1;
}
.tm-audiobookChapter:hover {
  transform: translateY(-2px);
  border-color: rgba(124, 92, 255, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.06),
    0 20px 38px rgba(2, 6, 23, 0.28);
}
.tm-audiobookChapter.is-active {
  border-color: rgba(124, 92, 255, 0.42);
  box-shadow:
    inset 0 0 0 1px rgba(124, 92, 255, 0.22),
    0 22px 42px rgba(2, 6, 23, 0.32),
    0 0 0 1px rgba(124, 92, 255, 0.12);
}

.tm-audiobookWorkspace__scriptPanel {
  margin-top: 8px;
  padding: 18px;
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.018)),
    linear-gradient(135deg, rgba(18, 26, 50, 0.96), rgba(8, 15, 31, 0.96));
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.05),
    0 18px 38px rgba(2, 6, 23, 0.24);
}
</style>

