<template>
  <section class="tm-card tm-card--inner tm-mediaPanel">
    <div class="tm-card__title">{{ title }}</div>

    <input
      :id="inputId"
      ref="fileInput"
      class="tm-mediaPanel__input"
      type="file"
      accept="image/*"
      @change="onPickFile"
    />

    <template v-if="kind === 'cover'">
      <div class="tm-mediaPanel__hero" :class="{ 'is-empty': !coverImage }">
        <div
          v-if="coverImage"
          class="tm-mediaPanel__preview tm-mediaPanel__preview--cover"
          :style="{ backgroundImage: 'url(' + coverImage + ')' }"
        ></div>
        <div v-else class="tm-mediaPanel__placeholder">
          Obálka zatím není nahraná
        </div>
      </div>

      <div class="tm-inlineActions" data-tm="TM_EBOOK_COVER_UPLOAD_SPLIT_V2">
        <button class="tm-btn tm-btn--primary tm-btn--sm" type="button" @click="triggerPick">
          Nahrát obálku z PC
        </button>
        <button
          v-if="coverImage"
          class="tm-btn tm-btn--ghost tm-btn--sm"
          type="button"
          @click="$emit('remove', 'cover')"
        >
          Odebrat obálku
        </button>
      </div>

      <div class="tm-note" style="margin:8px 0 0">
        Nahraná fotka se použije přímo pro obálku knihy.
      </div>
    </template>

    <template v-else-if="kind === 'image'">
      <div class="tm-mediaPanel__hero" :class="{ 'is-empty': !page?.imageUrl }">
        <div
          v-if="page?.imageUrl"
          class="tm-mediaPanel__preview"
          :style="{ backgroundImage: 'url(' + page.imageUrl + ')' }"
        ></div>
        <div v-else class="tm-mediaPanel__placeholder">
          Obrázek stránky zatím není nahraný
        </div>
      </div>

      <div class="tm-inlineActions" data-tm="TM_EBOOK_IMAGE_UPLOAD_SPLIT_V2">
        <button class="tm-btn tm-btn--primary tm-btn--sm" type="button" @click="triggerPick">
          Nahrát obrázek z PC
        </button>
        <button
          v-if="page?.imageUrl"
          class="tm-btn tm-btn--ghost tm-btn--sm"
          type="button"
          @click="$emit('remove', 'image')"
        >
          Odebrat obrázek
        </button>
      </div>

      <label class="tm-field">
        <span>Popisek</span>
        <textarea
          :value="page?.text || ''"
          rows="5"
          @input="$emit('update:text', $event.target.value)"
        ></textarea>
      </label>
    </template>

    <template v-else-if="kind === 'gallery'">
      <div class="tm-inlineActions" data-tm="TM_EBOOK_IMAGE_UPLOAD_SPLIT_V2">
        <button class="tm-btn tm-btn--primary tm-btn--sm" type="button" @click="triggerPick">
          Přidat obrázek z PC
        </button>
        <button
          v-if="galleryImages.length"
          class="tm-btn tm-btn--ghost tm-btn--sm"
          type="button"
          @click="$emit('remove', 'gallery')"
        >
          Odebrat vybraný slot
        </button>
      </div>

      <div
        v-if="galleryImages.length"
        class="tm-mediaPanel__gallery"
      >
        <button
          v-for="(img, idx) in galleryImages"
          :key="idx"
          type="button"
          class="tm-mediaPanel__slot"
          :class="{ 'is-active': Number(selectedGalleryImageIndex) === idx }"
          @click="$emit('select-gallery-index', idx)"
        >
          <div
            class="tm-mediaPanel__slotPreview"
            :style="{ backgroundImage: img ? 'url(' + img + ')' : 'none' }"
          >
            <span v-if="!img" class="tm-mediaPanel__slotPlaceholder">Prázdný slot</span>
          </div>
          <div class="tm-mediaPanel__slotLabel">Slot {{ idx + 1 }}</div>
        </button>
      </div>

      <div v-else class="tm-mediaPanel__hero is-empty">
        <div class="tm-mediaPanel__placeholder">
          Galerie zatím neobsahuje žádné obrázky
        </div>
      </div>

      <div class="tm-note" style="margin:0 0 10px">
        Vybraný slot galerie: {{ Number(selectedGalleryImageIndex || 0) + 1 }}
      </div>
    </template>

    <template v-else-if="kind === 'author'">
      <div class="tm-mediaPanel__hero tm-mediaPanel__hero--author" :class="{ 'is-empty': !page?.avatarUrl }">
        <div
          v-if="page?.avatarUrl"
          class="tm-mediaPanel__preview tm-mediaPanel__preview--avatar"
          :style="{ backgroundImage: 'url(' + page.avatarUrl + ')' }"
        ></div>
        <div v-else class="tm-mediaPanel__placeholder">
          Profilová fotka autora zatím není nahraná
        </div>
      </div>

      <div class="tm-inlineActions" data-tm="TM_EBOOK_IMAGE_UPLOAD_SPLIT_V2">
        <button class="tm-btn tm-btn--primary tm-btn--sm" type="button" @click="triggerPick">
          Nahrát profilovou fotku z PC
        </button>
        <button
          v-if="page?.avatarUrl"
          class="tm-btn tm-btn--ghost tm-btn--sm"
          type="button"
          @click="$emit('remove', 'author')"
        >
          Odebrat fotku
        </button>
      </div>

      <label class="tm-field">
        <span>Bio</span>
        <textarea
          :value="page?.bio || ''"
          rows="8"
          @input="$emit('update:bio', $event.target.value)"
        ></textarea>
      </label>
    </template>
  </section>
</template>

<script setup>
import { computed, ref } from "vue";

const props = defineProps({
  kind: { type: String, default: "" },
  title: { type: String, default: "Média" },
  page: { type: Object, default: null },
  coverImage: { type: String, default: "" },
  selectedGalleryImageIndex: { type: Number, default: 0 },
  galleryImages: { type: Array, default: () => [] },
});

const emit = defineEmits([
  "pick",
  "remove",
  "select-gallery-index",
  "update:text",
  "update:bio",
]);

const fileInput = ref(null);
const inputId = computed(() => `tm-media-panel-input-${String(props.kind || "default")}`);

function triggerPick() {
  try {
    if (fileInput.value) fileInput.value.value = "";
  } catch (_e) {}
  fileInput.value?.click?.();
}

function onPickFile(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result || "");
    if (!dataUrl) return;
    emit("pick", {
      kind: String(props.kind || ""),
      file,
      dataUrl,
      galleryIndex: Number(props.selectedGalleryImageIndex || 0),
    });
    try {
      event.target.value = "";
    } catch (_e) {}
  };
  reader.readAsDataURL(file);
}
</script>

<style scoped>
.tm-mediaPanel__input {
  position: absolute;
  left: -99999px;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.tm-mediaPanel__hero {
  margin: 0 0 12px;
  border: 1px solid rgba(255,255,255,.10);
  border-radius: 16px;
  background: rgba(255,255,255,.03);
  overflow: hidden;
  min-height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tm-mediaPanel__hero--author {
  min-height: 160px;
}

.tm-mediaPanel__hero.is-empty {
  border-style: dashed;
}

.tm-mediaPanel__preview {
  width: 100%;
  min-height: 220px;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.tm-mediaPanel__preview--cover {
  min-height: 240px;
}

.tm-mediaPanel__preview--avatar {
  min-height: 180px;
  background-size: contain;
  background-color: rgba(255,255,255,.03);
}

.tm-mediaPanel__placeholder {
  padding: 18px;
  text-align: center;
  color: rgba(255,255,255,.72);
  font-size: 13px;
}

.tm-mediaPanel__gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 10px;
  margin: 10px 0 14px;
}

.tm-mediaPanel__slot {
  border: 1px solid rgba(255,255,255,.12);
  background: rgba(255,255,255,.03);
  border-radius: 14px;
  padding: 6px;
  cursor: pointer;
}

.tm-mediaPanel__slot.is-active {
  border: 2px solid #6d5dfc;
}

.tm-mediaPanel__slotPreview {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 10px;
  background: center / cover no-repeat #111827;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tm-mediaPanel__slotPlaceholder {
  color: rgba(255,255,255,.65);
  font-size: 11px;
  text-align: center;
  padding: 6px;
}

.tm-mediaPanel__slotLabel {
  margin-top: 6px;
  font-size: 11px;
}
</style>
