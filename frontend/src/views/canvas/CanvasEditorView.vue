<template>
  <div class="tm-canvasEditor" @keydown="onKeydown" tabindex="0">
    <input
      ref="imageFileInput"
      type="file"
      accept="image/*"
      class="tm-hiddenInput"
      @change="onImageFilePicked"
    />
    <input
      ref="assetFileInput"
      type="file"
      multiple
      class="tm-hiddenInput"
      @change="onAssetFilesPicked"
    />

    <header class="tm-topbar">
      <div class="tm-brandBlock">
        <div class="tm-brandMark">T</div>
        <div class="tm-brandText">
          <span>Trezzo Canvas Studio</span>
          <input
            v-model="title"
            class="tm-titleInput"
            type="text"
            placeholder="Bez názvu"
            @input="markDirty"
          />
        </div>
      </div>

      <div class="tm-contextBar">
        <button class="tm-contextBtn" type="button" @click="undo" :disabled="!canUndo">↶</button>
        <button class="tm-contextBtn" type="button" @click="redo" :disabled="!canRedo">↷</button>

        <span class="tm-divider"></span>

        <button class="tm-contextBtn" type="button" @click="zoomOut">−</button>
        <button class="tm-zoomBadge" type="button" @click="zoomReset">{{ Math.round(zoom * 100) }}%</button>
        <button class="tm-contextBtn" type="button" @click="zoomIn">+</button>

        <span class="tm-divider"></span>

        <button class="tm-contextBtn" type="button" @click="centerStage">Centrovat</button>
        <button class="tm-contextBtn" type="button" @click="fitStage">Fit</button>
      </div>

      <div class="tm-topActions">
        <span class="tm-saveState">{{ saving ? "Ukládám…" : dirty ? "Neuloženo" : "Uloženo" }}</span>
        <button class="tm-shareBtn" type="button" @click="saveNow" :disabled="busy || saving">
          Uložit
        </button>
      </div>
    </header>

    <main class="tm-studioGrid" :class="{ toolsOpen: mobileToolsOpen }">
      <nav class="tm-appRail" aria-label="Canvas modules">
        <!-- TM_CANVAS_MOBILE_DROPDOWN_V16 -->
        <button class="tm-mobileToolsToggle" type="button" @click="toggleMobileTools">
          <span>⚡</span><b>{{ mobileToolsOpen ? "Zavřít" : "Funkce" }}</b>
        </button>
          <!-- TM_CANVAS_MOBILE_SAVE_PUBLISH_V17 -->
          <button class="tm-mobileActionBtn tm-mobileActionBtn--save" type="button" @click="saveNow" :disabled="busy || saving">
            <span>💾</span><b>Uložit</b>
          </button>
          <button class="tm-mobileActionBtn tm-mobileActionBtn--publish" type="button" @click="publishCanvasProject" :disabled="busy || saving">
            <span>🚀</span><b>Publikovat</b>
          </button>
          <!-- /TM_CANVAS_MOBILE_SAVE_PUBLISH_V17 -->
        <button class="tm-railItem" :class="{ active: leftTab === 'insert' }" type="button" @click="setMobileTab('insert')">
          <span>✦</span><b>Vložit</b>
        </button>
        <button class="tm-railItem" :class="{ active: leftTab === 'templates' }" type="button" @click="setMobileTab('templates')">
          <span>▦</span><b>Šablony</b>
        </button>
        <button class="tm-railItem" :class="{ active: leftTab === 'blocks' }" type="button" @click="setMobileTab('blocks')">
          <span>⬚</span><b>Bloky</b>
        </button>
        <button class="tm-railItem" :class="{ active: leftTab === 'assets' }" type="button" @click="setMobileTab('assets')">
          <span>☁</span><b>Soubory</b>
        </button>
        <button class="tm-railItem" :class="{ active: leftTab === 'text' }" type="button" @click="setMobileTab('insert')">
          <span>T</span><b>Text</b>
        </button>
        <button class="tm-railItem" :class="{ active: leftTab === 'pages' }" type="button" @click="setMobileTab('pages')">
          <span>▤</span><b>Stránky</b>
        </button>
        <button class="tm-railItem" :class="{ active: leftTab === 'document' }" type="button" @click="setMobileTab('document')">
          <span>⚙</span><b>Dokument</b>
        </button>
      </nav>

      <aside class="tm-contentPanel">
        <div class="tm-panelHead">
          <div>
            <p>{{ leftTab === "insert" ? "Prvky" : leftTab === "templates" ? "Šablony" : leftTab === "blocks" ? "Bloky" : leftTab === "assets" ? "Soubory" : leftTab === "pages" ? "Stránky" : "Dokument" }}</p>
            <small>{{ nodesCount }} prvků · {{ meta.w }}×{{ meta.h }}</small>
          </div>
        </div>

        <section v-if="leftTab === 'insert'" class="tm-panelScroll">
          <div class="tm-searchBox">Hledat prvky, fotky, tvary…</div>

          <div class="tm-panelSection">
            <h3>Nástroje</h3>
            <button class="tm-toolRow" :class="{ active: tool === 'select' }" type="button" @click="tool = 'select'">
              <span>↖</span><b>Select</b><small>Výběr a přesun</small>
            </button>
            <button class="tm-toolRow" :class="{ active: tool === 'pan' }" type="button" @click="tool = 'pan'">
              <span>✋</span><b>Pan</b><small>Pohyb po ploše</small>
            </button>
          </div>

          <div class="tm-panelSection">
            <h3>Vložit</h3>
            <button class="tm-createCard" type="button" @click="addText">
              <span>T</span><b>Nadpis / text</b><small>Přidat textové pole</small>
            </button>
            <button class="tm-createCard" type="button" @click="addRect">
              <span>▭</span><b>Tvar</b><small>Obdélník / karta / pozadí</small>
            </button>
            <button class="tm-createCard" type="button" @click="addImageByUrl">
              <span>🖼</span><b>Obrázek z URL</b><small>Vložit externí obrázek</small>
            </button>
            <button class="tm-createCard" type="button" @click="addImageFromDevice">
              <span>📁</span><b>Ze zařízení</b><small>Nahrát obrázek</small>
            </button>
          </div>

          <div class="tm-switchGrid">
            <label><input type="checkbox" v-model="showGrid" /> Grid</label>
            <label><input type="checkbox" v-model="snapToGrid" /> Snap</label>
          </div>
        </section>

        <section v-else-if="leftTab === 'blocks'" class="tm-panelScroll">
          <div class="tm-panelSection">
            <h3>Rychlé bloky</h3>
            <button v-for="item in blockPresets" :key="item.id" class="tm-createCard" type="button" @click="insertBlockPreset(item.id)">
              <span>⬚</span><b>{{ item.title }}</b><small>{{ item.desc }}</small>
            </button>
          </div>
        </section>

        <section v-else-if="leftTab === 'templates'" class="tm-panelScroll">
          <div class="tm-panelSection">
            <h3>Design šablony</h3>
            <button v-for="item in templatePresets" :key="item.id" class="tm-templateCard" type="button" @click="applyTemplatePreset(item.id)">
              <i></i><b>{{ item.title }}</b><small>{{ item.desc }}</small>
            </button>
          </div>
        </section>

        <section v-else-if="leftTab === 'assets'" class="tm-panelScroll">
          <button class="tm-uploadDrop" type="button" @click="openAssetPicker">
            <span>☁</span>
            <b>Nahrát soubory</b>
            <small>Obrázky, PDF, ZIP, video, audio</small>
          </button>

          <div v-if="!libraryItems.length" class="tm-emptyBox">
            Knihovna je zatím prázdná.
          </div>

          <button v-for="item in libraryItems" :key="item.id" class="tm-createCard" type="button" @click="insertAssetToCanvas(item)">
            <span>📦</span><b>{{ item.name }}</b><small>{{ item.kind }} · {{ item.sizeLabel }}</small>
          </button>
        </section>

        <section v-else-if="leftTab === 'pages'" class="tm-panelScroll">
          <div class="tm-pageActions">
            <button type="button" @click="addPage">+ Přidat</button>
            <button type="button" @click="duplicatePage" :disabled="!activePage">Duplikovat</button>
            <button type="button" @click="removePage" :disabled="pages.length <= 1">Smazat</button>
          </div>

          <button v-for="page in pages" :key="page.id" class="tm-pageTile" :class="{ active: String(activePageId) === String(page.id) }" type="button" @click="selectPage(page.id)">
            <span></span>
            <b>{{ page.name }}</b>
            <small>{{ page.nodes.length }} prvků</small>
          </button>
        </section>

        <section v-else class="tm-panelScroll">
          <div class="tm-panelSection">
            <h3>Velikost dokumentu</h3>
            <button v-for="item in docPresets" :key="item.id" class="tm-createCard" type="button" @click="applyDocPreset(item)">
              <span>▣</span><b>{{ item.title }} · {{ item.w }}×{{ item.h }}</b><small>{{ item.desc }}</small>
            </button>
          </div>
        </section>
      </aside>

      <section class="tm-stageShell">
        <div class="tm-stageTop">
          <div class="tm-stageInfo">
            <span>{{ tool }}</span>
            <span>{{ selectedNode ? selectedNode.type : "Nic nevybráno" }}</span>
            <span>{{ meta.w }}×{{ meta.h }}</span>
          </div>

          <div class="tm-exportGroup">
            <button type="button" @click="downloadExport('json')">JSON</button>
            <button type="button" @click="downloadExport('svg')">SVG</button>
            <button type="button" @click="downloadExport('html')">HTML</button>
            <button type="button" @click="downloadPng">PNG</button>
          </div>
        </div>

        <div class="tm-stageViewport" ref="outerEl" @mousedown="onOuterDown">
          <div
            ref="stageEl"
            class="tm-stage"
            :class="{ grid: showGrid }"
            :style="stageStyle"
            @mousedown="onStageDown"
            @mousemove="onStageMove"
            @mouseup="onStageUp"
            @mouseleave="onStageUp"
          >
            <div
              class="tm-artboard"
              :style="artboardStyle"
              @mousedown.stop="onArtboardDown"
              @dblclick.stop="onArtboardDblClick"
            >
              <div v-if="!nodes.length" class="tm-startCard">
                <span>Začni tvořit</span>
                <h2>Prázdné plátno</h2>
                <p>Vlož text, obrázek, tvar nebo šablonu.</p>
                <div>
                  <button type="button" @mousedown.stop @click.stop="addText">Text</button>
                  <button type="button" @mousedown.stop @click.stop="addRect">Tvar</button>
                  <button type="button" @mousedown.stop @click.stop="addImageFromDevice">Obrázek</button>
                </div>
              </div>

              <div
                v-for="n in nodes"
                :key="n.id"
                class="tm-node"
                :class="{ selected: selectedId === n.id }"
                :style="nodeStyle(n)"
                @mousedown.stop="onNodeDown(n, $event)"
              >
                <template v-if="n.type === 'text'">
                  <div
                    class="tm-nodeText"
                    :class="{ editing: editingTextId === n.id }"
                    :style="{ fontSize: (n.props?.fontSize || 28) + 'px', fontWeight: n.props?.fontWeight || 800 }"
                    @dblclick.stop="onNodeTextDblClick(n)"
                  >
                    <textarea
                      v-if="editingTextId === n.id"
                      class="tm-nodeTextEditor"
                      v-model="editingTextValue"
                      @mousedown.stop
                      @click.stop
                      @dblclick.stop
                      @blur="saveInlineTextEdit"
                      @keydown="onInlineTextEditKeydown"
                    ></textarea>
                    <template v-else>{{ n.props?.text || "Text" }}</template>
                  </div>
                </template>

                <template v-else-if="n.type === 'rect'">
                  <div
                    class="tm-nodeRect"
                    :style="{
                      background: n.props?.fill || 'rgba(255,255,255,.10)',
                      borderColor: n.props?.stroke || 'rgba(255,255,255,.22)',
                      borderWidth: (n.props?.strokeWidth ?? 1) + 'px',
                      borderStyle: 'solid',
                      borderRadius: (n.props?.radius ?? 18) + 'px'
                    }"
                  ></div>
                </template>

                <template v-else-if="n.type === 'image'">
                  <img
                    class="tm-nodeImage"
                    :src="n.props?.src || ''"
                    :alt="n.props?.alt || 'Image'"
                    draggable="false"
                    :style="{ borderRadius: (n.props?.radius ?? 18) + 'px', objectFit: n.props?.fit || 'cover' }"
                  />
                </template>

                <div v-if="selectedId === n.id" class="tm-handles">
                  <button class="tm-handle tm-handle--tl" type="button" @mousedown.stop="onResizeHandleDown(n, 'tl', $event)"></button>
                  <button class="tm-handle tm-handle--tr" type="button" @mousedown.stop="onResizeHandleDown(n, 'tr', $event)"></button>
                  <button class="tm-handle tm-handle--bl" type="button" @mousedown.stop="onResizeHandleDown(n, 'bl', $event)"></button>
                  <button class="tm-handle tm-handle--br" type="button" @mousedown.stop="onResizeHandleDown(n, 'br', $event)"></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <aside class="tm-inspector">
        <div class="tm-panelHead">
          <div>
            <p>Inspector</p>
            <small>{{ selectedNode ? "Vybraný prvek" : "Dokument" }}</small>
          </div>
        </div>

        <section class="tm-inspectorSection" v-if="selectedNode">
          <div class="tm-fieldGrid">
            <label>X <input type="number" v-model.number="selectedNodeProxy.x" @input="applySelectedPatch" /></label>
            <label>Y <input type="number" v-model.number="selectedNodeProxy.y" @input="applySelectedPatch" /></label>
            <label>Šířka <input type="number" v-model.number="selectedNodeProxy.w" @input="applySelectedPatch" /></label>
            <label>Výška <input type="number" v-model.number="selectedNodeProxy.h" @input="applySelectedPatch" /></label>
          </div>

          <!-- TM_CANVAS_INSPECTOR_V11 -->
          <template v-if="selectedNode.type === 'text'">
            <label class="tm-wideField">Text <textarea v-model="selectedNodeProxy.text" @input="applySelectedPatch"></textarea></label>
            <div class="tm-fieldGrid">
              <label>Velikost <input type="number" v-model.number="selectedNodeProxy.fontSize" @input="applySelectedPatch" /></label>
              <label>Váha <input type="number" v-model.number="selectedNodeProxy.fontWeight" @input="applySelectedPatch" /></label>
            </div>
          </template>

          <template v-if="selectedNode.type === 'rect'">
            <div class="tm-fieldGrid">
              <label>Výplň <input type="text" v-model="selectedNodeProxy.fill" @input="applySelectedPatch" /></label>
              <label>Okraj <input type="text" v-model="selectedNodeProxy.stroke" @input="applySelectedPatch" /></label>
              <label>Tloušťka <input type="number" v-model.number="selectedNodeProxy.strokeWidth" @input="applySelectedPatch" /></label>
              <label>Radius <input type="number" v-model.number="selectedNodeProxy.radius" @input="applySelectedPatch" /></label>
            </div>
          </template>

          <template v-if="selectedNode.type === 'image'">
            <label class="tm-wideField">URL obrázku <textarea v-model="selectedNodeProxy.src" @input="applySelectedPatch"></textarea></label>
            <div class="tm-fieldGrid">
              <label>Alt <input type="text" v-model="selectedNodeProxy.alt" @input="applySelectedPatch" /></label>
              <label>Fit
                <select v-model="selectedNodeProxy.fit" @change="applySelectedPatch">
                  <option value="cover">cover</option>
                  <option value="contain">contain</option>
                  <option value="fill">fill</option>
                </select>
              </label>
              <label>Radius <input type="number" v-model.number="selectedNodeProxy.radius" @input="applySelectedPatch" /></label>
            </div>
          </template>

          <div class="tm-actionGrid">
            <button type="button" @click="duplicateSelected">Duplikovat</button>
            <button type="button" @click="removeSelected">Smazat</button>
            <button type="button" @click="bringToFront">Na vrch</button>
            <button type="button" @click="sendToBack">Na spodek</button>
          </div>
          <!-- /TM_CANVAS_INSPECTOR_V11 -->
        </section>

        <section class="tm-inspectorSection" v-else>
          <div class="tm-fieldGrid">
            <label>Šířka <input type="number" v-model.number="meta.w" @input="markDirty" /></label>
            <label>Výška <input type="number" v-model.number="meta.h" @input="markDirty" /></label>
          </div>
          <div class="tm-actionGrid">
            <button type="button" @click="centerStage">Centrovat</button>
            <button type="button" @click="fitStage">Fit</button>
          </div>
        </section>

        <section class="tm-inspectorSection">
          <h3>Vrstvy</h3>
          <button v-for="layer in layers" :key="layer.id" class="tm-layerRow" :class="{ active: selectedId === layer.id }" type="button" @click="selectLayer(layer.id)">
            <span>{{ layer.icon }}</span>
            <b>{{ layer.title }}</b>
          </button>
        </section>
      </aside>
    </main>

    <div v-if="debugMode && exportOpen" class="tm-modal">
      <div class="tm-modal__backdrop" @click="exportOpen = false"></div>
      <div class="tm-modal__panel">
        <div class="tm-modal__title">Export JSON</div>
        <textarea class="tm-modal__ta" readonly :value="prettyDoc"></textarea>
        <div class="tm-modal__actions">
          <button class="tm-btn" type="button" @click="copyExport">Kopírovat</button>
          <button class="tm-btn tm-btn--primary" type="button" @click="exportOpen = false">Zavřít</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * TM_CANVAS_EDITOR_FULL_V1
 * CanvasEditorView.vue – full editor v1:
 * - load CanvasAPI.getById(id)
 * - autosave CanvasAPI.patch(id, { title, doc, meta })
 * - nodes (text/rect), select + drag move, inspector, undo/redo, zoom
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from "vue";
import { useRoute, useRouter } from "vue-router";
import CanvasAPI from "@/api/canvasApi";
import {
  createCanvasTextElement,
  createCanvasRectElement,
  createCanvasImageElement,
  cloneCanvasElement,
} from "@/lib/canvas/canvasElementFactory.js"; // TM_CANVAS_ELEMENT_FACTORY_WIRE_V1
import {
  createCanvasHistoryManager,
  createCanvasSnapshot,
} from "@/lib/canvas/canvasHistoryManager.js"; // TM_CANVAS_HISTORY_MANAGER_WIRE_V3
import {
  clearCanvasSelection,
  reduceCanvasSelectionClick,
  selectSingleCanvasElement,
} from "@/lib/canvas/canvasSelectionEngine.js"; // TM_CANVAS_SELECTION_TRANSFORM_ENGINES_WIRE_V2
import {
  clampCanvasNumber,
  fitCanvasViewport,
  moveCanvasElement,
  resizeCanvasElement,
  screenPointToCanvasPoint,
  snapCanvasValue,
} from "@/lib/canvas/canvasTransformEngine.js"; // TM_CANVAS_SELECTION_TRANSFORM_ENGINES_WIRE_V2
import {
  createCanvasExportByFormat,
  downloadCanvasExport,
  downloadCanvasPngExport,
} from "@/lib/canvas/canvasExportEngine.js";

const route = useRoute();
const router = useRouter();
const id = String(route.params.id || "");
const isDemoProject = computed(() => String(route.params.id || "") === "demo");

const shellEl = ref(null);
const outerEl = ref(null);
const stageEl = ref(null);

const busy = ref(false);
const err = ref("");
const saving = ref(false);
const dirty = ref(false);

const title = ref("Loading…");
const meta = ref({ w: 1080, h: 1350 });
const doc = ref({ nodes: [] });

const tool = ref("select"); // select | pan
const showGrid = ref(true);
const snapToGrid = ref(true);

const leftTab = ref("insert");
const mobileToolsOpen = ref(false); // TM_CANVAS_MOBILE_DROPDOWN_V16_STATE

function toggleMobileTools() {
  mobileToolsOpen.value = !mobileToolsOpen.value;
}

function closeMobileTools() {
  mobileToolsOpen.value = false;
}

function setMobileTab(tab) {
  leftTab.value = String(tab || "insert");
  mobileToolsOpen.value = true;
}

const blockPresets = [
  {
    id: "hero",
    title: "Úvodní sekce",
    desc: "Nadpis, podnadpis a výzva k akci",
  },
  {
    id: "product",
    title: "Produktová karta",
    desc: "Karta produktu s cenou a tlačítkem",
  },
  { id: "checklist", title: "Checklist", desc: "Nadpis a body obsahu" },
  { id: "quote", title: "Citace", desc: "Blok citace" },
];

const templatePresets = [
  {
    id: "ebook-cover",
    title: "Obálka e-booku",
    desc: "Rozložení obálky pro e-book nebo PDF",
  },
  {
    id: "lead-magnet",
    title: "Lead magnet",
    desc: "Jednoduché rozložení pro lead magnet",
  },
  {
    id: "workbook",
    title: "Pracovní sešit",
    desc: "Výchozí stránka pracovního sešitu",
  },
  { id: "pricing", title: "Ceník", desc: "Jednoduché prodejní rozložení cen" },
];

const docPresets = [
  {
    id: "a4p",
    title: "A4 na výšku",
    desc: "Tisk nebo PDF dokument",
    w: 1240,
    h: 1754,
  },
  {
    id: "square",
    title: "Čtverec",
    desc: "Čtvercový formát",
    w: 1080,
    h: 1080,
  },
  {
    id: "story",
    title: "Příběh",
    desc: "Vertikální formát příběhu",
    w: 1080,
    h: 1920,
  },
  {
    id: "ebook",
    title: "Dlouhá stránka e-booku",
    desc: "Delší stránka pro e-book",
    w: 1600,
    h: 2560,
  },
];

function goToFinalize() {
  router
    .push({
      path: "/creator-studio/finalize",
      query: {
        editor: "canvas",
        projectId: String(route.query?.projectId || route.params?.id || ""),
      },
    })
    .catch(() => {});
}

// TM_CANVAS_MOBILE_SAVE_PUBLISH_V17_FN
async function publishCanvasProject() {
  const projectId = String(route.params?.id || id || "").trim();
  if (!projectId || projectId === "demo") return;

  try {
    busy.value = true;
    await saveNow();

    const app = typeof window !== "undefined" ? window.__TREZZO_APP__ : null;
    const apiJson = app?.apiJson || app?.apiFetch;
    if (typeof apiJson !== "function") throw new Error("SSoT API není dostupné.");

    await apiJson("/api/v1/content/publish/canvas/" + encodeURIComponent(projectId), {
      method: "POST",
      body: {
        visibility: "public",
        title: String(title.value || "Canvas projekt"),
        description: "",
      },
    });

    dirty.value = false;
  } catch (e) {
    err.value = normErr(e);
    console.error("[canvas][publish]", e);
  } finally {
    busy.value = false;
  }
}
// /TM_CANVAS_MOBILE_SAVE_PUBLISH_V17_FN

const assetFileInput = ref(null);
const libraryItems = ref([]);
const assetsLoading = ref(false); // TM_CANVAS_ASSETS_REAL_WIRE_V1_STATE
const assetsUploading = ref(false);

const pages = ref([
  { id: "page_1", name: "Page 1", nodes: [], selectedId: "" },
]);
const activePageId = ref("page_1");
const activePage = computed(
  () =>
    pages.value.find((p) => String(p.id) === String(activePageId.value)) ||
    null,
);

const zoom = ref(1);
const pan = reactive({ x: 0, y: 0 });

const selectedId = ref("");

const exportOpen = ref(false);
const imageFileInput = ref(null); // TM_CANVAS_EDITOR_IMAGE_DEVICE_V4_STATE
const editingTextId = ref("");
const editingTextValue = ref(""); // TM_CANVAS_EDITOR_INLINE_TEXT_EDIT_V2

// TM_CANVAS_EDITOR_INSPECTOR_TOGGLE_V1
const inspectorOpen = ref(true);
const mobilePanel = ref("canvas"); // TM_CANVAS_MOBILE_PANEL_TABS_V1_STATE
// TM_CANVAS_EDITOR_DEBUG_GATE_V5
const debugMode = computed(() => String(route.query?.debug || "") === "1");
if (!debugMode.value) exportOpen.value = false;

function normErr(e) {
  return e?.message || e?.error?.message || String(e || "unknown_error");
}

/**
 * TM_CANVAS_EDITOR_BRIDGE_UI_NODES_TO_PAGES_V1
 * - UI editor uses doc.nodes[] (fast interactive)
 * - Backend expects doc.pages[].elements (+ selection) for Canvas ops/versioning
 * - We bridge on LOAD/SAVE:
 *   - fromBackendDoc(p.doc) -> { nodes[] , selectedId }
 *   - toBackendDoc() -> { pages:[{id,name,elements:[]}] , selection:{pageId, elementIds:[]} }
 */
function __tmPickPayload(data) {
  // supports {ok:true,data:{...}} and legacy shapes
  const d = data && typeof data === "object" ? data : {};
  const x = d.data && typeof d.data === "object" ? d.data : d;
  return x.project || x.item || x;
}

function __tmNormMeta(m) {
  const mm = m && typeof m === "object" ? m : {};
  return { w: Number(mm.w || 1080), h: Number(mm.h || 1350) };
}

function __tmNodeToElement(n) {
  const id = String(n?.id || "");
  const type = String(n?.type || "rect");
  const x = Number(n?.x || 0);
  const y = Number(n?.y || 0);
  const w = Number(n?.w || 120);
  const h = Number(n?.h || 80);
  const props = n?.props && typeof n.props === "object" ? n.props : {};

  if (type === "text") {
    return {
      id,
      type: "text",
      x,
      y,
      w,
      h,
      text: String(props.text ?? ""),
      style: {
        fontSize: Number(props.fontSize ?? 28),
        fontWeight: Number(props.fontWeight ?? 800),
      },
    };
  }
  if (type === "image") {
    return {
      id,
      type: "image",
      x,
      y,
      w,
      h,
      src: String(props.src ?? ""),
      alt: String(props.alt ?? ""),
      style: {
        radius: Number(props.radius ?? 18),
        fit: String(props.fit ?? "cover"),
      },
    };
  }

  // rect
  return {
    id,
    type: "rect",
    x,
    y,
    w,
    h,
    style: {
      fill: String(props.fill ?? "rgba(255,255,255,.10)"),
      stroke: String(props.stroke ?? "rgba(255,255,255,.22)"),
      strokeWidth: Number(props.strokeWidth ?? 1),
      radius: Number(props.radius ?? 18),
    },
  };
}

function __tmElementToNode(el) {
  const id = String(el?.id || "");
  const type = String(el?.type || "rect");
  const x = Number(el?.x || 0);
  const y = Number(el?.y || 0);
  const w = Number(el?.w || 120);
  const h = Number(el?.h || 80);

  if (type === "text") {
    if (type === "image") {
      const st = el?.style && typeof el.style === "object" ? el.style : {};
      return {
        id,
        type: "image",
        x,
        y,
        w,
        h,
        props: {
          src: String(el?.src ?? ""),
          alt: String(el?.alt ?? ""),
          radius: Number(st.radius ?? 18),
          fit: String(st.fit ?? "cover"),
        },
      };
    }

    const st = el?.style && typeof el.style === "object" ? el.style : {};
    return {
      id,
      type: "text",
      x,
      y,
      w,
      h,
      props: {
        text: String(el?.text ?? ""),
        fontSize: Number(st.fontSize ?? 28),
        fontWeight: Number(st.fontWeight ?? 800),
      },
    };
  }

  const st = el?.style && typeof el.style === "object" ? el.style : {};
  return {
    id,
    type: "rect",
    x,
    y,
    w,
    h,
    props: {
      fill: String(st.fill ?? "rgba(255,255,255,.10)"),
      stroke: String(st.stroke ?? "rgba(255,255,255,.22)"),
      strokeWidth: Number(st.strokeWidth ?? 1),
      radius: Number(st.radius ?? 18),
    },
  };
}

function __tmFromBackendDoc(docIn) {
  const d = docIn && typeof docIn === "object" ? docIn : {};
  // 1) canonical-ish: pages[].elements
  const p0 = Array.isArray(d.pages) ? d.pages[0] : null;
  const els = p0 && Array.isArray(p0.elements) ? p0.elements : null;

  if (els) {
    const nodes = els.map(__tmElementToNode).filter((x) => x && x.id);
    const sel =
      d.selection && typeof d.selection === "object" ? d.selection : {};
    const selIds = Array.isArray(sel.elementIds)
      ? sel.elementIds.map(String)
      : [];
    const selectedId = String(selIds[0] || "");
    return { nodes, selectedId };
  }

  // 2) legacy UI nodes already
  if (Array.isArray(d.nodes)) {
    return { nodes: d.nodes, selectedId: String(d.selectedId || "") };
  }

  return { nodes: [], selectedId: "" };
}

function __tmToBackendDoc() {
  const rawPages = Array.isArray(pages.value) ? pages.value : [];
  const safePages = rawPages.length
    ? rawPages
    : [
        {
          id: "page_1",
          name: "Page 1",
          nodes: Array.isArray(doc.value?.nodes) ? doc.value.nodes : [],
          selectedId: String(selectedId.value || ""),
        },
      ];

  const outPages = safePages.map((page, idx) => {
    const pageId = String(page?.id || "page_" + String(idx + 1));
    const pageName = String(page?.name || "Page " + String(idx + 1));
    const pageNodes = Array.isArray(page?.nodes) ? page.nodes : [];
    const elements = pageNodes.map(__tmNodeToElement).filter((x) => x && x.id);
    return { id: pageId, name: pageName, elements };
  });

  const activeId = String(activePageId.value || outPages[0]?.id || "page_1");
  const activePage =
    safePages.find((x) => String(x?.id || "") === activeId) ||
    safePages[0] ||
    null;
  const selId = String(activePage?.selectedId || "");
  return {
    pages: outPages,
    selection: { pageId: activeId, elementIds: selId ? [selId] : [] },
  };
}

function clamp(n, a, b) {
  return clampCanvasNumber(n, a, b, 0);
}

function snap(n, step = 10) {
  if (!snapToGrid.value) return Number(n || 0);
  return snapCanvasValue(n, step);
}

function uid(prefix = "n") {
  try {
    const a = new Uint8Array(8);
    crypto.getRandomValues(a);
    const s = Array.from(a)
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
    return `${prefix}_${s}`;
  } catch {
    return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }
}

const nodes = computed(() =>
  Array.isArray(doc.value?.nodes) ? doc.value.nodes : [],
);
const nodesCount = computed(() => nodes.value.length);

const prettyDoc = computed(() => {
  const payload = { title: title.value, doc: doc.value, meta: meta.value };
  return JSON.stringify(payload, null, 2);
});

const selectedNode = computed(
  () =>
    nodes.value.find((n) => String(n.id) === String(selectedId.value)) || null,
);

function currentCanvasSelection() {
  return {
    pageId: String(activePageId.value || "page_1"),
    elementIds: selectedId.value ? [String(selectedId.value)] : [],
    primaryId: String(selectedId.value || ""),
  };
}

function applyCanvasSelection(nextSelection) {
  const primary = String(nextSelection?.primaryId || nextSelection?.elementIds?.[0] || "");
  selectedId.value = primary;
}

const layersList = computed(() =>
  nodes.value
    .map((n, idx) => ({
      id: String(n?.id || ""),
      type: String(n?.type || "rect"),
      label:
        String(n?.type || "rect") === "text"
          ? String(n?.props?.text || "Text")
          : "Shape",
      orderIndex: idx,
    }))
    .reverse(),
);

// TM_CANVAS_EDITOR_LAYERS_PANEL_V3
function selectLayer(id) {
  applyCanvasSelection(
    selectSingleCanvasElement(currentCanvasSelection(), id, String(activePageId.value || "page_1")),
  );
  requestAnimationFrame(() => shellEl.value?.focus?.());
}

function moveLayerUp() {
  if (!selectedNode.value) return;
  const idx = nodes.value.findIndex(
    (n) => String(n.id) === String(selectedId.value),
  );
  if (idx < 0 || idx >= nodes.value.length - 1) return;
  pushHistory();
  const next = nodes.value.slice();
  const tmp = next[idx];
  next[idx] = next[idx + 1];
  next[idx + 1] = tmp;
  setNodes(next);
}

function moveLayerDown() {
  if (!selectedNode.value) return;
  const idx = nodes.value.findIndex(
    (n) => String(n.id) === String(selectedId.value),
  );
  if (idx <= 0) return;
  pushHistory();
  const next = nodes.value.slice();
  const tmp = next[idx];
  next[idx] = next[idx - 1];
  next[idx - 1] = tmp;
  setNodes(next);
}

const selectedNodeProxy = reactive({
  x: 0,
  y: 0,
  w: 240,
  h: 120,
  text: "",
  fontSize: 28,
  fontWeight: 800,
  fill: "rgba(255,255,255,.10)",
  stroke: "rgba(255,255,255,.22)",
  strokeWidth: 1,
  radius: 18,
  src: "",
  alt: "",
  fit: "cover",
  // TM_CANVAS_EDITOR_IMAGE_INSPECTOR_V3
});

watch(
  selectedNode,
  (n) => {
    if (!n || n.type !== "image") return;
    selectedNodeProxy.src = String(n.props?.src ?? "");
    selectedNodeProxy.alt = String(n.props?.alt ?? "");
    selectedNodeProxy.fit = String(n.props?.fit ?? "cover");
    selectedNodeProxy.radius = Number(n.props?.radius ?? 18);
  },
  { immediate: true },
);

// TM_CANVAS_EDITOR_IMAGE_INSPECTOR_V3_WATCH

watch(
  selectedNode,
  (n) => {
    if (!n) return;
    selectedNodeProxy.x = Number(n.x ?? 0);
    selectedNodeProxy.y = Number(n.y ?? 0);
    selectedNodeProxy.w = Number(n.w ?? 240);
    selectedNodeProxy.h = Number(n.h ?? 120);

    if (n.type === "text") {
      selectedNodeProxy.text = String(n.props?.text ?? "Text");
      selectedNodeProxy.fontSize = Number(n.props?.fontSize ?? 28);
      selectedNodeProxy.fontWeight = Number(n.props?.fontWeight ?? 800);
    } else if (n.type === "rect") {
      selectedNodeProxy.fill = String(n.props?.fill ?? "rgba(255,255,255,.10)");
      selectedNodeProxy.stroke = String(
        n.props?.stroke ?? "rgba(255,255,255,.22)",
      );
      selectedNodeProxy.strokeWidth = Number(n.props?.strokeWidth ?? 1);
      selectedNodeProxy.radius = Number(n.props?.radius ?? 18);
    }
  },
  { immediate: true },
);

function markDirty() {
  dirty.value = true;
}

function goBack() {
  router.push("/canvas").catch(() => {});
}

/* TM_CANVAS_DEMO_SEED_V1 */
function __tmInjectDemoIfEmpty() {
  const looksLikeDemoCanvas =
    isDemoProject.value || String(title.value || "").trim() === "Demo Canvas";

  if (!looksLikeDemoCanvas) return;
  if (Array.isArray(doc.value?.nodes) && doc.value.nodes.length) return;

  const demoNodes = [
    {
      id: "demo_bg",
      type: "rect",
      x: 90,
      y: 110,
      w: 900,
      h: 1120,
      props: {
        fill: "linear-gradient(180deg, rgba(15,23,42,.96), rgba(2,6,23,.98))",
        stroke: "rgba(148,163,184,.26)",
        strokeWidth: 2,
        radius: 42,
      },
    },
    {
      id: "demo_title",
      type: "text",
      x: 150,
      y: 200,
      w: 780,
      h: 120,
      props: {
        text: "Profesionální návrh\npro digitální produkt",
        fontSize: 54,
        fontWeight: 950,
      },
    },
    {
      id: "demo_card",
      type: "rect",
      x: 150,
      y: 390,
      w: 780,
      h: 360,
      props: {
        fill: "rgba(59,130,246,.16)",
        stroke: "rgba(96,165,250,.32)",
        strokeWidth: 2,
        radius: 34,
      },
    },
    {
      id: "demo_note",
      type: "text",
      x: 205,
      y: 470,
      w: 670,
      h: 170,
      props: {
        text: "Ukázkové plátno s reálnou kompozicí, exportem do PNG/SVG/HTML a připraveným Apple-style rozhraním.",
        fontSize: 30,
        fontWeight: 800,
      },
    },
    {
      id: "demo_footer",
      type: "text",
      x: 150,
      y: 1070,
      w: 780,
      h: 80,
      props: {
        text: "Trezzo Canvas Studio",
        fontSize: 32,
        fontWeight: 950,
      },
    },
  ];

  doc.value = { ...(doc.value || {}), nodes: demoNodes, selectedId: "" };
  pages.value = [
    {
      id: "page_1",
      name: "Demo stránka",
      nodes: demoNodes,
      selectedId: "",
    },
  ];
  activePageId.value = "page_1";
  dirty.value = true;
}
/* /TM_CANVAS_DEMO_SEED_V1 */

async function load() {
  err.value = "";
  busy.value = true;
  try {
    if (isDemoProject.value) {
      const created = await CanvasAPI.create({
        title: "Demo Canvas",
        kind: "canvas",
        doc: { nodes: [] },
        meta: { w: 1080, h: 1350 },
      });
      const createdProject = __tmPickPayload(created);
      const createdId =
        created?.projectId || createdProject?._id || createdProject?.id;
      if (createdId) {
        await router.replace("/canvas/" + String(createdId));
        return;
      }
      throw new Error("Demo projekt se nepodařilo vytvořit.");
    }

    const data = await CanvasAPI.getById(id);
    const p = __tmPickPayload(data);

    title.value = p?.title || "Untitled";
    meta.value = __tmNormMeta(p?.meta);

    const bridged = __tmFromBackendDoc(p?.doc);
    const rawDoc = p?.doc && typeof p?.doc === "object" ? p.doc : {};
    const rawPages = Array.isArray(rawDoc.pages) ? rawDoc.pages : [];
    const rawSel =
      rawDoc.selection && typeof rawDoc.selection === "object"
        ? rawDoc.selection
        : {};
    const rawActivePageId = String(
      rawSel.pageId || rawPages[0]?.id || "page_1",
    );

    if (rawPages.length) {
      pages.value = rawPages.map((page, idx) => {
        const pageId = String(page?.id || "page_" + String(idx + 1));
        const nodes = Array.isArray(page?.elements)
          ? page.elements.map(__tmElementToNode).filter((x) => x && x.id)
          : [];
        const pageSelIds =
          String(rawActivePageId) === pageId && Array.isArray(rawSel.elementIds)
            ? rawSel.elementIds.map(String)
            : [];
        return {
          id: pageId,
          name: String(page?.name || "Page " + String(idx + 1)),
          nodes,
          selectedId: String(pageSelIds[0] || ""),
        };
      });
      activePageId.value = String(
        rawActivePageId || pages.value[0]?.id || "page_1",
      );
      const activePage = pages.value.find(
        (x) => String(x.id) === String(activePageId.value),
      ) ||
        pages.value[0] || {
          id: "page_1",
          name: "Page 1",
          nodes: [],
          selectedId: "",
        };

      doc.value = { nodes: JSON.parse(JSON.stringify(activePage.nodes || [])) };
      selectedId.value = String(activePage.selectedId || "");
    } else {
      doc.value = { nodes: Array.isArray(bridged.nodes) ? bridged.nodes : [] };
      selectedId.value = String(bridged.selectedId || "");
      pages.value = [
        {
          id: "page_1",
          name: "Page 1",
          nodes: JSON.parse(
            JSON.stringify(Array.isArray(bridged.nodes) ? bridged.nodes : []),
          ),
          selectedId: String(bridged.selectedId || ""),
        },
      ];
      activePageId.value = "page_1";
    }

    dirty.value = false;
    // focus for shortcuts
    requestAnimationFrame(() => shellEl.value?.focus?.());
  } catch (e) {
    err.value = normErr(e);
  } finally {
    busy.value = false;
  }
}

/* ------------------------------
   Undo / Redo
--------------------------------- */
const canvasHistory = createCanvasHistoryManager({ limit: 80 }); // TM_CANVAS_HISTORY_MANAGER_WIRE_V3
const historyTick = ref(0);

function currentHistorySnapshot() {
  return createCanvasSnapshot({
    title: title.value,
    meta: meta.value || {},
    doc: doc.value || {},
    pages: pages.value || [],
    activePageId: String(activePageId.value || ""),
    selectedId: selectedId.value,
    zoom: zoom.value,
    pan,
  });
}

function pushHistory() {
  canvasHistory.push(currentHistorySnapshot());
  historyTick.value += 1;
}

const canUndo = computed(() => {
  historyTick.value;
  return canvasHistory.canUndo();
});

const canRedo = computed(() => {
  historyTick.value;
  return canvasHistory.canRedo();
});

function applySnapshot(snap) {
  if (!snap) return;
  title.value = snap.title || "";
  meta.value = snap.meta || { w: 1080, h: 1350 };
  doc.value = snap.doc || { nodes: [] };
  pages.value =
    Array.isArray(snap.pages) && snap.pages.length
      ? snap.pages
      : [
          {
            id: "page_1",
            name: "Page 1",
            nodes: Array.isArray(snap?.doc?.nodes) ? snap.doc.nodes : [],
            selectedId: String(snap.selectedId || ""),
          },
        ];
  activePageId.value = String(snap.activePageId || pages.value[0]?.id || "page_1");
  selectedId.value = snap.selectedId || "";
  if (snap.zoom) zoom.value = Number(snap.zoom || 1);
  if (snap.pan && typeof snap.pan === "object") {
    pan.x = Number(snap.pan.x || 0);
    pan.y = Number(snap.pan.y || 0);
  }
  dirty.value = true;
}

function undo() {
  const res = canvasHistory.undo(currentHistorySnapshot());
  if (res?.snapshot) applySnapshot(res.snapshot);
  historyTick.value += 1;
}

function redo() {
  const res = canvasHistory.redo(currentHistorySnapshot());
  if (res?.snapshot) applySnapshot(res.snapshot);
  historyTick.value += 1;
}

/* ------------------------------
   Nodes helpers
-------------------------------- */
function setNodes(next) {
  doc.value = { ...(doc.value || {}), nodes: next };
  const idx = pages.value.findIndex(
    (p) => String(p.id) === String(activePageId.value),
  );
  if (idx >= 0) {
    const nextPages = pages.value.slice();
    nextPages[idx] = {
      ...nextPages[idx],
      nodes: JSON.parse(JSON.stringify(Array.isArray(next) ? next : [])),
      selectedId: String(selectedId.value || ""),
    };
    pages.value = nextPages;
  }
  markDirty();
}

function selectPage(pageId) {
  const found = pages.value.find((p) => String(p.id) === String(pageId || ""));
  if (!found) return;
  activePageId.value = String(found.id);
  doc.value = {
    ...(doc.value || {}),
    nodes: JSON.parse(JSON.stringify(found.nodes || [])),
  };
  selectedId.value = String(found.selectedId || "");
  markDirty();
}

function addPage() {
  pushHistory();
  const page = {
    id: uid("page"),
    name: "Page " + String(pages.value.length + 1),
    nodes: [],
    selectedId: "",
  };
  pages.value = pages.value.concat(page);
  activePageId.value = String(page.id);
  doc.value = { ...(doc.value || {}), nodes: [] };
  selectedId.value = "";
  markDirty();
  try {
    requestSave(180);
  } catch (_e) {}
}

function duplicatePage() {
  if (!activePage.value) return;
  pushHistory();
  const copy = {
    id: uid("page"),
    name: String(activePage.value.name || "Page") + " Copy",
    nodes: JSON.parse(JSON.stringify(activePage.value.nodes || [])),
    selectedId: String(activePage.value.selectedId || ""),
  };
  pages.value = pages.value.concat(copy);
  activePageId.value = String(copy.id);
  doc.value = {
    ...(doc.value || {}),
    nodes: JSON.parse(JSON.stringify(copy.nodes || [])),
  };
  selectedId.value = String(copy.selectedId || "");
  markDirty();
  try {
    requestSave(180);
  } catch (_e) {}
}

function removePage() {
  if (pages.value.length <= 1) return;
  pushHistory();
  const curId = String(activePageId.value || "");
  const nextPages = pages.value.filter((p) => String(p.id) !== curId);
  pages.value = nextPages;
  const nextActive = nextPages[0] || {
    id: "page_1",
    name: "Page 1",
    nodes: [],
    selectedId: "",
  };
  activePageId.value = String(nextActive.id || "page_1");
  doc.value = {
    ...(doc.value || {}),
    nodes: JSON.parse(JSON.stringify(nextActive.nodes || [])),
  };
  selectedId.value = String(nextActive.selectedId || "");
  markDirty();
  try {
    requestSave(180);
  } catch (_e) {}
}

function openAssetPicker() {
  assetFileInput.value?.click?.();
}

function __tmFmtSize(n) {
  const x = Number(n || 0);
  if (x >= 1024 * 1024) return String((x / (1024 * 1024)).toFixed(1)) + " MB";
  if (x >= 1024) return String(Math.round(x / 1024)) + " KB";
  return String(x) + " B";
}

function __tmDetectAssetKind(file) {
  const type = String(file?.type || "").toLowerCase();
  const name = String(file?.name || "").toLowerCase();
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (type.includes("zip") || name.endsWith(".zip")) return "zip";
  return "file";
}

function __tmAssetKindLabel(kind) {
  const k = String(kind || "").toLowerCase();
  if (k === "image") return "obrázek";
  if (k === "video") return "video";
  if (k === "audio") return "audio";
  if (k === "pdf") return "PDF";
  if (k === "zip") return "ZIP";
  return "soubor";
}

async function onAssetFilesPicked(e) {
  const files = Array.from(e?.target?.files || []);
  if (!files.length) return;

  assetsUploading.value = true;
  try {
    const projectId = String(route.params?.id || id || "").trim();
    const uploaded = [];

    for (const file of files) {
      try {
        const res = await CanvasAPI.uploadAsset(file, {
          title: String(file.name || "Soubor"),
          ...(projectId && projectId !== "demo" ? { projectId } : {}),
        });

        const raw =
          res?.data?.asset ||
          res?.data?.item ||
          res?.asset ||
          res?.item ||
          res?.data ||
          res;

        uploaded.push(__tmNormalizeAsset(raw));
      } catch (uploadErr) {
        console.warn("[Canvas] asset upload failed", uploadErr);
      }
    }

    if (uploaded.length) {
      libraryItems.value = uploaded.concat(libraryItems.value || []);
    }

    await loadCanvasAssets();
  } finally {
    assetsUploading.value = false;
    try {
      if (assetFileInput.value) assetFileInput.value.value = "";
      if (e?.target) e.target.value = "";
    } catch (_e) {}
  }
}

function insertAssetToCanvas(item) {
  if (!item) return;
  pushHistory();

  const next = nodes.value.slice();
  const maxBottom = next.reduce(
    (m, n) => Math.max(m, Number(n?.y || 0) + Number(n?.h || 0)),
    40,
  );
  const y = snap(maxBottom + 40);

  if (item.kind === "image" && item.url) {
    const idNew = uid("img");
    next.push({
      id: idNew,
      type: "image",
      x: snap(120),
      y,
      w: 460,
      h: 300,
      props: {
        src: String(item.url || ""),
        alt: String(item.name || "Image"),
        radius: 18,
        fit: "cover",
      },
    });
    setNodes(next);
    selectedId.value = idNew;
  } else {
    const rectId = uid("r");
    const emojiId = uid("t");
    const titleId = uid("t");
    const metaId = uid("t");

    let emoji = "📦";
    let fill = "rgba(255,255,255,.08)";
    let stroke = "rgba(255,255,255,.16)";
    let boxW = 640;
    let boxH = 156;

    if (item.kind === "video") {
      emoji = "🎬";
      fill = "rgba(236,72,153,.10)";
      stroke = "rgba(236,72,153,.28)";
    } else if (item.kind === "audio") {
      emoji = "🎧";
      fill = "rgba(34,197,94,.10)";
      stroke = "rgba(34,197,94,.28)";
    } else if (item.kind === "pdf") {
      emoji = "📄";
      fill = "rgba(239,68,68,.10)";
      stroke = "rgba(239,68,68,.28)";
    } else if (item.kind === "zip") {
      emoji = "🗜️";
      fill = "rgba(245,158,11,.10)";
      stroke = "rgba(245,158,11,.28)";
    }

    next.push(
      {
        id: rectId,
        type: "rect",
        x: snap(100),
        y,
        w: boxW,
        h: boxH,
        props: {
          fill,
          stroke,
          strokeWidth: 1,
          radius: 20,
        },
      },
      {
        id: emojiId,
        type: "text",
        x: snap(128),
        y: snap(y + 46),
        w: 40,
        h: 40,
        props: { text: emoji, fontSize: 30, fontWeight: 900 },
      },
      {
        id: titleId,
        type: "text",
        x: snap(184),
        y: snap(y + 30),
        w: 390,
        h: 32,
        props: {
          text: String(item.name || "Asset"),
          fontSize: 24,
          fontWeight: 800,
        },
      },
      {
        id: metaId,
        type: "text",
        x: snap(184),
        y: snap(y + 78),
        w: 390,
        h: 24,
        props: {
          text:
            String(item.kind || "file").toUpperCase() +
            " · " +
            String(item.sizeLabel || ""),
          fontSize: 16,
          fontWeight: 700,
        },
      },
    );

    setNodes(next);
    selectedId.value = rectId;
  }

  leftTab.value = "insert";
  try {
    requestSave(180);
  } catch (_e) {}
}
function insertBlockPreset(kind) {
  pushHistory();
  const next = nodes.value.slice();
  const W = Number(meta.value?.w || 1080);
  const maxBottom = next.reduce((m, n) => {
    const b = Number(n?.y || 0) + Number(n?.h || 0);
    return Math.max(m, b);
  }, 40);
  const y = snap(maxBottom + 40);
  let created = [];

  if (kind === "hero") {
    const bgId = uid("r");
    const t1Id = uid("t");
    const t2Id = uid("t");
    const btnId = uid("r");
    const btnTxtId = uid("t");
    created = [
      {
        id: bgId,
        type: "rect",
        x: snap(60),
        y,
        w: Math.max(760, W - 120),
        h: 320,
        props: {
          fill: "rgba(99,102,241,.16)",
          stroke: "rgba(99,102,241,.32)",
          strokeWidth: 1,
          radius: 28,
        },
      },
      {
        id: t1Id,
        type: "text",
        x: snap(110),
        y: snap(y + 48),
        w: Math.max(420, W - 220),
        h: 72,
        props: { text: "Silný hlavní nadpis", fontSize: 42, fontWeight: 900 },
      },
      {
        id: t2Id,
        type: "text",
        x: snap(110),
        y: snap(y + 126),
        w: Math.max(420, W - 220),
        h: 64,
        props: {
          text: "Podnadpis a jasná hodnota produktu.",
          fontSize: 24,
          fontWeight: 700,
        },
      },
      {
        id: btnId,
        type: "rect",
        x: snap(110),
        y: snap(y + 228),
        w: 230,
        h: 64,
        props: {
          fill: "rgba(255,255,255,.14)",
          stroke: "rgba(255,255,255,.22)",
          strokeWidth: 1,
          radius: 18,
        },
      },
      {
        id: btnTxtId,
        type: "text",
        x: snap(138),
        y: snap(y + 246),
        w: 160,
        h: 32,
        props: { text: "Koupit teď", fontSize: 20, fontWeight: 800 },
      },
    ];
  } else if (kind === "product") {
    const cardId = uid("r");
    const titleId = uid("t");
    const priceId = uid("t");
    const descId = uid("t");
    created = [
      {
        id: cardId,
        type: "rect",
        x: snap(80),
        y,
        w: 560,
        h: 300,
        props: {
          fill: "rgba(255,255,255,.08)",
          stroke: "rgba(255,255,255,.16)",
          strokeWidth: 1,
          radius: 24,
        },
      },
      {
        id: titleId,
        type: "text",
        x: snap(120),
        y: snap(y + 38),
        w: 360,
        h: 44,
        props: { text: "Název produktu", fontSize: 32, fontWeight: 900 },
      },
      {
        id: priceId,
        type: "text",
        x: snap(120),
        y: snap(y + 98),
        w: 220,
        h: 40,
        props: { text: "499 Kč", fontSize: 28, fontWeight: 900 },
      },
      {
        id: descId,
        type: "text",
        x: snap(120),
        y: snap(y + 160),
        w: 380,
        h: 56,
        props: {
          text: "Popis produktu a hlavní benefity.",
          fontSize: 20,
          fontWeight: 700,
        },
      },
    ];
  } else if (kind === "checklist") {
    created = [
      {
        id: uid("r"),
        type: "rect",
        x: snap(80),
        y,
        w: 640,
        h: 300,
        props: {
          fill: "rgba(255,255,255,.07)",
          stroke: "rgba(255,255,255,.14)",
          strokeWidth: 1,
          radius: 24,
        },
      },
      {
        id: uid("t"),
        type: "text",
        x: snap(120),
        y: snap(y + 34),
        w: 420,
        h: 40,
        props: { text: "Přehled obsahu", fontSize: 28, fontWeight: 900 },
      },
      {
        id: uid("t"),
        type: "text",
        x: snap(120),
        y: snap(y + 96),
        w: 420,
        h: 32,
        props: { text: "✓ Modul 1", fontSize: 22, fontWeight: 700 },
      },
      {
        id: uid("t"),
        type: "text",
        x: snap(120),
        y: snap(y + 144),
        w: 420,
        h: 32,
        props: { text: "✓ Modul 2", fontSize: 22, fontWeight: 700 },
      },
      {
        id: uid("t"),
        type: "text",
        x: snap(120),
        y: snap(y + 192),
        w: 420,
        h: 32,
        props: { text: "✓ Bonus", fontSize: 22, fontWeight: 700 },
      },
    ];
  } else if (kind === "quote") {
    created = [
      {
        id: uid("r"),
        type: "rect",
        x: snap(80),
        y,
        w: 720,
        h: 220,
        props: {
          fill: "rgba(255,255,255,.07)",
          stroke: "rgba(255,255,255,.14)",
          strokeWidth: 1,
          radius: 24,
        },
      },
      {
        id: uid("t"),
        type: "text",
        x: snap(120),
        y: snap(y + 42),
        w: 560,
        h: 76,
        props: {
          text: '"Tohle je silny blok pro social proof."',
          fontSize: 26,
          fontWeight: 800,
        },
      },
      {
        id: uid("t"),
        type: "text",
        x: snap(120),
        y: snap(y + 152),
        w: 220,
        h: 26,
        props: { text: "- Jmeno / znacka", fontSize: 18, fontWeight: 700 },
      },
    ];
  }

  if (!created.length) return;
  setNodes(next.concat(created));
  selectedId.value = String(created[created.length - 1].id || "");
  leftTab.value = "insert";
  try {
    requestSave(180);
  } catch (_e) {}
}

function applyTemplatePreset(kind) {
  pushHistory();
  const W = Number(meta.value?.w || 1080);
  const H = Number(meta.value?.h || 1350);
  let created = [];

  if (kind === "ebook-cover") {
    title.value = "Ebook cover";
    created = [
      {
        id: uid("r"),
        type: "rect",
        x: 40,
        y: 40,
        w: Math.max(320, W - 80),
        h: Math.max(320, H - 80),
        props: {
          fill: "rgba(99,102,241,.16)",
          stroke: "rgba(99,102,241,.30)",
          strokeWidth: 1,
          radius: 32,
        },
      },
      {
        id: uid("t"),
        type: "text",
        x: 110,
        y: 160,
        w: Math.max(420, W - 220),
        h: 90,
        props: { text: "Nazev e-booku", fontSize: 54, fontWeight: 900 },
      },
      {
        id: uid("t"),
        type: "text",
        x: 110,
        y: 270,
        w: Math.max(420, W - 220),
        h: 64,
        props: {
          text: "Podtitulek a positioning",
          fontSize: 28,
          fontWeight: 700,
        },
      },
    ];
  } else if (kind === "lead-magnet") {
    title.value = "Lead magnet";
    created = [
      {
        id: uid("r"),
        type: "rect",
        x: 60,
        y: 60,
        w: Math.max(320, W - 120),
        h: 240,
        props: {
          fill: "rgba(255,255,255,.08)",
          stroke: "rgba(255,255,255,.16)",
          strokeWidth: 1,
          radius: 28,
        },
      },
      {
        id: uid("t"),
        type: "text",
        x: 110,
        y: 110,
        w: Math.max(420, W - 220),
        h: 64,
        props: { text: "Lead magnet headline", fontSize: 40, fontWeight: 900 },
      },
      {
        id: uid("t"),
        type: "text",
        x: 110,
        y: 192,
        w: Math.max(420, W - 220),
        h: 50,
        props: {
          text: "Kratsi intro a duvod ke stazeni.",
          fontSize: 22,
          fontWeight: 700,
        },
      },
    ];
  } else if (kind === "workbook") {
    title.value = "Workbook";
    created = [
      {
        id: uid("t"),
        type: "text",
        x: 90,
        y: 80,
        w: Math.max(420, W - 180),
        h: 56,
        props: { text: "Workbook", fontSize: 40, fontWeight: 900 },
      },
      {
        id: uid("r"),
        type: "rect",
        x: 90,
        y: 180,
        w: Math.max(320, W - 180),
        h: 220,
        props: {
          fill: "rgba(255,255,255,.06)",
          stroke: "rgba(255,255,255,.14)",
          strokeWidth: 1,
          radius: 20,
        },
      },
      {
        id: uid("r"),
        type: "rect",
        x: 90,
        y: 430,
        w: Math.max(320, W - 180),
        h: 220,
        props: {
          fill: "rgba(255,255,255,.06)",
          stroke: "rgba(255,255,255,.14)",
          strokeWidth: 1,
          radius: 20,
        },
      },
    ];
  } else if (kind === "pricing") {
    title.value = "Pricing";
    created = [
      {
        id: uid("t"),
        type: "text",
        x: 100,
        y: 90,
        w: Math.max(420, W - 200),
        h: 56,
        props: { text: "Pricing", fontSize: 40, fontWeight: 900 },
      },
      {
        id: uid("r"),
        type: "rect",
        x: 100,
        y: 190,
        w: Math.max(320, W - 200),
        h: 250,
        props: {
          fill: "rgba(255,255,255,.07)",
          stroke: "rgba(255,255,255,.14)",
          strokeWidth: 1,
          radius: 24,
        },
      },
      {
        id: uid("t"),
        type: "text",
        x: 140,
        y: 244,
        w: 260,
        h: 40,
        props: { text: "Standard", fontSize: 28, fontWeight: 900 },
      },
      {
        id: uid("t"),
        type: "text",
        x: 140,
        y: 304,
        w: 220,
        h: 40,
        props: { text: "499 Kc", fontSize: 30, fontWeight: 900 },
      },
    ];
  }

  setNodes(created);
  selectedId.value = String(created[0]?.id || "");
  leftTab.value = "insert";
  try {
    requestSave(180);
  } catch (_e) {}
}

function applyDocPreset(item) {
  if (!item) return;
  pushHistory();
  meta.value = {
    w: Number(item.w || 1080),
    h: Number(item.h || 1350),
  };
  markDirty();
  try {
    requestSave(180);
  } catch (_e) {}
}

function addText() {
  pushHistory();
  const next = nodes.value.slice();
  const el = createCanvasTextElement({
    id: uid("t"),
    x: snap(160),
    y: snap(160),
    text: "Nadpis",
    fontSize: 44,
    fontWeight: 900,
    color: "#ffffff",
  });
  next.push(el);
  setNodes(next);
  selectedId.value = el.id;
}

function addRect() {
  pushHistory();
  const next = nodes.value.slice();
  const el = createCanvasRectElement({
    id: uid("r"),
    x: snap(180),
    y: snap(180),
    w: 360,
    h: 220,
    fill: "rgba(59,130,246,.25)",
    stroke: "rgba(255,255,255,.35)",
    strokeWidth: 1,
    radius: 22,
  });
  next.push(el);
  setNodes(next);
  selectedId.value = el.id;
}

function duplicateSelected() {
  if (!selectedNode.value) return;
  pushHistory();
  const copy = cloneCanvasElement(selectedNode.value, { id: uid("d"), offset: 20 });
  copy.x = snap(Number(copy.x || 0));
  copy.y = snap(Number(copy.y || 0));
  const next = nodes.value.slice();
  next.push(copy);
  setNodes(next);
  selectedId.value = copy.id;
}

// TM_CANVAS_EDITOR_IMAGE_URL_V1
// TM_CANVAS_EDITOR_IMAGE_DEVICE_V4_FN
function addImageFromDevice() {
  imageFileInput.value?.click?.();
}

function onImageFilePicked(e) {
  const file = e?.target?.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const src = String(reader.result || "").trim();
    if (!src) return;

    pushHistory();
    const next = nodes.value.slice();
    const el = createCanvasImageElement({
      id: uid("img"),
      x: snap(160),
      y: snap(160),
      w: 420,
      h: 260,
      src,
      alt: String(file.name || "Image"),
      fit: "cover",
      radius: 18,
      fileName: String(file.name || ""),
    });

    setNodes(next.concat(el));
    selectedId.value = el.id;
    nextTick(() => shellEl.value?.focus?.());

    try {
      if (imageFileInput.value) imageFileInput.value.value = "";
      if (e?.target) e.target.value = "";
    } catch (_e) {}
  };

  reader.readAsDataURL(file);
}

function addImageByUrl() {
  const raw = typeof window !== "undefined" ? window.prompt("URL obrázku") : "";
  const src = String(raw || "").trim();
  if (!src) return;

  pushHistory();
  const next = nodes.value.slice();
  const el = createCanvasImageElement({
    id: uid("img"),
    x: snap(160),
    y: snap(160),
    w: 460,
    h: 300,
    src,
    alt: "Image",
    fit: "cover",
    radius: 18,
  });

  setNodes(next.concat(el));
  selectedId.value = el.id;
}

function removeSelected() {
  if (!selectedNode.value) return;
  pushHistory();
  const next = nodes.value.filter(
    (n) => String(n.id) !== String(selectedId.value),
  );
  setNodes(next);
  selectedId.value = "";
}

function bringToFront() {
  if (!selectedNode.value) return;
  pushHistory();
  const next = nodes.value.filter(
    (n) => String(n.id) !== String(selectedId.value),
  );
  next.push(selectedNode.value);
  setNodes(next);
}

function sendToBack() {
  if (!selectedNode.value) return;
  pushHistory();
  const next = nodes.value.filter(
    (n) => String(n.id) !== String(selectedId.value),
  );
  next.unshift(selectedNode.value);
  setNodes(next);
}

// TM_CANVAS_EDITOR_INLINE_TEXT_EDIT_V2
function onNodeTextDblClick(n) {
  if (!n || n.type !== "text") return;
  selectedId.value = String(n.id || "");
  editingTextId.value = String(n.id || "");
  editingTextValue.value = String(n.props?.text ?? "");
  nextTick(() => {
    try {
      const el = stageEl.value?.querySelector?.(".tm-nodeTextEditor");
      el?.focus?.();
      el?.select?.();
    } catch (_e) {}
  });
}

function saveInlineTextEdit() {
  const id = String(editingTextId.value || "");
  if (!id) return;

  const next = nodes.value.map((x) => {
    if (String(x.id) !== id) return x;
    const out = { ...x, props: { ...(x.props || {}) } };
    out.props.text = String(editingTextValue.value ?? "");
    return out;
  });

  doc.value = { ...(doc.value || {}), nodes: next };
  dirty.value = true;
  editingTextId.value = "";
}

function cancelInlineTextEdit() {
  editingTextId.value = "";
  editingTextValue.value = "";
}

function onInlineTextEditKeydown(e) {
  const key = String(e?.key || "").toLowerCase();
  if (key === "escape") {
    e.preventDefault();
    cancelInlineTextEdit();
    return;
  }
  if (key === "enter" && !e.shiftKey) {
    e.preventDefault();
    saveInlineTextEdit();
  }
}

function applySelectedPatch() {
  const n = selectedNode.value;
  if (!n) return;
  pushHistory();

  const next = nodes.value.map((x) => {
    if (String(x.id) !== String(n.id)) return x;

    const out = { ...x };
    out.x = snap(Number(selectedNodeProxy.x ?? out.x ?? 0));
    out.y = snap(Number(selectedNodeProxy.y ?? out.y ?? 0));
    out.w = clamp(Number(selectedNodeProxy.w ?? out.w ?? 240), 10, 99999);
    out.h = clamp(Number(selectedNodeProxy.h ?? out.h ?? 120), 10, 99999);

    out.props = { ...(out.props || {}) };

    if (out.type === "text") {
      out.props.text = String(selectedNodeProxy.text ?? out.props.text ?? "");
      out.props.fontSize = clamp(
        Number(selectedNodeProxy.fontSize ?? out.props.fontSize ?? 28),
        8,
        200,
      );
      out.props.fontWeight = clamp(
        Number(selectedNodeProxy.fontWeight ?? out.props.fontWeight ?? 800),
        100,
        1000,
      );
    } else if (out.type === "rect") {
      out.props.fill = String(
        selectedNodeProxy.fill ?? out.props.fill ?? "rgba(255,255,255,.10)",
      );
      out.props.stroke = String(
        selectedNodeProxy.stroke ?? out.props.stroke ?? "rgba(255,255,255,.22)",
      );
      out.props.strokeWidth = clamp(
        Number(selectedNodeProxy.strokeWidth ?? out.props.strokeWidth ?? 1),
        0,
        50,
      );
      out.props.radius = clamp(
        Number(selectedNodeProxy.radius ?? out.props.radius ?? 18),
        0,
        200,
      );
    } else if (out.type === "image") {
      out.props.src = String(selectedNodeProxy.src ?? out.props.src ?? "");
      out.props.alt = String(selectedNodeProxy.alt ?? out.props.alt ?? "");
      out.props.fit = String(selectedNodeProxy.fit ?? out.props.fit ?? "cover");
      out.props.radius = clamp(
        Number(selectedNodeProxy.radius ?? out.props.radius ?? 18),
        0,
        200,
      );
    }
    return out;
  });

  setNodes(next);
}

/* ------------------------------
   Stage / styles
-------------------------------- */
const stageStyle = computed(() => ({
  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom.value})`,
  transformOrigin: "0 0",
}));

const artboardStyle = computed(() => {
  const w = Math.max(240, Number(meta.value?.w || 1080));
  const h = Math.max(240, Number(meta.value?.h || 1350));

  return {
    width: `${w}px`,
    height: `${h}px`,
  };
});

function nodeStyle(n) {
  return {
    left: `${Number(n.x || 0)}px`,
    top: `${Number(n.y || 0)}px`,
    width: `${Number(n.w || 120)}px`,
    height: `${Number(n.h || 80)}px`,
  };
}

/* ------------------------------
   Drag / Pan
-------------------------------- */
let dragging = null;
let panning = null;
let resizing = null; // TM_CANVAS_EDITOR_RESIZE_HANDLES_V3

function pointerXY(e) {
  const clientX = e?.clientX ?? 0;
  const clientY = e?.clientY ?? 0;
  return { x: clientX, y: clientY };
}

function pointerCanvasXY(e) { // TM_CANVAS_SCREEN_POINT_HELPER_WIRE_V2
  return screenPointToCanvasPoint(pointerXY(e), { zoom: zoom.value, pan });
}

function onOuterDown() {
  // focus for keyboard shortcuts
  shellEl.value?.focus?.();
}

function onArtboardDown() {
  if (tool.value === "select") {
    applyCanvasSelection(clearCanvasSelection(currentCanvasSelection(), String(activePageId.value || "page_1")));
  }
}

// TM_CANVAS_EDITOR_DBLCLICK_ADD_TEXT_V1
function onArtboardDblClick(e) {
  if (tool.value !== "select") return;
  if (editingTextId.value) return;

  const art = e?.currentTarget;
  const rect = art?.getBoundingClientRect?.();
  if (!rect) return;

  const localX = (Number(e?.clientX || 0) - rect.left) / zoom.value;
  const localY = (Number(e?.clientY || 0) - rect.top) / zoom.value;

  pushHistory();
  const next = nodes.value.slice();
  const idNew = uid("t");
  next.push({
    id: idNew,
    type: "text",
    x: snap(Math.max(0, localX - 140)),
    y: snap(Math.max(0, localY - 28)),
    w: 320,
    h: 72,
    props: {
      text: "Nadpis",
      fontSize: 44,
      fontWeight: 900,
    },
  });
  setNodes(next);
  selectedId.value = idNew;

  nextTick(() => {
    const n = next.find((x) => String(x.id) === String(idNew));
    if (n) onNodeTextDblClick(n);
  });
}

function onStageDown(e) {
  if (tool.value !== "pan") return;
  const p = pointerXY(e);
  panning = {
    startX: p.x,
    startY: p.y,
    panX: pan.x,
    panY: pan.y,
  };
}

function onNodeDown(n, e) {
  if (
    editingTextId.value &&
    String(editingTextId.value) === String(n?.id || "")
  ) {
    return;
  }

  shellEl.value?.focus?.();
  applyCanvasSelection(
    reduceCanvasSelectionClick({
      elements: nodes.value,
      selection: currentCanvasSelection(),
      elementId: n.id,
      pageId: String(activePageId.value || "page_1"),
      shiftKey: !!e?.shiftKey,
      metaKey: !!e?.metaKey,
      ctrlKey: !!e?.ctrlKey,
    }),
  );

  if (tool.value !== "select") return;

  pushHistory();
  const p = pointerXY(e);
  dragging = {
    id: n.id,
    startX: p.x,
    startY: p.y,
    nodeX: Number(n.x || 0),
    nodeY: Number(n.y || 0),
  };
}

function onResizeHandleDown(n, corner, e) {
  shellEl.value?.focus?.();
  selectedId.value = n.id;

  if (tool.value !== "select") return;

  pushHistory();
  const p = pointerXY(e);
  const handleMap = { tl: "nw", tr: "ne", bl: "sw", br: "se" };
  resizing = {
    id: n.id,
    corner: handleMap[String(corner || "br")] || String(corner || "se"),
    startX: p.x,
    startY: p.y,
    nodeX: Number(n.x || 0),
    nodeY: Number(n.y || 0),
    nodeW: Number(n.w || 120),
    nodeH: Number(n.h || 80),
  };
}

function onWheelZoom(e) {
  if (!e.ctrlKey) return;
  e.preventDefault();
  const delta = e.deltaY > 0 ? -0.1 : 0.1;
  zoom.value = Math.max(0.2, Math.min(5, zoom.value + delta));
}

function onStageMove(e) {
  const p = pointerXY(e);

  if (panning) {
    const dx = p.x - panning.startX;
    const dy = p.y - panning.startY;
    pan.x = panning.panX + dx;
    pan.y = panning.panY + dy;
    return;
  }

  if (resizing) {
    const dx = (p.x - resizing.startX) / zoom.value;
    const dy = (p.y - resizing.startY) / zoom.value;

    const next = nodes.value.map((x) => {
      if (String(x.id) !== String(resizing.id)) return x;
      return resizeCanvasElement(
        {
          ...x,
          x: resizing.nodeX,
          y: resizing.nodeY,
          w: resizing.nodeW,
          h: resizing.nodeH,
        },
        resizing.corner,
        { dx, dy },
        { snapToGrid: snapToGrid.value, grid: 10, minSize: 40 },
      );
    });

    doc.value = { ...(doc.value || {}), nodes: next };
    dirty.value = true;
    return;
  }

  if (!dragging) return;
  const dx = (p.x - dragging.startX) / zoom.value;
  const dy = (p.y - dragging.startY) / zoom.value;

  const next = nodes.value.map((x) => {
    if (String(x.id) !== String(dragging.id)) return x;
    return moveCanvasElement(
      { ...x, x: dragging.nodeX, y: dragging.nodeY },
      { dx, dy },
      { snapToGrid: snapToGrid.value, grid: 10 },
    );
  });
  doc.value = { ...(doc.value || {}), nodes: next };
  dirty.value = true;
}

function onStageUp() {
  if (dragging) dragging = null;
  if (panning) panning = null;
  if (resizing) resizing = null;
}

/* ------------------------------
   Zoom helpers
-------------------------------- */
function zoomIn() {
  zoom.value = clamp(zoom.value + 0.1, 0.2, 3);
}
function zoomOut() {
  zoom.value = clamp(zoom.value - 0.1, 0.2, 3);
}
function zoomReset() {
  zoom.value = 1;
}

/* TM_CANVAS_WORKSPACE_AUTO_FIT_V9B */
let __tmCanvasResizeObserver = null;
let __tmCanvasFitRaf = 0;

function __tmViewportRect() {
  const outer = outerEl.value;
  if (!outer) return null;
  const r = outer.getBoundingClientRect();
  if (!r || r.width < 20 || r.height < 20) return null;
  return r;
}

function __tmDocSize() {
  return {
    w: Math.max(240, Number(meta.value?.w || 1080)),
    h: Math.max(240, Number(meta.value?.h || 1350)),
  };
}

function centerView() {
  const r = __tmViewportRect();
  const size = __tmDocSize();

  if (!r) {
    pan.x = 24;
    pan.y = 24;
    return;
  }

  const z = Math.max(0.05, Number(zoom.value || 1));
  pan.x = Math.round(Math.max(18, (r.width - size.w * z) / 2));
  pan.y = Math.round(Math.max(18, (r.height - size.h * z) / 2));
}

function centerStage() {
  centerView();
}

function fitStage() {
  fitToScreen();
}

function fitToScreen() {
  const r = __tmViewportRect();
  const size = __tmDocSize();
  if (!r) return;

  const pad = r.width <= 720 ? 24 : r.width <= 1100 ? 44 : 72;
  const fitted = fitCanvasViewport({
    viewportWidth: r.width,
    viewportHeight: r.height,
    canvasWidth: size.w,
    canvasHeight: size.h,
    padding: pad,
    minZoom: 0.12,
    maxZoom: 1.25,
  });

  zoom.value = Number(fitted.zoom.toFixed(3));

  nextTick(() => {
    centerView();
  });
}

function requestWorkspaceFit() {
  if (__tmCanvasFitRaf) cancelAnimationFrame(__tmCanvasFitRaf);
  __tmCanvasFitRaf = requestAnimationFrame(() => {
    __tmCanvasFitRaf = 0;
    fitToScreen();
  });
}
/* /TM_CANVAS_WORKSPACE_AUTO_FIT_V9B */



/* ------------------------------
   Keybinds
-------------------------------- */

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") spaceDown = true;
});

window.addEventListener("keyup", (e) => {
  if (e.code === "Space") spaceDown = false;
});

function onKeydown(e) {
  if (editingTextId.value) return;
  const key = String(e?.key || "").toLowerCase();
  const metaKey = !!(e?.metaKey || e?.ctrlKey);

  if (key === "escape") {
    selectedId.value = "";
    return;
  }

  if (key === "delete" || key === "backspace") {
    if (selectedNode.value) {
      e.preventDefault();
      removeSelected();
    }
    return;
  }

  if (metaKey && key === "d") {
    e.preventDefault();
    duplicateSelected();
    return;
  }

  if (metaKey && key === "z" && !e.shiftKey) {
    e.preventDefault();
    undo();
    return;
  }

  if (metaKey && ((key === "z" && e.shiftKey) || key === "y")) {
    e.preventDefault();
    redo();
    return;
  }
}

/* ------------------------------
   Export / Clipboard
-------------------------------- */
function exportJson() {
  exportOpen.value = true;
}

function downloadExport(format = "json") {
  const result = createCanvasExportByFormat(currentCanvasExportInput(), format);
  downloadCanvasExport(result);
}

async function downloadPng() {
  await downloadCanvasPngExport(currentCanvasExportInput(), { scale: 2 });
}
async function copyExport() {
  try {
    await navigator.clipboard.writeText(prettyDoc.value);
  } catch {
    // ignore
  }
}

/* ------------------------------
   Save (autosave PATCH)
-------------------------------- */
let t = null;

async function savePatch() {
  if (!dirty.value) return;
  saving.value = true;
  err.value = "";
  try {
    await CanvasAPI.patch(id, {
      title: title.value,
      doc: __tmToBackendDoc(),
      meta: meta.value,
    });
    dirty.value = false;
  } catch (e) {
    err.value = normErr(e);
  } finally {
    saving.value = false;
  }
}

function scheduleSave(ms = 900) {
  if (t) clearTimeout(t);
  t = setTimeout(() => savePatch(), ms);
}

async function forceSave() {
  await savePatch();
}

async function saveNow() {
  await savePatch();
}

watch(doc, () => scheduleSave(900), { deep: true });
watch(meta, () => {
  scheduleSave(900);
  requestWorkspaceFit();
}, { deep: true });
watch(title, () => scheduleSave(900));

onMounted(async () => {
  await load();
  __tmInjectDemoIfEmpty();
  await nextTick();
  fitToScreen();

  if (outerEl.value && typeof ResizeObserver !== "undefined") {
    __tmCanvasResizeObserver = new ResizeObserver(() => requestWorkspaceFit());
    __tmCanvasResizeObserver.observe(outerEl.value);
  }

  window.addEventListener("resize", requestWorkspaceFit, { passive: true });
});
onBeforeUnmount(() => {
  if (t) clearTimeout(t);
  if (__tmCanvasFitRaf) cancelAnimationFrame(__tmCanvasFitRaf);
  if (__tmCanvasResizeObserver) __tmCanvasResizeObserver.disconnect();
  window.removeEventListener("resize", requestWorkspaceFit);
});
</script>

<style scoped>
.tm-hiddenInput {
  display: none;
}

.tm-canvasEditor {
  height: calc(100dvh - 74px);
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  color: #0f172a;
  background: #eef2f7;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.tm-topbar {
  flex: 0 0 64px;
  min-height: 64px;
  display: grid;
  grid-template-columns: minmax(260px, 1fr) auto minmax(220px, 1fr);
  align-items: center;
  gap: 16px;
  padding: 0 18px;
  background: linear-gradient(90deg, #13c8c3 0%, #4776f6 54%, #8b5cf6 100%);
  color: #fff;
  box-shadow: 0 1px 0 rgba(15, 23, 42, 0.12);
}

.tm-brandBlock {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
}

.tm-brandMark {
  width: 38px;
  height: 38px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.18);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  font-weight: 950;
  font-size: 20px;
}

.tm-brandText {
  min-width: 0;
  display: grid;
  gap: 2px;
}

.tm-brandText span {
  font-size: 11px;
  font-weight: 950;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.82;
}

.tm-titleInput {
  width: min(520px, 38vw);
  border: 0;
  outline: 0;
  background: transparent;
  color: #fff;
  font-size: 18px;
  font-weight: 950;
}

.tm-titleInput::placeholder {
  color: rgba(255, 255, 255, 0.75);
}

.tm-contextBar {
  min-height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.17);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

.tm-contextBtn,
.tm-zoomBadge,
.tm-exportGroup button,
.tm-actionGrid button,
.tm-pageActions button {
  border: 0;
  border-radius: 999px;
  min-height: 32px;
  padding: 0 12px;
  cursor: pointer;
  font-weight: 850;
}

.tm-contextBtn,
.tm-zoomBadge {
  color: #fff;
  background: transparent;
}

.tm-contextBtn:hover,
.tm-zoomBadge:hover {
  background: rgba(255, 255, 255, 0.17);
}

.tm-contextBtn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.tm-zoomBadge {
  min-width: 68px;
  background: rgba(15, 23, 42, 0.18);
}

.tm-divider {
  width: 1px;
  height: 22px;
  background: rgba(255, 255, 255, 0.24);
}

.tm-topActions {
  justify-self: end;
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.tm-saveState {
  font-size: 12px;
  font-weight: 850;
  color: rgba(255, 255, 255, 0.86);
}

.tm-shareBtn {
  border: 0;
  min-height: 40px;
  padding: 0 18px;
  border-radius: 12px;
  background: #fff;
  color: #312e81;
  font-weight: 950;
  cursor: pointer;
  box-shadow: 0 12px 28px rgba(31, 41, 55, 0.18);
}

.tm-shareBtn:disabled {
  opacity: 0.62;
}

.tm-studioGrid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 72px 292px minmax(0, 1fr) 320px;
  overflow: hidden;
  background: #eef2f7;
}

.tm-appRail {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  padding: 12px 8px;
  background: #101215;
  border-right: 1px solid rgba(15, 23, 42, 0.18);
}

.tm-railItem {
  min-height: 58px;
  border: 0;
  border-radius: 14px;
  display: grid;
  place-items: center;
  gap: 3px;
  color: rgba(255, 255, 255, 0.74);
  background: transparent;
  cursor: pointer;
  font-weight: 850;
}

.tm-railItem span {
  font-size: 18px;
  line-height: 1;
}

.tm-railItem b {
  font-size: 10px;
  line-height: 1;
}

.tm-railItem:hover,
.tm-railItem.active {
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
}

    /* TM_CANVAS_MOBILE_SAVE_PUBLISH_V17_STYLE */
    .tm-mobileActionBtn {
      flex: 0 0 auto !important;
      min-width: 86px !important;
      min-height: 34px !important;
      border: 0 !important;
      border-radius: 12px !important;
      padding: 4px 10px !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 6px !important;
      color: #fff !important;
      font-weight: 950 !important;
      cursor: pointer !important;
      white-space: nowrap !important;
    }

    .tm-mobileActionBtn:disabled {
      opacity: .55 !important;
      cursor: not-allowed !important;
    }

    .tm-mobileActionBtn--save {
      background: linear-gradient(135deg, #0f766e, #14b8a6) !important;
    }

    .tm-mobileActionBtn--publish {
      background: linear-gradient(135deg, #f97316, #ec4899) !important;
    }
    /* /TM_CANVAS_MOBILE_SAVE_PUBLISH_V17_STYLE */

.tm-contentPanel,
.tm-inspector {
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-right: 1px solid rgba(15, 23, 42, 0.1);
}

.tm-inspector {
  border-right: 0;
  border-left: 1px solid rgba(15, 23, 42, 0.1);
}

.tm-panelHead {
  flex: 0 0 auto;
  min-height: 70px;
  display: flex;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid rgba(15, 23, 42, 0.08);
}

.tm-panelHead p {
  margin: 0;
  font-size: 18px;
  font-weight: 950;
  color: #0f172a;
}

.tm-panelHead small {
  display: block;
  margin-top: 2px;
  color: #64748b;
  font-size: 12px;
  font-weight: 750;
}

.tm-panelScroll,
.tm-inspectorSection {
  min-height: 0;
  overflow: auto;
  padding: 14px;
}

.tm-searchBox {
  height: 42px;
  display: flex;
  align-items: center;
  padding: 0 14px;
  border-radius: 12px;
  color: #64748b;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  font-weight: 750;
  margin-bottom: 16px;
}

.tm-panelSection {
  display: grid;
  gap: 10px;
  margin-bottom: 18px;
}

.tm-panelSection h3,
.tm-inspectorSection h3 {
  margin: 0 0 2px;
  color: #334155;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 950;
}

.tm-toolRow,
.tm-createCard,
.tm-templateCard,
.tm-uploadDrop,
.tm-pageTile,
.tm-layerRow {
  width: 100%;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #fff;
  color: #0f172a;
  cursor: pointer;
  text-align: left;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.tm-toolRow,
.tm-createCard {
  min-height: 62px;
  padding: 12px;
  display: grid;
  grid-template-columns: 34px 1fr;
  column-gap: 10px;
  align-items: center;
}

.tm-toolRow span,
.tm-createCard span {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: #f1f5f9;
  color: #334155;
  font-weight: 950;
}

.tm-toolRow b,
.tm-createCard b,
.tm-templateCard b,
.tm-pageTile b,
.tm-layerRow b {
  font-size: 14px;
  font-weight: 950;
}

.tm-toolRow small,
.tm-createCard small,
.tm-templateCard small,
.tm-pageTile small,
.tm-uploadDrop small {
  grid-column: 2;
  color: #64748b;
  font-size: 12px;
  font-weight: 700;
  margin-top: 2px;
}

.tm-toolRow:hover,
.tm-createCard:hover,
.tm-templateCard:hover,
.tm-uploadDrop:hover,
.tm-pageTile:hover,
.tm-layerRow:hover {
  border-color: #c4b5fd;
  box-shadow: 0 10px 30px rgba(99, 102, 241, 0.12);
}

.tm-toolRow.active,
.tm-pageTile.active,
.tm-layerRow.active {
  border-color: #7c3aed;
  background: #f5f3ff;
}

.tm-templateCard {
  padding: 12px;
  display: grid;
  gap: 8px;
}

.tm-templateCard i {
  display: block;
  height: 92px;
  border-radius: 12px;
  background:
    radial-gradient(circle at 30% 25%, rgba(20, 184, 166, 0.45), transparent 28%),
    radial-gradient(circle at 76% 20%, rgba(124, 58, 237, 0.42), transparent 28%),
    linear-gradient(135deg, #e0f2fe, #f5f3ff);
  border: 1px solid #e2e8f0;
}

.tm-uploadDrop {
  min-height: 126px;
  display: grid;
  place-items: center;
  gap: 4px;
  text-align: center;
  border-style: dashed;
  background: #f8fafc;
  margin-bottom: 12px;
}

.tm-uploadDrop span {
  font-size: 26px;
}

.tm-switchGrid,
.tm-pageActions,
.tm-actionGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.tm-switchGrid label {
  min-height: 38px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #334155;
  font-weight: 850;
}

.tm-emptyBox {
  padding: 14px;
  border-radius: 14px;
  color: #64748b;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-weight: 750;
}

.tm-pageActions {
  margin-bottom: 12px;
}

.tm-pageActions button,
.tm-actionGrid button,
.tm-exportGroup button {
  background: #f1f5f9;
  color: #0f172a;
}

.tm-pageActions button:hover,
.tm-actionGrid button:hover,
.tm-exportGroup button:hover {
  background: #e2e8f0;
}

.tm-pageActions button:disabled {
  opacity: 0.46;
}

.tm-pageTile {
  padding: 12px;
  display: grid;
  grid-template-columns: 54px 1fr;
  gap: 10px;
  align-items: center;
  margin-bottom: 10px;
}

.tm-pageTile span {
  width: 54px;
  height: 68px;
  border-radius: 8px;
  background:
    linear-gradient(rgba(15, 23, 42, 0.05) 1px, transparent 1px),
    #fff;
  background-size: 10px 10px;
  border: 1px solid #e2e8f0;
}

.tm-pageTile small {
  grid-column: 2;
}

.tm-stageShell {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #eef2f7;
}

.tm-stageTop {
  flex: 0 0 54px;
  min-height: 54px;
  padding: 9px 12px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  background: #f8fafc;
  border-bottom: 1px solid rgba(15, 23, 42, 0.1);
}

.tm-stageInfo,
.tm-exportGroup {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.tm-stageInfo span {
  min-height: 30px;
  display: inline-flex;
  align-items: center;
  padding: 0 11px;
  border-radius: 999px;
  background: #fff;
  color: #334155;
  border: 1px solid #e2e8f0;
  font-size: 12px;
  font-weight: 850;
}

.tm-stageViewport {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  background:
    linear-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 23, 42, 0.055) 1px, transparent 1px),
    #e6ebf2;
  background-size: 24px 24px;
}

.tm-stage {
  position: relative;
  width: max-content;
  height: max-content;
  min-width: 100%;
  min-height: 100%;
  padding: 72px;
  display: grid;
  place-items: start center;
  user-select: none;
}

.tm-artboard {
  position: relative;
  margin: 0 auto;
  background: #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.14);
  border-radius: 4px;
  overflow: hidden;
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.08),
    0 28px 80px rgba(15, 23, 42, 0.22);
}

.tm-node {
  position: absolute;
  box-sizing: border-box;
  cursor: move;
}

.tm-node.selected {
  outline: 2px solid #8b5cf6;
  outline-offset: 2px;
}

.tm-nodeText {
  width: 100%;
  height: 100%;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  white-space: pre-wrap;
  overflow: hidden;
  color: #111827;
}

.tm-nodeText.editing {
  padding: 0;
}

.tm-nodeTextEditor {
  width: 100%;
  height: 100%;
  min-height: 100%;
  resize: none;
  border: 0;
  outline: 0;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.96);
  color: #111827;
  font: inherit;
}

.tm-nodeRect,
.tm-nodeImage {
  width: 100%;
  height: 100%;
  display: block;
}

.tm-nodeImage {
  pointer-events: none;
  user-select: none;
}

.tm-handles {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.tm-handle {
  position: absolute;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  padding: 0;
  background: #8b5cf6;
  border: 2px solid #fff;
  box-shadow: 0 1px 6px rgba(15, 23, 42, 0.2);
  pointer-events: auto;
}

.tm-handle--tl { left: -7px; top: -7px; cursor: nwse-resize; }
.tm-handle--tr { right: -7px; top: -7px; cursor: nesw-resize; }
.tm-handle--bl { left: -7px; bottom: -7px; cursor: nesw-resize; }
.tm-handle--br { right: -7px; bottom: -7px; cursor: nwse-resize; }

.tm-startCard {
  position: absolute;
  left: 50%;
  top: 48%;
  transform: translate(-50%, -50%);
  width: min(360px, calc(100% - 44px));
  padding: 22px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(15, 23, 42, 0.1);
  box-shadow: 0 20px 70px rgba(15, 23, 42, 0.16);
  text-align: center;
}

.tm-startCard span {
  color: #7c3aed;
  font-size: 11px;
  font-weight: 950;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.tm-startCard h2 {
  margin: 8px 0 4px;
  color: #0f172a;
  font-size: 22px;
}

.tm-startCard p {
  margin: 0 0 14px;
  color: #64748b;
  font-weight: 700;
}

.tm-startCard button {
  margin: 3px;
  border: 0;
  border-radius: 999px;
  padding: 8px 11px;
  background: #eef2ff;
  color: #4338ca;
  font-weight: 950;
  cursor: pointer;
}

.tm-fieldGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.tm-fieldGrid label,
.tm-wideField {
  display: grid;
  gap: 6px;
  color: #475569;
  font-size: 12px;
  font-weight: 900;
}

.tm-fieldGrid input,
.tm-fieldGrid select,
.tm-wideField textarea {
  min-width: 0;
  width: 100%;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 10px;
  background: #f8fafc;
  color: #0f172a;
  outline: 0;
  font-weight: 800;
}

.tm-wideField {
  margin-top: 12px;
}

.tm-wideField textarea {
  min-height: 96px;
  resize: vertical;
}

.tm-actionGrid {
  margin-top: 12px;
}

.tm-layerRow {
  min-height: 42px;
  margin-top: 8px;
  padding: 8px 10px;
  display: grid;
  grid-template-columns: 26px 1fr;
  align-items: center;
  gap: 8px;
}

.tm-modal {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 16px;
}

.tm-modal__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.64);
}

.tm-modal__panel {
  position: relative;
  width: min(900px, 94vw);
  border-radius: 20px;
  padding: 16px;
  background: #fff;
  border: 1px solid rgba(15, 23, 42, 0.12);
  box-shadow: 0 30px 120px rgba(15, 23, 42, 0.34);
}

.tm-modal__title {
  font-weight: 950;
  margin-bottom: 10px;
}

.tm-modal__ta {
  width: 100%;
  min-height: 320px;
  border-radius: 14px;
  padding: 12px;
  background: #f8fafc;
  color: #0f172a;
  border: 1px solid #e2e8f0;
}

.tm-modal__actions {
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.tm-btn {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 9px 12px;
  background: #f8fafc;
  color: #0f172a;
  font-weight: 900;
  cursor: pointer;
}

.tm-btn--primary {
  background: linear-gradient(135deg, #2563eb, #7c3aed);
  color: #fff;
  border-color: transparent;
}

@media (max-width: 1280px) {
  .tm-studioGrid {
    grid-template-columns: 68px 260px minmax(0, 1fr) 280px;
  }

  .tm-contextBar {
    max-width: 420px;
    overflow-x: auto;
    justify-content: flex-start;
  }
}

@media (max-width: 1020px) {
  .tm-topbar {
    grid-template-columns: 1fr auto;
  }

  .tm-contextBar {
    grid-column: 1 / -1;
    order: 3;
    width: 100%;
    border-radius: 14px;
  }

  .tm-canvasEditor {
    height: auto;
    min-height: 100dvh;
    overflow: visible;
  }

  .tm-studioGrid {
    grid-template-columns: 64px minmax(0, 1fr);
    grid-template-rows: auto auto auto;
    overflow: visible;
  }

  .tm-contentPanel,
  .tm-stageShell,
  .tm-inspector {
    grid-column: 2;
  }

  .tm-appRail {
    grid-row: 1 / 4;
  }

  .tm-stageShell {
    min-height: 72dvh;
  }
}

@media (max-width: 720px) {
  .tm-topbar {
    min-height: auto;
    padding: 12px;
    display: grid;
    grid-template-columns: 1fr;
  }

  .tm-titleInput {
    width: 100%;
  }

  .tm-topActions {
    justify-self: stretch;
    justify-content: space-between;
  }

  .tm-studioGrid {
    grid-template-columns: 1fr;
  }

  .tm-appRail {
    position: sticky;
    top: 0;
    z-index: 4;
    grid-row: auto;
    flex-direction: row;
    overflow-x: auto;
    padding: 8px;
  }

  .tm-railItem {
    min-width: 64px;
  }

  .tm-contentPanel,
  .tm-stageShell,
  .tm-inspector {
    grid-column: 1;
  }

  .tm-stage {
    padding: 30px;
  }
}







/* TM_CANVAS_WORKSPACE_FINAL_V10 */
/* CanvasEditorView only: automatic workspace by device, no App.vue changes */
.tm-canvasEditor {
  width: 100% !important;
  max-width: 100% !important;
  height: calc(100dvh - 74px) !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

.tm-studioGrid,
.tm-stageShell,
.tm-stageViewport,
.tm-contentPanel,
.tm-inspector {
  min-width: 0 !important;
  min-height: 0 !important;
}

.tm-stageShell {
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
}

.tm-stageViewport {
  flex: 1 1 auto !important;
  width: 100% !important;
  height: 100% !important;
  overflow: auto !important;
  overscroll-behavior: contain;
}

.tm-stage {
  min-width: 100% !important;
  min-height: 100% !important;
  width: max-content !important;
  height: max-content !important;
  box-sizing: border-box !important;
  place-items: start center !important;
}

.tm-artboard {
  flex: 0 0 auto !important;
}

/* PC / notebook */
@media (min-width: 1101px) {
  .tm-studioGrid {
    flex: 1 1 auto !important;
    display: grid !important;
    grid-template-columns: 58px clamp(190px, 13vw, 250px) minmax(0, 1fr) clamp(190px, 13vw, 250px) !important;
    grid-template-rows: minmax(0, 1fr) !important;
    overflow: hidden !important;
  }

  .tm-appRail,
  .tm-contentPanel,
  .tm-stageShell,
  .tm-inspector {
    height: 100% !important;
    max-height: 100% !important;
    overflow: hidden !important;
  }

  .tm-panelScroll,
  .tm-inspectorSection {
    flex: 1 1 auto !important;
    overflow: auto !important;
  }

  .tm-stage {
    padding: clamp(14px, 2vw, 34px) !important;
  }
}

/* tablet */
@media (min-width: 721px) and (max-width: 1100px) {
  .tm-canvasEditor {
    height: calc(100dvh - 74px) !important;
  }

  .tm-topbar {
    flex: 0 0 auto !important;
    max-height: 118px !important;
    overflow: auto !important;
  }

  .tm-studioGrid {
    flex: 1 1 auto !important;
    display: grid !important;
    grid-template-columns: 54px minmax(170px, 225px) minmax(0, 1fr) !important;
    grid-template-rows: minmax(0, 1fr) minmax(128px, 20dvh) !important;
    overflow: hidden !important;
  }

  .tm-appRail {
    grid-column: 1 !important;
    grid-row: 1 / 3 !important;
    position: relative !important;
    top: auto !important;
    overflow-y: auto !important;
  }

  .tm-contentPanel {
    grid-column: 2 !important;
    grid-row: 1 / 3 !important;
    overflow: hidden !important;
  }

  .tm-stageShell {
    grid-column: 3 !important;
    grid-row: 1 !important;
  }

  .tm-inspector {
    grid-column: 3 !important;
    grid-row: 2 !important;
    overflow: hidden !important;
    border-left: 0 !important;
    border-top: 1px solid rgba(15, 23, 42, 0.1) !important;
  }

  .tm-stage {
    padding: 14px !important;
  }
}

/* telefon */
@media (max-width: 720px) {
  .tm-canvasEditor {
    height: calc(100dvh - 64px) !important;
  }

  .tm-topbar {
    flex: 0 0 auto !important;
    max-height: 96px !important;
    padding: 8px !important;
    overflow: auto !important;
  }

  .tm-contextBar {
    width: 100% !important;
    overflow-x: auto !important;
    justify-content: flex-start !important;
  }

  .tm-studioGrid {
    flex: 1 1 auto !important;
    display: grid !important;
    grid-template-columns: 1fr !important;
    grid-template-rows: 44px 74px minmax(0, 1fr) 74px !important;
    overflow: hidden !important;
  }

  .tm-appRail {
    grid-column: 1 !important;
    grid-row: 1 !important;
    position: relative !important;
    top: auto !important;
    z-index: 1 !important;
    flex-direction: row !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
    padding: 4px !important;
    border-right: 0 !important;
    border-bottom: 1px solid rgba(15, 23, 42, 0.14) !important;
  }

  .tm-railItem {
    min-width: 56px !important;
    min-height: 36px !important;
    border-radius: 10px !important;
  }

  .tm-contentPanel {
    grid-column: 1 !important;
    grid-row: 2 !important;
    overflow: hidden !important;
    border-right: 0 !important;
    border-bottom: 1px solid rgba(15, 23, 42, 0.1) !important;
  }

  .tm-contentPanel .tm-panelHead,
  .tm-inspector .tm-panelHead {
    display: none !important;
  }

  .tm-panelScroll,
  .tm-inspectorSection {
    padding: 6px !important;
    overflow: auto !important;
  }

  .tm-createCard,
  .tm-toolRow,
  .tm-templateCard,
  .tm-pageTile,
  .tm-layerRow {
    min-height: 38px !important;
    padding: 6px !important;
  }

  .tm-stageShell {
    grid-column: 1 !important;
    grid-row: 3 !important;
  }

  .tm-stageTop {
    min-height: 32px !important;
    flex: 0 0 32px !important;
    padding: 4px 6px !important;
    overflow-x: auto !important;
  }

  .tm-stage {
    padding: 8px !important;
  }

  .tm-inspector {
    grid-column: 1 !important;
    grid-row: 4 !important;
    overflow: hidden !important;
    border-left: 0 !important;
    border-top: 1px solid rgba(15, 23, 42, 0.1) !important;
  }
}
/* /TM_CANVAS_WORKSPACE_FINAL_V10 */








/* TM_CANVAS_MOBILE_FUNCTION_DROPDOWN_V15 */
/* Mobile only: compact function menu above workspace */
@media (max-width: 720px) {
  .tm-topbar {
    display: none !important;
  }

  .tm-canvasEditor {
    height: calc(100dvh - 64px) !important;
    overflow: hidden !important;
  }

  .tm-studioGrid {
    position: relative !important;
    height: 100% !important;
    display: grid !important;
    grid-template-columns: 1fr !important;
    grid-template-rows: 44px minmax(0, 1fr) !important;
    overflow: hidden !important;
  }

  .tm-appRail {
    grid-column: 1 !important;
    grid-row: 1 !important;
    position: relative !important;
    top: auto !important;
    z-index: 8 !important;
    display: flex !important;
    flex-direction: row !important;
    gap: 6px !important;
    min-height: 44px !important;
    max-height: 44px !important;
    padding: 4px 6px !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
    background: rgba(15, 23, 42, 0.96) !important;
    border-right: 0 !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
  }

  .tm-railItem {
    flex: 0 0 auto !important;
    min-width: 58px !important;
    min-height: 34px !important;
    border-radius: 12px !important;
    padding: 4px 8px !important;
    color: rgba(255,255,255,.82) !important;
  }

  .tm-railItem.active {
    background: linear-gradient(135deg, #7c3aed, #2563eb) !important;
    color: #fff !important;
  }

  .tm-contentPanel {
    position: absolute !important;
    left: 8px !important;
    right: 8px !important;
    top: 50px !important;
    z-index: 9 !important;
    height: auto !important;
    max-height: 132px !important;
    display: flex !important;
    overflow: hidden !important;
    border-radius: 18px !important;
    border: 1px solid rgba(15, 23, 42, 0.12) !important;
    box-shadow: 0 20px 60px rgba(15, 23, 42, 0.22) !important;
    background: rgba(255, 255, 255, 0.96) !important;
    backdrop-filter: blur(18px) !important;
    -webkit-backdrop-filter: blur(18px) !important;
  }

  .tm-contentPanel .tm-panelHead {
    display: none !important;
  }

  .tm-panelScroll {
    width: 100% !important;
    max-height: 132px !important;
    display: flex !important;
    flex-direction: row !important;
    align-items: stretch !important;
    gap: 8px !important;
    padding: 8px !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
  }

  .tm-panelSection {
    display: flex !important;
    flex-direction: row !important;
    gap: 8px !important;
    margin: 0 !important;
  }

  .tm-panelSection h3,
  .tm-searchBox,
  .tm-switchGrid {
    display: none !important;
  }

  .tm-createCard,
  .tm-toolRow,
  .tm-templateCard,
  .tm-pageTile,
  .tm-uploadDrop,
  .tm-layerRow {
    flex: 0 0 136px !important;
    min-width: 136px !important;
    max-width: 136px !important;
    min-height: 70px !important;
    max-height: 92px !important;
    padding: 8px !important;
    border-radius: 16px !important;
    overflow: hidden !important;
  }

  .tm-stageShell {
    grid-column: 1 !important;
    grid-row: 2 !important;
    min-height: 0 !important;
    overflow: hidden !important;
  }

  .tm-stageTop {
    display: none !important;
  }

  .tm-stageViewport {
    height: 100% !important;
    overflow: auto !important;
  }

  .tm-stage {
    padding: 8px !important;
  }

  .tm-inspector {
    display: none !important;
  }
}
/* /TM_CANVAS_MOBILE_FUNCTION_DROPDOWN_V15 */


/* TM_CANVAS_MOBILE_DROPDOWN_V16_CSS */
/* Mobile only: real dropdown function tray, workspace stays primary */
@media (max-width: 720px) {
  .tm-mobileToolsToggle {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 6px !important;
    flex: 0 0 auto !important;
    min-width: 94px !important;
    min-height: 34px !important;
    border: 0 !important;
    border-radius: 14px !important;
    padding: 4px 10px !important;
    color: #fff !important;
    background: linear-gradient(135deg, #7c3aed, #2563eb) !important;
    font-weight: 950 !important;
    box-shadow: 0 10px 26px rgba(37, 99, 235, 0.28) !important;
  }

  .tm-studioGrid {
    grid-template-rows: 44px minmax(0, 1fr) !important;
  }

  .tm-appRail {
    overflow-x: auto !important;
    overflow-y: hidden !important;
  }

  .tm-contentPanel {
    display: none !important;
  }

  .tm-studioGrid.toolsOpen .tm-contentPanel {
    display: flex !important;
    position: absolute !important;
    left: 8px !important;
    right: 8px !important;
    top: 50px !important;
    z-index: 20 !important;
    max-height: min(52dvh, 360px) !important;
    border-radius: 22px !important;
    background: rgba(255,255,255,.98) !important;
    box-shadow: 0 24px 80px rgba(15,23,42,.28) !important;
    overflow: hidden !important;
  }

  .tm-studioGrid.toolsOpen .tm-panelScroll {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px !important;
    padding: 10px !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    max-height: min(52dvh, 360px) !important;
  }

  .tm-studioGrid.toolsOpen .tm-panelSection {
    display: contents !important;
  }

  .tm-studioGrid.toolsOpen .tm-createCard,
  .tm-studioGrid.toolsOpen .tm-toolRow,
  .tm-studioGrid.toolsOpen .tm-templateCard,
  .tm-studioGrid.toolsOpen .tm-pageTile,
  .tm-studioGrid.toolsOpen .tm-uploadDrop {
    min-width: 0 !important;
    max-width: none !important;
    width: 100% !important;
    min-height: 78px !important;
    max-height: none !important;
  }

  .tm-stageShell {
    grid-row: 2 !important;
  }
}

@media (min-width: 721px) {
  .tm-mobileToolsToggle {
    display: none !important;
  }
}
/* /TM_CANVAS_MOBILE_DROPDOWN_V16_CSS */
</style>
