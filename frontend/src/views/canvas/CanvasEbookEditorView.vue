<template>
  <div
    class="tm-eb"
    :class="[
        `is-${editorDeviceMode}`,
        {
          'is-mobile': isMobileEditor,
          'is-tablet': isTabletEditor,
          'is-desktop': isDesktopEditor,
          'is-wide': isWideEditor,
          'is-mobile-preview': activeMobileEditorSection === 'preview',
          'is-mobile-setup': activeMobileEditorSection === 'setup',
          'is-mobile-templates': activeMobileEditorSection === 'templates',
          'is-mobile-page': activeMobileEditorSection === 'page',
        },
      ]"
  >
    <input
      id="tm-ebook-image-upload-input"
      type="file"
      accept="image/*"
      style="display: none"
      @change="onEbookImagePicked"
    />

    <!-- TM_EBOOK_FILE_IMPORT_INPUT_V3 -->
    <input
      id="tm-ebook-file-import-input"
      type="file"
      style="display: none"
      @change="onEbookFilePicked"
    />
    <header class="tm-ebTop">
      <div class="tm-ebTop__left">
        <button
          class="tm-btn tm-btn--ghost"
          type="button"
          @click="goToEbookDrafts"
        >
          ← Zpět do Canvasu
        </button>

        <div class="tm-ebHead">
          <div class="tm-ebBadge">E-BOOK EDITOR</div>
          <input
            v-model="book.title"
            class="tm-ebTitle"
            type="text"
            placeholder="Název e-booku"
          />
          <div class="tm-ebMeta">
            <span class="tm-pill">{{ pages.length }} stran</span>
            <span class="tm-pill">{{ chapters.length }} kapitol</span>
            <span class="tm-pill">{{ activePreset.title }}</span>
          </div>
        </div>
      </div>

      <!-- TM_EBOOK_COMPACT_APPLE_TOOLBAR_V1 -->
      <div class="tm-ebTop__right tm-ebTop__right--compact">
          <!-- TM_EBOOK_FILE_IMPORT_TOPBAR_V3 -->
          <button
            class="tm-btn tm-btn--primary"
            type="button"
            @click="openEbookFileImporter"
          >
            📥 Nahrát e-book ze zařízení
          </button>

        <button
          class="tm-btn tm-btn--ghost"
          type="button"
          @click="goToEbookDrafts"
        >
          📚 Rozepsané knihy
        </button>

        <button
          class="tm-btn tm-btn--ghost"
          type="button"
          @click="saveDraftManually"
        >
          Uložit
        </button>

        <button
          class="tm-btn tm-btn--ghost"
          type="button"
          @click="loadDraft"
        >
          Načíst
        </button>

        <button
          class="tm-btn tm-btn--ghost"
          type="button"
          @click="restoreBackupDraft"
        >
          Obnovit
        </button>

        <button
          class="tm-btn tm-btn--primary"
          type="button"
          @click="exportPdf"
        >
          Export PDF
        </button>

        <button
          class="tm-btn tm-btn--success"
          type="button"
          @click="goToFinalize"
        >
          Dokončit
        </button>
          <!-- TM_EBOOK_RESET_BOOK_BUTTON_V5 -->
          <button
            class="tm-btn tm-btn--ghost"
            type="button"
            @click="resetEbookEditor"
          >
            ♻️ Resetovat knihu
          </button>


        <button
          class="tm-btn tm-btn--primary"
          type="button"
          @click="publishEbook"
        >
          Publikovat
        </button>
      </div>

      <div class="tm-ebAutosave">
        <span v-if="autosaveState.saving">Ukládám draft…</span>
        <span v-else-if="autosaveState.syncing">Synchronizuji na server…</span>
        <span v-else-if="autosaveState.error">{{ autosaveState.error }}</span>
        <span v-else-if="autosaveState.saved && autosaveState.lastServerSavedAt"
          >Uloženo lokálně i na server</span
        >
        <span v-else-if="autosaveState.saved">Uloženo lokálně</span>
      </div>
    </header>

    <div v-if="recoveryState.restored" class="tm-ebRecoveryBanner">
      {{ recoveryState.message }}
    </div>

      <!-- TM_EBOOK_MOBILE_COMMAND_MENU_V1 -->
      <nav class="tm-ebMobileCommand" aria-label="Mobilní menu editoru">
        <button
          v-for="item in mobileEditorSections"
          :key="item.id"
          type="button"
          class="tm-ebMobileCommand__btn"
          :class="{ 'is-active': activeMobileEditorSection === item.id }"
          @click="activeMobileEditorSection = item.id"
        >
          <span>{{ item.icon }}</span>
          <strong>{{ item.label }}</strong>
        </button>
      </nav>

    <!-- TM_EBOOK_STUDIO_PUBLIC_DOMAIN_V1 -->
    <section class="tm-ebStudioIntro tm-ebMobileSection tm-ebMobileSection--templates">
      <div class="tm-ebStudioIntro__copy">
        <span class="tm-ebStudioIntro__badge">📚 Editor Studio</span>
        <h2>Začni z předlohou, ne z prázdné stránky</h2>
        <p>
          Vyber si legální ukázkovou public-domain předlohu, uprav text,
          přidej vlastní obálku, nabídku a publikuj e-book jako digitální produkt.
        </p>
      </div>

      <div class="tm-ebStudioIntro__templates">
        <button
          v-for="tpl in publicDomainEbookTemplates"
          :key="tpl.id"
          type="button"
          class="tm-ebStudioTpl"
          :class="{ 'is-active': activeEbookDocTemplateId === tpl.id }"
          @click="applyPublicDomainEbookTemplate(tpl)"
        >
          <span class="tm-ebStudioTpl__license">{{ tpl.license }}</span>
          <strong>{{ tpl.title }}</strong>
          <small>{{ tpl.description }}</small>
        </button>
      </div>
    </section>


    <!-- TM_EBOOK_FREE_EBOOK_SOURCES_V1 -->
    <section class="tm-ebFreeSources tm-ebMobileSection tm-ebMobileSection--templates" aria-label="Legální zdroje e-booků zdarma">
      <div class="tm-ebFreeSources__copy">
        <span class="tm-ebFreeSources__badge">📚 Legální knihovny zdarma</span>
        <h2>Nemáš obsah? Začni s hotovou knihou zdarma.</h2>
        <p>
          Rychlý start pro e-book studio: otevři ověřený zdroj, stáhni public-domain
          nebo volně licencovaný text a uprav ho do vlastní knihy.
        </p>
      </div>

      <div class="tm-ebFreeSources__grid">
        <a class="tm-ebFreeSourceCard" href="https://www.gutenberg.org/" target="_blank" rel="noopener noreferrer">
          <span>🌍</span>
          <strong>Project Gutenberg</strong>
          <small>75 000+ public-domain knih</small>
        </a>

        <a class="tm-ebFreeSourceCard" href="https://www.mlp.cz/cz/eknihy" target="_blank" rel="noopener noreferrer">
          <span>🇨🇿</span>
          <strong>Městská knihovna Praha</strong>
          <small>České e-knihy zdarma</small>
        </a>

        <a class="tm-ebFreeSourceCard" href="https://standardebooks.org/ebooks" target="_blank" rel="noopener noreferrer">
          <span>✨</span>
          <strong>Standard Ebooks</strong>
          <small>Moderně formátované klasiky</small>
        </a>

        <a class="tm-ebFreeSourceCard" href="https://cs.wikisource.org/wiki/Wikizdroje:Hlavn%C3%AD_strana" target="_blank" rel="noopener noreferrer">
          <span>📖</span>
          <strong>Wikizdroje</strong>
          <small>Volná díla a svobodné texty</small>
        </a>
      </div>
    </section>

    <main class="tm-ebShell">
      <aside class="tm-ebSide tm-ebMobileSection tm-ebMobileSection--setup">
        <section class="tm-card">
          <div class="tm-card__title">Základ knihy</div>

          <label class="tm-field">
            <span>Název</span>
            <input v-model="book.title" type="text" />
          </label>

          <label class="tm-field">
            <span>Podnázev</span>
            <input v-model="book.subtitle" type="text" />
          </label>

          <label class="tm-field">
            <span>Autor</span>
            <input v-model="book.author" type="text" />
          </label>
        </section>

        <section class="tm-card">
          <div class="tm-card__title">Formát</div>

          <button
            v-for="preset in Array.isArray(pagePresets)
              ? pagePresets.filter(Boolean)
              : []"
            :key="String(preset?.id || '')"
            type="button"
            class="tm-sideCard"
            :class="{ 'is-active': preset.id === book.pagePresetId }"
            @click="book.pagePresetId = preset.id"
          >
            <div class="tm-sideCard__title">{{ preset.title }}</div>
            <div class="tm-sideCard__desc">
              {{ preset.desc }} · {{ preset.w }}×{{ preset.h }}
            </div>
          </button>
        </section>

        <section class="tm-card">
          <!-- TM_EBOOK_BOOK_TEMPLATES_V1_UI -->
          <div class="tm-card__title">Šablony knih</div>

          <button
            v-for="tpl in Array.isArray(bookTemplates)
              ? bookTemplates.filter(Boolean)
              : []"
            :key="String(tpl?.id || '')"
            type="button"
            class="tm-sideCard"
            :class="{ 'is-active': tpl.id === activeBookTemplateId }"
            @click="applyBookTemplate(tpl)"
          >
            <div class="tm-sideCard__title">{{ tpl.title }}</div>
            <div class="tm-sideCard__desc">{{ tpl.desc }}</div>
          </button>
          <!-- TM_EBOOK_TEMPLATE_OUTLINE_V2_UI -->
          <div class="tm-pageActions">
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="generateTemplateOutline"
              :disabled="!activeBookTemplate"
            >
              Generovat osnovu
            </button>
          </div>
        </section>
        <section class="tm-card">
          <!-- TM_EBOOK_DOC_TEMPLATES_V4_GROUPED_UI -->
          <div class="tm-card__title">Hotové knihy</div>

          <template v-for="group in ebookTemplateGroups" :key="group.id">
            <div
              class="tm-card__title"
              style="font-size: 12px; margin: 12px 0 8px; opacity: 0.72"
            >
              {{ group.label }}
            </div>

            <button
              v-for="tpl in group.items"
              :key="String(group.id + '-' + (tpl?.id || ''))"
              type="button"
              class="tm-sideCard"
              :class="{ 'is-active': tpl.id === activeEbookDocTemplateId }"
              @click="applyEbookDocTemplate(tpl)"
            >
              <div class="tm-sideCard__title">
                {{ tpl.title }}
                <small>· {{ tpl?.book?.coverBadge || "E-book" }}</small>
              </div>
              <div class="tm-sideCard__desc">{{ tpl.description }}</div>
            </button>
          </template>
        </section>
        <section class="tm-card">
          <!-- TM_EBOOK_DRAFTS_SIDEBAR_V3 -->
          <div class="tm-card__title">Rozepsané knihy</div>

          <div
            v-if="!ebookDraftListItems.length"
            class="tm-sideCard__desc"
            style="opacity: 0.72"
          >
            Zatím tu není žádná rozepsaná kniha.
          </div>

          <article
            v-for="draft in ebookDraftListItems"
            :key="String(draft?.draftId || '')"
            class="tm-sideCard"
            :class="{
              'is-active':
                String(draft?.draftId || '') === String(activeDraftId || ''),
            }"
          >
            <div class="tm-sideCard__title">
              {{ draft.title || "Bez názvu" }}
            </div>

            <div class="tm-sideCard__desc">
              {{ draft.author || "Bez autora" }}
              <span v-if="draft.coverBadge">· {{ draft.coverBadge }}</span>
            </div>

            <div
              class="tm-sideCard__desc"
              style="margin-top: 6px; font-size: 12px; opacity: 0.78"
            >
              {{ Number(draft.chapterCount || 0) }} kapitol ·
              {{ Number(draft.pageCount || 0) }} stran ·
              {{ Number(draft.wordCount || 0) }} slov
            </div>

            <div
              class="tm-sideCard__desc"
              style="margin-top: 4px; font-size: 12px; opacity: 0.66"
            >
              Uloženo {{ formatDraftDate(draft.updatedAt || draft.savedAt) }}
            </div>

            <div class="tm-pageActions" style="margin-top: 10px">
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="loadDraftById(draft.draftId)"
              >
                Načíst
              </button>
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="removeDraftById(draft.draftId)"
              >
                Smazat
              </button>
            </div>
          </article>
        </section>

        <section class="tm-card">
          <div class="tm-card__title">Obálka knihy</div>

          <label class="tm-field">
            <span>Badge na obálce</span>
            <input
              v-model="book.coverBadge"
              type="text"
              placeholder="Např. E-book / Román / Business"
            />
          </label>

          <label class="tm-field">
            <span>Hřbet knihy</span>
            <input
              v-model="book.spineTitle"
              type="text"
              placeholder="Text na hřbetu"
            />
          </label>

          <label class="tm-field">
            <span>URL obrázku obálky</span>
            <input
              v-model="book.coverImage"
              type="text"
              placeholder="https://... obrázek obálky"
            />
          </label>
          <div class="tm-ebUploadQuick">
            <button
              class="tm-btn tm-btn--primary tm-btn--upload"
              type="button"
              @click="openImagePicker('cover')"
            >
              📁 Nahrát obálku ze zařízení
            </button>
          </div>

          <EbookMediaPanel
            kind="cover"
            title="Média obálky"
            :cover-image="book.coverImage"
            @pick="(payload) => __tm_handleMediaPanelPick('cover', payload)"
            @remove="removeCurrentImageTarget"
            @update:coverImage="book.coverImage = $event"
          />

          <label class="tm-field">
            <span
              >Overlay obálky:
              {{ Number(book.coverOverlay || 0).toFixed(2) }}</span
            >
            <input
              v-model.number="book.coverOverlay"
              type="range"
              min="0"
              max="0.92"
              step="0.01"
            />
          </label>

          <label class="tm-field">
            <span>Zadní obálka / anotace</span>
            <textarea
              v-bind="textAssistAttrs"
              v-model="book.backCoverText"
              rows="6"
              placeholder="Sem přijde anotace, benefit pro čtenáře, krátký prodejní text nebo text zadní strany knihy."
            ></textarea>
          </label>
        </section>

        <!-- TM_EBOOK_PRODUCT_PREVIEW_V3 -->
        <section class="tm-card">
          <div class="tm-card__title">Produktový náhled</div>

          <div class="tm-ebProductPreview">
            <div class="tm-ebProductPreview__grid">
              <div
                class="tm-ebMiniBook tm-ebMiniBook--front"
                :class="[book.coverImage ? 'has-image' : 'no-image']"
                :style="{
                  background: book.coverImage
                    ? undefined
                    : book.useGradientBackground
                      ? 'linear-gradient(135deg, ' +
                        (book.pageBackground || '#111827') +
                        ', ' +
                        (book.pageBackground2 || '#1f2937') +
                        ')'
                      : book.pageBackground || '#111827',
                  color: book.textColor || '#ffffff',
                }"
              >
                <div
                  v-if="book.coverImage"
                  class="tm-ebMiniBook__bg"
                  :style="{ backgroundImage: 'url(' + book.coverImage + ')' }"
                ></div>
                <div
                  class="tm-ebMiniBook__overlay"
                  :style="{
                    opacity: String(
                      Math.max(
                        0,
                        Math.min(0.92, Number(book.coverOverlay ?? 0.22)),
                      ),
                    ),
                  }"
                ></div>

                <div class="tm-ebMiniBook__body">
                  <div class="tm-ebMiniBook__badge">
                    {{ book.coverBadge || "E-book" }}
                  </div>
                  <div class="tm-ebMiniBook__title">
                    {{ book.title || "Název knihy" }}
                  </div>
                  <div class="tm-ebMiniBook__subtitle">
                    {{ book.subtitle || "Podnázev / claim / benefit" }}
                  </div>
                  <div class="tm-ebMiniBook__author">
                    {{ book.author || "Autor" }}
                  </div>
                </div>

                <div class="tm-ebMiniBook__spine">
                  {{ book.spineTitle || book.title || "Název knihy" }}
                </div>
              </div>

              <div
                class="tm-ebMiniBook tm-ebMiniBook--back"
                :class="[book.coverImage ? 'has-image' : 'no-image']"
                :style="{
                  background: book.coverImage
                    ? undefined
                    : book.useGradientBackground
                      ? 'linear-gradient(135deg, ' +
                        (book.pageBackground2 || '#1f2937') +
                        ', ' +
                        (book.pageBackground || '#111827') +
                        ')'
                      : book.pageBackground2 ||
                        book.pageBackground ||
                        '#1f2937',
                  color: book.textColor || '#ffffff',
                }"
              >
                <div
                  v-if="book.coverImage"
                  class="tm-ebMiniBook__bg"
                  :style="{ backgroundImage: 'url(' + book.coverImage + ')' }"
                ></div>
                <div
                  class="tm-ebMiniBook__overlay"
                  :style="{
                    opacity: String(
                      Math.max(
                        0,
                        Math.min(0.92, Number(book.coverOverlay ?? 0.22)),
                      ),
                    ),
                  }"
                ></div>

                <div class="tm-ebMiniBook__body tm-ebMiniBook__body--back">
                  <div class="tm-ebMiniBook__backLabel">Zadní obálka</div>
                  <div class="tm-ebMiniBook__backText">
                    {{
                      book.backCoverText ||
                      "Sem přijde anotace, benefit pro čtenáře nebo zadní text knihy."
                    }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="tm-card">
          <div class="tm-card__title">Barvy</div>

          <div class="tm-colorGrid">
            <button
              v-for="color in themeColors"
              :key="color"
              type="button"
              class="tm-colorSwatch"
              :style="{ background: color }"
              @click="book.primary = color"
            ></button>
          </div>

          <label class="tm-field">
            <span>Primární barva</span>
            <div class="tm-colorInputRow">
              <input v-model="book.primary" type="text" />
              <input
                v-model="book.primary"
                type="color"
                class="tm-colorInput"
              />
            </div>
          </label>

          <label class="tm-field">
            <span>Barva textu</span>
            <div class="tm-colorInputRow">
              <input v-model="book.textColor" type="text" />
              <input
                v-model="book.textColor"
                type="color"
                class="tm-colorInput"
              />
            </div>
          </label>

          <label class="tm-field">
            <span>Tlumený text</span>
            <div class="tm-colorInputRow">
              <input v-model="book.textMuted" type="text" />
              <input
                v-model="book.textMuted"
                type="color"
                class="tm-colorInput"
              />
            </div>
          </label>

          <label class="tm-field">
            <span>Pozadí stránky 1</span>
            <div class="tm-colorInputRow">
              <input v-model="book.pageBackground" type="text" />
              <input
                v-model="book.pageBackground"
                type="color"
                class="tm-colorInput"
              />
            </div>
          </label>

          <label class="tm-field">
            <span>Pozadí stránky 2</span>
            <div class="tm-colorInputRow">
              <input v-model="book.pageBackground2" type="text" />
              <input
                v-model="book.pageBackground2"
                type="color"
                class="tm-colorInput"
              />
            </div>
          </label>

          <label class="tm-checkRow">
            <input v-model="book.useGradientBackground" type="checkbox" />
            <span>Gradient pozadí stránky</span>
          </label>

          <label class="tm-field">
            <span>Stín stránky: {{ book.pageShadow }} px</span>
            <input
              v-model.number="book.pageShadow"
              type="range"
              min="0"
              max="60"
              step="1"
            />
          </label>

          <label class="tm-field">
            <span>Zaoblení stránky: {{ book.pageRadius }} px</span>
            <input
              v-model.number="book.pageRadius"
              type="range"
              min="0"
              max="40"
              step="1"
            />
          </label>

          <label class="tm-field">
            <span
              >Intenzita primární barvy ve stínu: {{ book.primaryShadow }}</span
            >
            <input
              v-model.number="book.primaryShadow"
              type="range"
              min="0"
              max="0.5"
              step="0.01"
            />
          </label>
        </section>

        <section class="tm-card">
          <div class="tm-card__title">Typografie</div>

          <label class="tm-field">
            <span>Styl nadpisů</span>
            <select v-model="book.headingFont">
              <option value="Inter">Inter</option>
              <option value="Poppins">Poppins</option>
              <option value="Montserrat">Montserrat</option>
              <option value="Playfair Display">Playfair Display</option>
              <option value="Merriweather">Merriweather</option>
              <option value="Lora">Lora</option>
              <option value="Oswald">Oswald</option>
              <option value="Raleway">Raleway</option>
            </select>
          </label>

          <label class="tm-field">
            <span>Styl běžného textu</span>
            <select v-model="book.bodyFont">
              <option value="Inter">Inter</option>
              <option value="Georgia">Georgia</option>
              <option value="Merriweather">Merriweather</option>
              <option value="Lora">Lora</option>
              <option value="Arial">Arial</option>
              <option value="Helvetica">Helvetica</option>
              <option value="Times New Roman">Times New Roman</option>
              <option value="Open Sans">Open Sans</option>
            </select>
          </label>

          <div class="tm-ebTypeGrid">
            <label class="tm-field">
              <span>Velikost nadpisu</span>
              <input
                v-model.number="book.headingSize"
                type="number"
                min="20"
                max="96"
              />
            </label>

            <label class="tm-field">
              <span>Velikost textu</span>
              <input
                v-model.number="book.bodySize"
                type="number"
                min="12"
                max="32"
              />
            </label>

            <label class="tm-field">
              <span>Tloušťka nadpisu</span>
              <select v-model="book.headingWeight">
                <option value="600">600</option>
                <option value="700">700</option>
                <option value="800">800</option>
                <option value="900">900</option>
              </select>
            </label>

            <label class="tm-field">
              <span>Tloušťka textu</span>
              <select v-model="book.bodyWeight">
                <option value="400">400</option>
                <option value="500">500</option>
                <option value="600">600</option>
              </select>
            </label>

            <label class="tm-field">
              <span>Výška řádku</span>
              <input
                v-model.number="book.lineHeight"
                type="number"
                min="1.2"
                max="2.4"
                step="0.1"
              />
            </label>

            <label class="tm-field">
              <span>Rozestupy písmen</span>
              <input
                v-model="book.letterSpacing"
                type="text"
                placeholder="např. 0px / 0.3px / 1px"
              />
            </label>
          </div>

          <div class="tm-ebTypePresets">
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="applyTypographyPreset('modern')"
            >
              Moderní
            </button>
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="applyTypographyPreset('book')"
            >
              Kniha
            </button>
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="applyTypographyPreset('magazine')"
            >
              Magazín
            </button>
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="applyTypographyPreset('elegant')"
            >
              Elegantní
            </button>
          </div>
        </section>

        <section class="tm-card">
          <div class="tm-card__title">Stránky</div>

          <div class="tm-pageActions">
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="addTextPage"
            >
              + Strana
            </button>
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="duplicateActivePage"
              :disabled="!activePage"
            >
              Duplikovat
            </button>
          </div>

          <button
            v-for="(page, index) in safePages"
            :key="String(page?.id || '')"
            type="button"
            class="tm-pageItem"
            :class="{
              'is-active': (page?.id || '') === activePageId,
              'is-dragging': draggedPageId === (page?.id || ''),
              'is-drop-target': dropPageId === (page?.id || ''),
            }"
            draggable="true"
            @dragstart="onPageDragStart(page?.id || '')"
            @dragover.prevent="onPageDragOver(page?.id || '')"
            @drop.prevent="onPageDrop(page?.id || '')"
            @dragend="onPageDragEnd"
            @click="selectPage(page?.id || '')"
          >
            <div class="tm-pageItem__top">
              <span class="tm-pageItem__num">{{ index + 1 }}</span>
              <span class="tm-pageItem__kind">{{
                kindLabel(page?.kind || "text")
              }}</span>
            </div>
            <div class="tm-pageItem__title">
              {{ page.title || fallbackPageTitle(page, index) }}
            </div>
          </button>
        </section>
      </aside>

      <section class="tm-ebStage tm-ebMobileSection tm-ebMobileSection--preview">
        <div class="tm-ebStage__toolbar">
          <span class="tm-pill">Živý náhled</span>
          <span class="tm-pill">Primární: {{ book.primary }}</span>
          <span class="tm-pill">Písmo: {{ book.bodyFont }}</span>
          <span class="tm-pill"
            >Aktivní: {{ activePage ? kindLabel(activePage.kind) : "—" }}</span
          >

          <!-- TM_EBOOK_STAGE_VISIBLE_UPLOAD_V1 -->
          <button
            class="tm-btn tm-btn--primary tm-btn--sm tm-ebStageUploadBtn"
            type="button"
            @click="
              activePage?.kind === 'gallery'
                ? openImagePicker('gallery')
                : activePage?.kind === 'author'
                  ? openImagePicker('author')
                  : activePage?.kind === 'image'
                    ? openImagePicker('image')
                    : openImagePicker('cover')
            "
          >
            📁 Nahrát ze zařízení
          </button>

          <label class="tm-ebPreviewSize">
            <span>Velikost listu: {{ previewPageWidth }} px</span>
            <input
              v-model.number="previewPageWidth"
              type="range"
              min="420"
              max="980"
              step="10"
            />
          </label>
        </div>

        <div
          class="tm-ebQuickFormat"
          v-if="
            activePage &&
            (activePage.kind === 'text' ||
              activePage.kind === 'chapter' ||
              activePage.kind === 'intro')
          "
        >
          <div class="tm-ebQuickFormat__title">Formát aktivní stránky</div>

          <div class="tm-ebQuickFormat__grid">
            <label class="tm-field">
              <span>Zarovnání</span>
              <select v-model="activePage.textAlign">
                <option value="left">Vlevo</option>
                <option value="center">Na střed</option>
                <option value="right">Vpravo</option>
              </select>
            </label>

            <label class="tm-field">
              <span
                >Řádkování:
                {{ activePage.lineHeight || book.lineHeight || 1.8 }}</span
              >
              <input
                v-model.number="activePage.lineHeight"
                type="range"
                min="1"
                max="2.6"
                step="0.05"
              />
            </label>

            <label class="tm-field">
              <span>Barva textu</span>
              <div class="tm-colorInputRow">
                <input
                  v-model="activePage.textColor"
                  type="text"
                  placeholder="#111827"
                />
                <input
                  :value="activePage.textColor || '#111827'"
                  @input="activePage.textColor = $event.target.value"
                  type="color"
                  class="tm-colorInput"
                />
              </div>
            </label>

            <!-- TM_EBOOK_WORD_SURFACE_V1 -->
            <!-- TM_EBOOK_PARAGRAPHS_V2 -->
            <label class="tm-field">
              <span>Odsazení prvního řádku: {{ book.paragraphIndent }} px</span>
              <input
                v-model.number="book.paragraphIndent"
                type="range"
                min="0"
                max="48"
                step="2"
              />
            </label>

            <label class="tm-field">
              <span>Šířka textového sloupce: {{ book.writerMaxWidth }} px</span>
              <input
                v-model.number="book.writerMaxWidth"
                type="range"
                min="520"
                max="920"
                step="10"
              />
            </label>

            <label class="tm-field">
              <span>Mezera mezi odstavci: {{ book.paragraphSpacing }} px</span>
              <input
                v-model.number="book.paragraphSpacing"
                type="range"
                min="0"
                max="40"
                step="2"
              />
            </label>

            <label class="tm-field">
              <span>Písmo textu</span>
              <select v-model="book.bodyFont">
                <option value="Inter">Inter</option>
                <option value="Merriweather">Merriweather</option>
                <option value="Georgia">Georgia</option>
                <option value="Open Sans">Open Sans</option>
                <option value="Lora">Lora</option>
                <option value="Montserrat">Montserrat</option>
              </select>
            </label>

            <label class="tm-field">
              <span>Velikost textu: {{ book.bodySize }} px</span>
              <input
                v-model.number="book.bodySize"
                type="range"
                min="14"
                max="28"
                step="1"
              />
            </label>

            <label class="tm-field">
              <span>Velikost nadpisu: {{ book.headingSize }} px</span>
              <input
                v-model.number="book.headingSize"
                type="range"
                min="24"
                max="72"
                step="1"
              />
            </label>

            <div class="tm-ebQuickFormat__actions">
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                :class="{ 'is-active': !!activePage.bold }"
                @click="activePage.bold = !activePage.bold"
              >
                Tučné
              </button>

              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                :class="{ 'is-active': !!activePage.italic }"
                @click="activePage.italic = !activePage.italic"
              >
                Kurzíva
              </button>

              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                :class="{ 'is-active': !!activePage.underline }"
                @click="activePage.underline = !activePage.underline"
              >
                Podtržení
              </button>
            </div>
          </div>
        </div>

        <div
          class="tm-ebPreviewWrap"
          v-if="activePage"
          :style="{
            '--tm-eb-preview-width': `${previewPageWidth}px`,
            '--tm-eb-paragraph-indent': `${Number(book.paragraphIndent || 0)}px`,
            '--tm-eb-writer-max': `${Number(book.writerMaxWidth || 760)}px`,
            '--tm-eb-paragraph-spacing': `${Number(book.paragraphSpacing || 16)}px`,
          }"
        >
          <div
            v-if="activePageOverflow.isOverflow"
            class="tm-ebOverflowBadge"
            data-tm="TM_EBOOK_PHASE2_OVERFLOW_REAL_BADGE_V1"
          >
            Stránka přetéká o {{ activePageOverflow.overBy }} px
          </div>

          <div class="tm-ebExportPages" id="tm-ebook-export-root">
            <div
              v-for="page in activePage ? [activePage] : []"
              :key="String(page?.id || '')"
              class="tm-ebPageWrapExport"
            >
              <article class="tm-ebPage" :style="pageStyleFor(page)">
                <template v-if="activePage.kind === 'cover'">
                  <div
                    class="tm-ebCover"
                    :class="[
                      'is-layout-' + String(book.coverLayout || 'classic'),
                      book.coverImage ? 'has-image' : 'no-image',
                    ]"
                  >
                    <div
                      v-if="book.coverImage"
                      class="tm-ebCover__bg"
                      :style="{
                        backgroundImage: 'url(' + book.coverImage + ')',
                      }"
                    ></div>

                    <div
                      class="tm-ebCover__overlayLayer"
                      :style="{
                        opacity: String(
                          Math.max(
                            0,
                            Math.min(0.92, Number(book.coverOverlay ?? 0.22)),
                          ),
                        ),
                      }"
                    ></div>

                    <div class="tm-ebCover__inner">
                      <div class="tm-ebCover__badge">
                        {{ book.coverBadge || "E-book" }}
                      </div>

                      <textarea
                        v-bind="textAssistAttrs"
                        v-model="book.title"
                        class="tm-ebCoverTitleInput"
                        placeholder="Název knihy"
                        spellcheck="true"
                      ></textarea>

                      <textarea
                        v-bind="textAssistAttrs"
                        v-model="book.subtitle"
                        class="tm-ebCoverSubtitleInput"
                        placeholder="Podnázev / benefit / claim"
                        spellcheck="true"
                      ></textarea>

                      <input
                        v-model="book.author"
                        class="tm-ebCoverAuthorInput"
                        type="text"
                        placeholder="Autor"
                        spellcheck="true"
                      />
                    </div>

                    <div class="tm-ebCover__spine">
                      {{ book.spineTitle || book.title || "Název knihy" }}
                    </div>

                    <!-- TM_EBOOK_BACKCOVER_PREVIEW_V2 -->
                    <div
                      v-if="String(book.backCoverText || '').trim()"
                      class="tm-ebCover__backNote"
                    >
                      <div class="tm-ebCover__backLabel">Zadní obálka</div>
                      <div class="tm-ebCover__backText">
                        {{ book.backCoverText }}
                      </div>
                    </div>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'chapter'">
                  <div class="tm-ebChapter">
                    <div class="tm-ebChapter__over">
                      Kapitola {{ page.pageNo }}
                    </div>

                    <textarea
                      v-bind="textAssistAttrs"
                      v-model="activePage.title"
                      class="tm-ebChapterTitleInput"
                      placeholder="Název kapitoly"
                      spellcheck="true"
                      :style="{
                        textAlign: activePage.textAlign || 'left',
                        color:
                          activePage.textColor || book.textColor || '#111827',
                        fontStyle: activePage.italic ? 'italic' : 'normal',
                        textDecoration: activePage.underline
                          ? 'underline'
                          : 'none',
                        fontWeight: activePage.bold
                          ? '900'
                          : book.headingWeight || '800',
                        lineHeight: String(
                          activePage.lineHeight || book.lineHeight || 1.25,
                        ),
                        letterSpacing: book.letterSpacing || '0px',
                      }"
                    ></textarea>

                    <textarea
                      v-bind="textAssistAttrs"
                      v-model="activePage.text"
                      class="tm-ebChapterBodyInput"
                      placeholder="Začni psát obsah kapitoly..."
                      spellcheck="true"
                      :style="{
                        textAlign: activePage.textAlign || 'left',
                        color:
                          activePage.textColor || book.textColor || '#111827',
                        fontStyle: activePage.italic ? 'italic' : 'normal',
                        textDecoration: activePage.underline
                          ? 'underline'
                          : 'none',
                        fontWeight: activePage.bold
                          ? '700'
                          : book.bodyWeight || '400',
                        lineHeight: String(
                          activePage.lineHeight || book.lineHeight || 1.8,
                        ),
                        letterSpacing: book.letterSpacing || '0px',
                      }"
                    ></textarea>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'intro'">
                  <div class="tm-ebIntro">
                    <input
                      v-bind="titleAssistAttrs"
                      v-model="activePage.eyebrow"
                      class="tm-ebIntroEyebrowInput"
                      type="text"
                      placeholder="Úvod"
                      spellcheck="true"
                    />

                    <textarea
                      v-bind="textAssistAttrs"
                      v-model="activePage.title"
                      class="tm-ebIntroTitleInput"
                      placeholder="Nadpis úvodu"
                      spellcheck="true"
                      :style="{
                        textAlign: activePage.textAlign || 'left',
                        color:
                          activePage.textColor || book.textColor || '#111827',
                        fontStyle: activePage.italic ? 'italic' : 'normal',
                        textDecoration: activePage.underline
                          ? 'underline'
                          : 'none',
                        fontWeight: activePage.bold
                          ? '900'
                          : book.headingWeight || '800',
                        lineHeight: String(activePage.lineHeight || 1.2),
                        letterSpacing: book.letterSpacing || '0px',
                      }"
                    ></textarea>

                    <textarea
                      v-bind="textAssistAttrs"
                      v-model="activePage.lead"
                      class="tm-ebIntroLeadInput"
                      placeholder="Krátký úvodní perex..."
                      spellcheck="true"
                      :style="{
                        textAlign: activePage.textAlign || 'left',
                        color:
                          activePage.textColor || book.textMuted || '#6b7280',
                        fontStyle: activePage.italic ? 'italic' : 'normal',
                        textDecoration: activePage.underline
                          ? 'underline'
                          : 'none',
                        fontWeight: activePage.bold ? '700' : '500',
                        lineHeight: String(activePage.lineHeight || 1.6),
                        letterSpacing: book.letterSpacing || '0px',
                      }"
                    ></textarea>

                    <textarea
                      v-bind="textAssistAttrs"
                      v-model="activePage.text"
                      class="tm-ebIntroBodyInput"
                      placeholder="Začni psát úvod knihy..."
                      spellcheck="true"
                      :style="{
                        textAlign: activePage.textAlign || 'left',
                        color:
                          activePage.textColor || book.textColor || '#111827',
                        fontStyle: activePage.italic ? 'italic' : 'normal',
                        textDecoration: activePage.underline
                          ? 'underline'
                          : 'none',
                        fontWeight: activePage.bold
                          ? '700'
                          : book.bodyWeight || '400',
                        lineHeight: String(
                          activePage.lineHeight || book.lineHeight || 1.8,
                        ),
                        letterSpacing: book.letterSpacing || '0px',
                      }"
                    ></textarea>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'checklist'">
                  <div class="tm-ebBlock">
                    <h2 class="tm-ebBlock__title">{{ page.title }}</h2>
                    <ul class="tm-ebChecklist">
                      <li v-for="(item, idx) in page.items" :key="idx">
                        {{ item }}
                      </li>
                    </ul>
                  </div>
                </template>

                <!-- TM_EBOOK_PAGE_TYPES_V3_PREVIEW -->
                <template v-else-if="activePage.kind === 'quote'">
                  <div class="tm-ebQuote">
                    <div class="tm-ebQuote__mark">“</div>
                    <blockquote class="tm-ebQuote__text">
                      {{ page.quoteText }}
                    </blockquote>
                    <div class="tm-ebQuote__author">
                      {{ page.quoteAuthor || "Autor citace" }}
                    </div>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'tip'">
                  <div class="tm-ebTip">
                    <div class="tm-ebTip__badge">Tip</div>
                    <h2 class="tm-ebTip__title">{{ page.title }}</h2>
                    <p class="tm-ebText">{{ page.text }}</p>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'columns'">
                  <div class="tm-ebCols">
                    <div class="tm-ebCols__col">
                      <h3 class="tm-ebCols__title">
                        {{ page.leftTitle || "Levý sloupec" }}
                      </h3>
                      <p class="tm-ebText">{{ page.leftText }}</p>
                    </div>
                    <div class="tm-ebCols__col">
                      <h3 class="tm-ebCols__title">
                        {{ page.rightTitle || "Pravý sloupec" }}
                      </h3>
                      <p class="tm-ebText">{{ page.rightText }}</p>
                    </div>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'toc'">
                  <div class="tm-ebBlock">
                    <h2 class="tm-ebBlock__title">
                      {{ page.title || "Obsah knihy" }}
                    </h2>
                    <div class="tm-ebToc">
                      <div
                        v-for="item in tocItems"
                        :key="String(item?.id || '')"
                        class="tm-ebToc__row"
                      >
                        <span>{{ item.title || kindLabel(item.kind) }}</span>
                        <span>{{ item.pageNo }}</span>
                      </div>
                    </div>
                  </div>
                </template>

                <!-- TM_EBOOK_MEDIA_CARDS_V2_PREVIEW -->
                <template v-else-if="activePage.kind === 'image'">
                  <div class="tm-ebMediaPage">
                    <div
                      class="tm-ebMediaPage__image"
                      :class="{ 'is-empty': !page.imageUrl }"
                      :style="
                        page.imageUrl
                          ? { backgroundImage: 'url(' + page.imageUrl + ')' }
                          : {}
                      "
                    >
                      <div v-if="!page.imageUrl" class="tm-ebMediaPage__ph">
                        Náhled obrázku
                      </div>
                    </div>
                    <h2 class="tm-ebBlock__title">{{ page.title }}</h2>
                    <p class="tm-ebText">{{ page.text }}</p>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'gallery'">
                  <div class="tm-ebBlock">
                    <h2 class="tm-ebBlock__title">{{ page.title }}</h2>
                    <div class="tm-ebGallery">
                      <div
                        v-for="(img, idx) in page.images"
                        :key="idx"
                        class="tm-ebGallery__item"
                        :class="{ 'is-empty': !img }"
                        :style="
                          img ? { backgroundImage: 'url(' + img + ')' } : {}
                        "
                      >
                        <div v-if="!img" class="tm-ebGallery__ph">
                          Prázdný slot
                        </div>
                      </div>

                      <div
                        v-if="!page.images || !page.images.length"
                        class="tm-ebGallery__item is-empty is-empty--wide"
                      >
                        <div class="tm-ebGallery__ph">
                          Galerie zatím neobsahuje žádné obrázky
                        </div>
                      </div>
                    </div>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'callout'">
                  <div class="tm-ebCallout">
                    <div class="tm-ebCallout__label">Důležité</div>
                    <h2 class="tm-ebCallout__title">{{ page.title }}</h2>
                    <p class="tm-ebText">{{ page.text }}</p>
                  </div>
                </template>

                <template v-else-if="page.kind === 'price'">
                  <div class="tm-ebPriceCard">
                    <input
                      v-bind="titleAssistAttrs"
                      v-model="page.badge"
                      class="tm-ebPriceCard__badgeInput"
                      type="text"
                      placeholder="🔥 Nejprodávanější"
                    />

                    <img
                      v-if="book.coverImage"
                      :src="book.coverImage"
                      class="tm-ebPriceCard__cover"
                    />

                    <textarea
                      v-bind="textAssistAttrs"
                      v-model="page.title"
                      class="tm-ebPriceCard__titleInput"
                      rows="2"
                      placeholder="Název knihy"
                    ></textarea>

                    <input
                      v-bind="titleAssistAttrs"
                      v-model="page.price"
                      class="tm-ebPriceCard__priceInput"
                      type="text"
                      placeholder="499 Kč"
                    />

                    <textarea
                      v-bind="textAssistAttrs"
                      v-model="page.text"
                      class="tm-ebPriceCard__textInput"
                      rows="4"
                      placeholder="Krátký popis knihy..."
                    ></textarea>

                    <ul class="tm-ebPriceCard__features">
                      <li v-for="(item, idx) in page.features" :key="idx">
                        {{ item }}
                      </li>
                    </ul>
                  </div>
                </template>

                <!-- TM_EBOOK_BOOK_PAGES_V1_PREVIEW -->
                <template v-else-if="activePage.kind === 'faq'">
                  <div class="tm-ebBlock">
                    <h2 class="tm-ebBlock__title">
                      {{ page.title || "Často kladené otázky" }}
                    </h2>
                    <div class="tm-ebFaq">
                      <div
                        v-for="(item, idx) in page.items"
                        :key="idx"
                        class="tm-ebFaq__item"
                      >
                        <div class="tm-ebFaq__q">{{ item.q }}</div>
                        <div class="tm-ebFaq__a">{{ item.a }}</div>
                      </div>
                    </div>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'references'">
                  <div class="tm-ebBlock">
                    <h2 class="tm-ebBlock__title">
                      {{ page.title || "Reference" }}
                    </h2>
                    <div class="tm-ebRefs">
                      <div
                        v-for="(item, idx) in page.items"
                        :key="idx"
                        class="tm-ebRefs__item"
                      >
                        <div class="tm-ebRefs__text">“{{ item.text }}”</div>
                        <div class="tm-ebRefs__name">{{ item.name }}</div>
                      </div>
                    </div>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'author'">
                  <div class="tm-ebAuthor">
                    <div
                      class="tm-ebAuthor__avatar"
                      :class="{ 'is-empty': !page.avatarUrl }"
                      :style="
                        page.avatarUrl
                          ? { backgroundImage: 'url(' + page.avatarUrl + ')' }
                          : {}
                      "
                    >
                      <div v-if="!page.avatarUrl" class="tm-ebAuthor__ph">
                        Autor
                      </div>
                    </div>
                    <div class="tm-ebAuthor__body">
                      <div class="tm-ebAuthor__label">O autorovi</div>
                      <h2 class="tm-ebAuthor__name">
                        {{ page.title || book.author || "Autor" }}
                      </h2>
                      <div class="tm-ebAuthor__role">
                        {{ page.role || "Autor / tvůrce" }}
                      </div>
                      <p class="tm-ebText">{{ page.bio }}</p>
                    </div>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'cta'">
                  <div class="tm-ebCta">
                    <div class="tm-ebCta__badge">Další krok</div>
                    <h2 class="tm-ebCta__title">
                      {{ page.title || "Pokračuj dál" }}
                    </h2>
                    <p class="tm-ebText">{{ page.text }}</p>
                    <div class="tm-ebCta__button">
                      {{ page.buttonLabel || "Chci pokračovat" }}
                    </div>
                    <div class="tm-ebCta__note">{{ page.note }}</div>
                  </div>
                </template>

                <template v-else-if="page.kind === 'offer'">
                  <div class="tm-ebOffer">
                    <div class="tm-ebOffer__left">
                      <input
                        v-bind="titleAssistAttrs"
                        v-model="page.badge"
                        class="tm-ebOffer__badge tm-ebOffer__input tm-ebOffer__input--badge"
                        type="text"
                        placeholder="Badge"
                      />

                      <input
                        v-bind="titleAssistAttrs"
                        v-model="page.title"
                        class="tm-ebOffer__title tm-ebOffer__input tm-ebOffer__input--title"
                        type="text"
                        placeholder="Hlavní nadpis nabídky"
                      />

                      <textarea
                        v-bind="textAssistAttrs"
                        v-model="page.lead"
                        class="tm-ebOffer__lead tm-ebOffer__textarea tm-ebOffer__textarea--lead"
                        rows="4"
                        placeholder="Krátký text nabídky"
                      ></textarea>

                      <div class="tm-ebOffer__priceRow">
                        <input
                          v-bind="titleAssistAttrs"
                          v-model="page.oldPrice"
                          class="tm-ebOffer__oldPrice tm-ebOffer__input tm-ebOffer__input--oldPrice"
                          type="text"
                          placeholder="Původní cena"
                        />
                        <input
                          v-bind="titleAssistAttrs"
                          v-model="page.price"
                          class="tm-ebOffer__price tm-ebOffer__input tm-ebOffer__input--price"
                          type="text"
                          placeholder="Aktuální cena"
                        />
                      </div>

                      <textarea
                        v-bind="textAssistAttrs"
                        :value="
                          Array.isArray(page.benefits)
                            ? page.benefits.join('\n')
                            : ''
                        "
                        class="tm-ebOffer__benefitsEditor tm-ebOffer__textarea"
                        rows="6"
                        placeholder="Benefity (1 řádek = 1 bod)"
                        @input="
                          page.benefits = $event.target.value
                            .split('\n')
                            .map((x) => x.trim())
                            .filter(Boolean)
                        "
                      ></textarea>

                      <input
                        v-bind="titleAssistAttrs"
                        v-model="page.ctaText"
                        class="tm-ebOffer__cta tm-ebOffer__input tm-ebOffer__input--cta"
                        type="text"
                        placeholder="Text tlačítka"
                      />

                      <input
                        v-bind="titleAssistAttrs"
                        v-model="page.ctaSubtext"
                        class="tm-ebOffer__sub tm-ebOffer__input tm-ebOffer__input--sub"
                        type="text"
                        placeholder="Text pod tlačítkem"
                      />
                    </div>

                    <div class="tm-ebOffer__right">
                      <div class="tm-ebOfferBook">
                        <div class="tm-ebOfferBook__badge">E-book</div>
                        <div class="tm-ebOfferBook__title">
                          {{ book.title || "Název e-booku" }}
                        </div>
                        <div class="tm-ebOfferBook__subtitle">
                          {{ book.subtitle || "Podnázev e-booku" }}
                        </div>
                        <div class="tm-ebOfferBook__author">
                          {{ book.author || "Autor" }}
                        </div>
                      </div>
                    </div>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'bonus'">
                  <div class="tm-ebBlock">
                    <h2 class="tm-ebBlock__title">
                      {{ page.title || "Bonusy ke knize" }}
                    </h2>
                    <p class="tm-ebText">{{ page.text }}</p>
                    <ul class="tm-ebBonus">
                      <li v-for="(item, idx) in page.items" :key="idx">
                        {{ item }}
                      </li>
                    </ul>
                  </div>
                </template>

                <!-- TM_EBOOK_BLOCKS_V3_PREVIEW -->
                <template v-else-if="activePage.kind === 'block-text'">
                  <div class="tm-ebBlockStack">
                    <template
                      v-for="(block, idx) in activePage?.blocks || []"
                      :key="idx"
                    >
                      <h2
                        v-if="block.type === 'heading'"
                        class="tm-ebBlock__title"
                        :style="blockStyle(block)"
                      >
                        {{ block.content }}
                      </h2>

                      <p
                        v-else-if="block.type === 'text'"
                        class="tm-ebText"
                        :style="blockStyle(block)"
                      >
                        {{ block.content }}
                      </p>

                      <blockquote
                        v-else-if="block.type === 'quote'"
                        class="tm-ebInlineQuote"
                        :style="blockStyle(block)"
                      >
                        “{{ block.content }}”
                      </blockquote>

                      <div
                        v-else-if="block.type === 'callout'"
                        class="tm-ebInlineCallout"
                        :style="blockStyle(block)"
                      >
                        {{ block.content }}
                      </div>

                      <ul
                        v-else-if="block.type === 'checklist'"
                        class="tm-ebChecklist"
                        :style="blockStyle(block)"
                      >
                        <li v-for="(item, i2) in block.items || []" :key="i2">
                          {{ item }}
                        </li>
                      </ul>
                    </template>
                  </div>
                </template>

                <template v-else-if="activePage.kind === 'text'">
                  <div class="tm-ebWriterPage">
                    <textarea
                      v-bind="textAssistAttrs"
                      v-model="activePage.text"
                      class="tm-ebWriterSurface"
                      placeholder="Začni psát svou knihu..."
                      spellcheck="true"
                      :style="{
                        textAlign: activePage.textAlign || 'left',
                        color:
                          activePage.textColor || book.textColor || '#111827',
                        fontStyle: activePage.italic ? 'italic' : 'normal',
                        textDecoration: activePage.underline
                          ? 'underline'
                          : 'none',
                        fontWeight: activePage.bold
                          ? '700'
                          : book.bodyWeight || '400',
                        lineHeight: String(
                          activePage.lineHeight || book.lineHeight || 1.8,
                        ),
                        letterSpacing: book.letterSpacing || '0px',
                      }"
                    ></textarea>
                  </div>
                </template>

                <template v-else>
                  <div class="tm-ebBlock">
                    <h2 class="tm-ebBlock__title">{{ page.title }}</h2>
                    <p class="tm-ebText">{{ page.text }}</p>
                  </div>
                </template>

                <div class="tm-ebPage__num">Strana {{ page.pageNo }}</div>
              </article>
            </div>
          </div>
        </div>
        <div class="tm-ebMiniPages">
          <button
            v-for="page in pagesWithNumbers"
            :key="String(page?.id || '')"
            type="button"
            class="tm-miniPage"
            :class="{
              'is-active': (page?.id || '') === activePageId,
              'is-dragging': draggedPageId === (page?.id || ''),
              'is-drop-target': dropPageId === (page?.id || ''),
            }"
            draggable="true"
            @dragstart="onPageDragStart(page?.id || '')"
            @dragover.prevent="onPageDragOver(page?.id || '')"
            @drop.prevent="onPageDrop(page?.id || '')"
            @dragend="onPageDragEnd"
            @click="selectPage(page?.id || '')"
          >
            <div class="tm-miniSheet" :style="pageStyleFor(page)">
              <div class="tm-miniSheet__inner">
                <template v-if="page.kind === 'cover'">
                  <div class="tm-miniCover">
                    <div class="tm-miniCover__badge">E-book</div>
                    <div class="tm-miniCover__title">
                      {{ book.title || "Název e-booku" }}
                    </div>
                    <div class="tm-miniCover__subtitle">
                      {{ book.subtitle || "Podnázev" }}
                    </div>
                  </div>
                </template>

                <template v-else-if="page.kind === 'intro'">
                  <div class="tm-miniIntro">
                    <div class="tm-miniIntro__eyebrow">
                      {{ page.eyebrow || "Úvod" }}
                    </div>
                    <div class="tm-miniIntro__title">
                      {{ page.title || "Úvod" }}
                    </div>
                    <div class="tm-miniIntro__text">
                      {{ page.lead || page.text || "Obsah úvodu" }}
                    </div>
                  </div>
                </template>

                <template v-else-if="page.kind === 'chapter'">
                  <div class="tm-miniChapter">
                    <div class="tm-miniChapter__over">
                      Kapitola {{ page.pageNo }}
                    </div>
                    <div class="tm-miniChapter__title">
                      {{ page.title || "Nová kapitola" }}
                    </div>
                    <div class="tm-miniChapter__text">
                      {{ page.text || "Obsah kapitoly" }}
                    </div>
                  </div>
                </template>

                <template v-else-if="page.kind === 'toc'">
                  <div class="tm-miniGeneric">
                    <div class="tm-miniGeneric__kind">Obsah</div>
                    <div class="tm-miniGeneric__title">
                      {{ page.title || "Obsah knihy" }}
                    </div>
                  </div>
                </template>

                <template v-else-if="page.kind === 'checklist'">
                  <div class="tm-miniGeneric">
                    <div class="tm-miniGeneric__kind">Checklist</div>
                    <div class="tm-miniGeneric__title">
                      {{ page.title || "Checklist" }}
                    </div>
                  </div>
                </template>

                <template v-else>
                  <div class="tm-miniGeneric">
                    <div class="tm-miniGeneric__kind">
                      {{ kindLabel(page.kind) }}
                    </div>
                    <div class="tm-miniGeneric__title">
                      {{ page.title || "Bez názvu" }}
                    </div>
                    <div class="tm-miniGeneric__text">
                      {{ page.text || "" }}
                    </div>
                  </div>
                </template>
              </div>

              <div class="tm-miniSheet__num">{{ page.pageNo }}</div>
            </div>
          </button>
        </div>
      </section>

      <aside class="tm-ebRight tm-ebMobileSection tm-ebMobileSection--page">
        <section class="tm-card" v-if="activePage">
          <div class="tm-card__title">Vybraná stránka</div>
          <div class="tm-inlineActions" data-tm="TM_EBOOK_PAGE_MGMT_V1">
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="moveActivePage(-1)"
            >
              Posunout nahoru
            </button>
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="moveActivePage(1)"
            >
              Posunout dolů
            </button>
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="duplicatePage(activePage?.id || '')"
            >
              Duplikovat stránku
            </button>
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="insertPresetPageAfterCurrent('text')"
            >
              Vložit text za ni
            </button>
            <!-- TM_EBOOK_PAGE_MOVE_BTNS_V2 -->
          </div>

          <div class="tm-ebAddPagePanel" data-tm="TM_EBOOK_ADDPAGE_PANEL_V1">
            <div class="tm-ebAddPagePanel__title">
              Přidat stránku za aktuální
            </div>
            <div class="tm-ebAddPageGrid">
              <button
                v-for="card in addPageCards"
                :key="card.kind"
                type="button"
                class="tm-ebAddPageCard"
                @click="insertPresetPageAfterCurrent(card.kind)"
              >
                <strong>{{ card.title }}</strong>
                <span>{{ card.desc }}</span>
              </button>
            </div>
            <button
              class="tm-btn tm-btn--danger tm-btn--sm"
              type="button"
              @click="removePage(activePage?.id || '')"
            >
              Smazat stránku
            </button>
          </div>

          <label class="tm-field">
            <span>Nadpis</span>
            <input
              v-bind="titleAssistAttrs"
              v-model="activePage.title"
              type="text"
            />
          </label>

          <template v-if="activePage.kind === 'intro'">
            <label class="tm-field">
              <span>Štítek nahoře</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.eyebrow"
                type="text"
              />
            </label>
            <label class="tm-field">
              <span>Perex</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.lead"
                rows="4"
              ></textarea>
            </label>
            <label class="tm-field">
              <span>Obsah úvodu</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.text"
                rows="10"
              ></textarea>
            </label>
          </template>

          <label class="tm-field" v-if="activePage.kind === 'chapter'">
            <span>Obsah</span>
            <textarea
              v-bind="textAssistAttrs"
              v-model="activePage.text"
              rows="10"
            ></textarea>
          </label>

          <label class="tm-field" v-if="activePage.kind === 'checklist'">
            <span>Položky checklistu</span>
            <textarea
              v-bind="textAssistAttrs"
              v-model="checklistText"
              rows="10"
            ></textarea>
          </label>

          <!-- TM_EBOOK_PAGE_TYPES_V3_RIGHT -->
          <template v-if="activePage.kind === 'quote'">
            <label class="tm-field">
              <span>Text citace</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.quoteText"
                rows="8"
              ></textarea>
            </label>
            <label class="tm-field">
              <span>Autor citace</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.quoteAuthor"
                type="text"
              />
            </label>
          </template>

          <template v-if="activePage.kind === 'tip'">
            <label class="tm-field">
              <span>Obsah tipu</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.text"
                rows="8"
              ></textarea>
            </label>
          </template>

          <template v-if="activePage.kind === 'columns'">
            <label class="tm-field">
              <span>Nadpis levého sloupce</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.leftTitle"
                type="text"
              />
            </label>
            <label class="tm-field">
              <span>Text levého sloupce</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.leftText"
                rows="6"
              ></textarea>
            </label>
            <label class="tm-field">
              <span>Nadpis pravého sloupce</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.rightTitle"
                type="text"
              />
            </label>
            <label class="tm-field">
              <span>Text pravého sloupce</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.rightText"
                rows="6"
              ></textarea>
            </label>
          </template>

          <template v-if="activePage.kind === 'toc'">
            <div class="tm-note">
              Obsah knihy se generuje automaticky podle vybraných typů stran.
            </div>

            <label class="tm-checkRow">
              <input v-model="activePage.includeIntro" type="checkbox" />
              <span>Zahrnout Úvod</span>
            </label>

            <label class="tm-checkRow">
              <input v-model="activePage.includeChapters" type="checkbox" />
              <span>Zahrnout Kapitoly</span>
            </label>

            <label class="tm-checkRow">
              <input v-model="activePage.includeTextPages" type="checkbox" />
              <span>Zahrnout Textové strany</span>
            </label>

            <label class="tm-checkRow">
              <input v-model="activePage.includeBonusPages" type="checkbox" />
              <span>Zahrnout doplňkové strany</span>
            </label>
          </template>

          <!-- TM_EBOOK_MEDIA_CARDS_V2_RIGHT -->
          <template v-if="activePage.kind === 'image'">
            <div class="tm-ebUploadQuick">
              <button
                class="tm-btn tm-btn--primary tm-btn--upload"
                type="button"
                @click="openImagePicker('image')"
              >
                📁 Nahrát obrázek ze zařízení
              </button>
            </div>

            <EbookMediaPanel
              kind="image"
              title="Média stránky"
              :page="activePage"
              @pick="(payload) => __tm_handleMediaPanelPick('image', payload)"
              @remove="removeCurrentImageTarget"
              @update:imageUrl="activePage.imageUrl = $event"
              @update:text="activePage.text = $event"
            />
          </template>

          <template v-if="activePage.kind === 'gallery'">
            <div class="tm-ebUploadQuick">
              <button
                class="tm-btn tm-btn--primary tm-btn--upload"
                type="button"
                @click="openImagePicker('gallery')"
              >
                📁 Nahrát obrázek do galerie
              </button>
            </div>

            <EbookMediaPanel
              kind="gallery"
              title="Média galerie"
              :page="activePage"
              :selected-gallery-image-index="selectedGalleryImageIndex"
              :gallery-images="getSelectedGalleryImages()"
              @pick="(payload) => __tm_handleMediaPanelPick('gallery', payload)"
              @remove="removeCurrentImageTarget"
              @select-gallery-index="selectGalleryImageIndex"
              @update:galleryText="galleryText = $event"
            />
          </template>

          <template v-if="activePage.kind === 'callout'">
            <label class="tm-field">
              <span>Text zvýraznění</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.text"
                rows="8"
              ></textarea>
            </label>
          </template>

          <template v-if="activePage.kind === 'price'">
            <label class="tm-field">
              <span>Badge</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.badge"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Nadpis</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.title"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Cena</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.price"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Popis</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.text"
                rows="4"
              ></textarea>
            </label>

            <label class="tm-field">
              <span>Benefity (1 řádek = 1 bod)</span>
              <textarea
                v-bind="textAssistAttrs"
                :value="
                  Array.isArray(activePage.features)
                    ? activePage.features.join('\n')
                    : ''
                "
                rows="6"
                @input="
                  activePage.features = $event.target.value
                    .split('\n')
                    .map((x) => x.trim())
                    .filter(Boolean)
                "
              ></textarea>
            </label>
          </template>

          <!-- TM_EBOOK_BOOK_PAGES_V1_RIGHT -->
          <template v-if="activePage.kind === 'faq'">
            <label class="tm-field">
              <span>FAQ (otázka | odpověď, 1 řádek = 1 položka)</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="faqText"
                rows="8"
              ></textarea>
            </label>
          </template>

          <template v-if="activePage.kind === 'references'">
            <label class="tm-field">
              <span>Reference (text | jméno, 1 řádek = 1 reference)</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="referencesText"
                rows="8"
              ></textarea>
            </label>
          </template>

          <template v-if="activePage.kind === 'author'">
            <label class="tm-field">
              <span>Jméno autora</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.title"
                type="text"
              />
            </label>
            <label class="tm-field">
              <span>Role / pozice</span>
              <input v-model="activePage.role" type="text" />
            </label>
            <div class="tm-ebUploadQuick">
              <button
                class="tm-btn tm-btn--primary tm-btn--upload"
                type="button"
                @click="openImagePicker('author')"
              >
                📁 Nahrát fotku autora
              </button>
            </div>

            <EbookMediaPanel
              kind="author"
              title="Profilová fotka autora"
              :page="activePage"
              @pick="(payload) => __tm_handleMediaPanelPick('author', payload)"
              @remove="removeCurrentImageTarget"
              @update:avatarUrl="activePage.avatarUrl = $event"
              @update:bio="activePage.bio = $event"
            />
          </template>

          <template v-if="activePage.kind === 'cta'">
            <label class="tm-field">
              <span>Hlavní text</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.text"
                rows="7"
              ></textarea>
            </label>
            <label class="tm-field">
              <span>Text tlačítka</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.buttonLabel"
                type="text"
              />
            </label>
            <label class="tm-field">
              <span>Doplňující poznámka</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.note"
                rows="4"
              ></textarea>
            </label>
          </template>

          <template v-if="activePage.kind === 'offer'">
            <label class="tm-field">
              <span>Badge</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.badge"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Hlavní nadpis</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.title"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Krátký text</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.lead"
                rows="4"
              ></textarea>
            </label>

            <label class="tm-field">
              <span>Aktuální cena</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.price"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Původní cena</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.oldPrice"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Text tlačítka</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.ctaText"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Text pod tlačítkem</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.ctaSubtext"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Produkt slug</span>
              <input
                v-model="activePage.productSlug"
                type="text"
                placeholder="napr. moje-kniha"
              />
            </label>

            <label class="tm-field">
              <span>Benefity (1 řádek = 1 bod)</span>
              <textarea
                v-bind="textAssistAttrs"
                :value="
                  Array.isArray(activePage.benefits)
                    ? activePage.benefits.join('\n')
                    : ''
                "
                rows="6"
                @input="
                  activePage.benefits = $event.target.value
                    .split('\n')
                    .map((x) => x.trim())
                    .filter(Boolean)
                "
              ></textarea>
            </label>
          </template>

          <template v-if="activePage.kind === 'bonus'">
            <label class="tm-field">
              <span>Úvodní text</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.text"
                rows="5"
              ></textarea>
            </label>
            <label class="tm-field">
              <span>Bonusy (1 řádek = 1 bonus)</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="bonusItemsText"
                rows="8"
              ></textarea>
            </label>
          </template>

          <template v-if="activePage.kind === 'price'">
            <label class="tm-field">
              <span>Badge</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.badge"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Nadpis</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.title"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Cena</span>
              <input
                v-bind="titleAssistAttrs"
                v-model="activePage.price"
                type="text"
              />
            </label>

            <label class="tm-field">
              <span>Popis</span>
              <textarea
                v-bind="textAssistAttrs"
                v-model="activePage.text"
                rows="4"
              ></textarea>
            </label>

            <label class="tm-field">
              <span>Benefity (1 řádek = 1 bod)</span>
              <textarea
                v-bind="textAssistAttrs"
                :value="
                  Array.isArray(activePage.features)
                    ? activePage.features.join('\n')
                    : ''
                "
                rows="6"
                @input="
                  activePage.features = $event.target.value
                    .split('\n')
                    .map((x) => x.trim())
                    .filter(Boolean)
                "
              ></textarea>
            </label>
          </template>

          <!-- TM_EBOOK_BLOCKS_V5_RIGHT -->
          <template v-if="activePage.kind === 'block-text'">
            <div class="tm-ebAddCards" data-tm="TM_EBOOK_BLOCKTEXT_CARDS_CZ_V2">
              <button
                class="tm-ebAddCard"
                type="button"
                @click="addBlock('text')"
              >
                <strong>Text</strong>
                <span>Odstavec a běžný obsah</span>
              </button>

              <button
                class="tm-ebAddCard"
                type="button"
                @click="addBlock('heading')"
              >
                <strong>Nadpis</strong>
                <span>Nadpis sekce nebo části</span>
              </button>

              <button
                class="tm-ebAddCard"
                type="button"
                @click="addBlock('quote')"
              >
                <strong>Citace</strong>
                <span>Silná myšlenka nebo výrok</span>
              </button>

              <button
                class="tm-ebAddCard"
                type="button"
                @click="addBlock('callout')"
              >
                <strong>Zvýraznění</strong>
                <span>Důležité upozornění</span>
              </button>

              <button
                class="tm-ebAddCard"
                type="button"
                @click="addBlock('checklist')"
              >
                <strong>Checklist</strong>
                <span>Body a úkoly po řádcích</span>
              </button>
            </div>

            <div
              v-for="(block, blockIndex) in activePage?.blocks || []"
              :key="String(block?.id || blockIndex)"
              class="tm-card tm-card--inner"
            >
              <div class="tm-card__title">Blok {{ blockIndex + 1 }}</div>

              <label class="tm-field">
                <span>Typ bloku</span>
                <select v-model="block.type">
                  <option value="text">Text</option>
                  <option value="heading">Nadpis</option>
                  <option value="quote">Citace</option>
                  <option value="callout">Callout</option>
                  <option value="checklist">Checklist</option>
                </select>
              </label>

              <label class="tm-field">
                <span>{{
                  block.type === "heading"
                    ? "Nadpis"
                    : block.type === "quote"
                      ? "Text citace"
                      : block.type === "callout"
                        ? "Text zvýraznění"
                        : block.type === "checklist"
                          ? "Název checklistu"
                          : "Obsah bloku"
                }}</span>
                <textarea
                  v-bind="textAssistAttrs"
                  v-model="block.content"
                  rows="6"
                ></textarea>
              </label>

              <label class="tm-field" v-if="block.type === 'checklist'">
                <span>Položky checklistu (1 řádek = 1 bod)</span>
                <textarea
                  v-bind="textAssistAttrs"
                  :value="blockItemsText(block)"
                  rows="6"
                  @input="setBlockItemsText(block, $event.target.value)"
                ></textarea>
              </label>

              <div
                class="tm-ebBlockStyleGrid"
                data-tm="TM_EBOOK_BLOCKTEXT_STYLE_STEP2D"
              >
                <label class="tm-field">
                  <span>Velikost písma</span>
                  <input
                    v-model.number="block.fontSize"
                    type="number"
                    min="12"
                    max="72"
                  />
                </label>

                <label class="tm-field">
                  <span>Tloušťka</span>
                  <select v-model="block.fontWeight">
                    <option value="400">400</option>
                    <option value="500">500</option>
                    <option value="600">600</option>
                    <option value="700">700</option>
                    <option value="800">800</option>
                  </select>
                </label>

                <label class="tm-field">
                  <span>Zarovnání</span>
                  <select v-model="block.textAlign">
                    <option value="left">Vlevo</option>
                    <option value="center">Na střed</option>
                    <option value="right">Vpravo</option>
                  </select>
                </label>

                <label class="tm-field">
                  <span>Barva textu</span>
                  <input
                    v-model="block.color"
                    type="text"
                    placeholder="#ffffff"
                  />
                </label>

                <label class="tm-field">
                  <span>Barva pozadí</span>
                  <input
                    v-model="block.backgroundColor"
                    type="text"
                    placeholder="#000000"
                  />
                </label>
              </div>

              <div class="tm-inlineActions">
                <button
                  class="tm-btn tm-btn--ghost tm-btn--sm"
                  type="button"
                  @click="block.italic = !block.italic"
                >
                  {{ block.italic ? "Kurzíva ✓" : "Kurzíva" }}
                </button>

                <button
                  class="tm-btn tm-btn--ghost tm-btn--sm"
                  type="button"
                  @click="block.underline = !block.underline"
                >
                  {{ block.underline ? "Podtržení ✓" : "Podtržení" }}
                </button>
              </div>

              <div class="tm-inlineActions">
                <button
                  class="tm-btn tm-btn--ghost tm-btn--sm"
                  type="button"
                  @click="moveBlock(blockIndex, -1)"
                >
                  ↑
                </button>

                <button
                  class="tm-btn tm-btn--ghost tm-btn--sm"
                  type="button"
                  @click="moveBlock(blockIndex, 1)"
                >
                  ↓
                </button>

                <button
                  class="tm-btn tm-btn--ghost tm-btn--sm"
                  type="button"
                  @click="duplicateBlock(blockIndex)"
                >
                  Duplikovat
                </button>

                <button
                  class="tm-btn tm-btn--danger tm-btn--sm"
                  type="button"
                  @click="removeBlock(blockIndex)"
                >
                  Smazat
                </button>
              </div>
            </div>
          </template>

          <div class="tm-inlineActions">
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="moveActivePage(-1)"
              :disabled="!canMoveUp"
            >
              Posunout nahoru
            </button>
            <button
              class="tm-btn tm-btn--ghost tm-btn--sm"
              type="button"
              @click="moveActivePage(1)"
              :disabled="!canMoveDown"
            >
              Posunout dolů
            </button>
          </div>
        </section>

        <section class="tm-card">
          <div class="tm-card__title">Kapitoly</div>
          <div class="tm-outline">
            <div
              v-for="chapter in chapters"
              :key="String(chapter?.id || '')"
              class="tm-outline__row"
            >
              <span>{{ chapter?.pageNo }}.</span>
              <span>{{ chapter?.title }}</span>
              <span class="tm-outline__kind">Kapitola</span>
            </div>
          </div>
        </section>

        <section class="tm-card">
          <div class="tm-card__title">Obsah knihy</div>
          <div class="tm-outline">
            <div
              v-for="page in safePages"
              :key="String(page?.id || '')"
              class="tm-outline__row"
            >
              <span>{{ page.pageNo }}.</span>
              <span>{{
                page.title || fallbackPageTitle(page, page.pageNo - 1)
              }}</span>
              <span class="tm-outline__kind">{{ kindLabel(page.kind) }}</span>
            </div>
          </div>
        </section>
      </aside>
    </main>
  </div>
</template>

<script setup>
import {
  computed,
  reactive,
  ref,
  onMounted,
  onBeforeUnmount,
  watch,
  nextTick,
} from "vue";
import { useRouter, useRoute } from "vue-router";
import { ebookTemplates } from "@/lib/canvas/ebookTemplates";
import { createPublishHtmlFile } from "@/lib/canvas/ebookPublishExport";
import EbookMediaPanel from "@/components/canvas/EbookMediaPanel.vue";
import JSZip from "jszip";
import {
  applyPickedImageToTarget,
  removeImageFromTarget,
  clampGalleryIndex,
  getGalleryImages,
} from "@/lib/canvas/ebookImageTargets";

import {
  buildEbookDraftListItems,
  getLatestEbookDraftRecord,
  loadEbookDraftRecord,
  removeEbookDraftRecord,
  saveEbookDraftRecord,
} from "@/lib/canvas/ebookDraftsStore";
// TM_EBOOK_DRAFTS_STORE_INTEGRATION_V3

const router = useRouter();

const route = useRoute();
const projectId = ref(String(route.query?.projectId || ""));

const serverState = reactive({
  loading: false,
  saving: false,
  lastSavedAt: null,
  error: "",
});

const hydrationState = reactive({
  applying: false,
});

const recoveryState = reactive({
  restored: false,
  message: "",
});

const textAssistAttrs = Object.freeze({
  spellcheck: "true",
  autocapitalize: "sentences",
  autocomplete: "off",
  autocorrect: "on",
});

const titleAssistAttrs = Object.freeze({
  spellcheck: "true",
  autocapitalize: "words",
  autocomplete: "off",
  autocorrect: "on",
});

function setRecoveryMessage(msg = "") {
  recoveryState.restored = !!msg;
  recoveryState.message = msg;
}

async function runWithoutAutosave(fn) {
  hydrationState.applying = true;
  autosaveState.suspendOnce = true;
  try {
    return await fn();
  } finally {
    setTimeout(() => {
      hydrationState.applying = false;
    }, 0);
  }
}

const previewPageWidth = computed(() => {
  const w = Number(viewportWidth.value || 1440);

  if (w <= 520) return Math.max(260, w - 32);
  if (w <= 768) return Math.max(300, w - 48);
  if (w <= 1024) return Math.min(560, w - 72);
  if (w <= 1360) return 620;
  if (w <= 1680) return 700;
  return 760;
});
const viewportWidth = ref(
  typeof window !== "undefined" ? window.innerWidth : 1440,
);

/* TM_EBOOK_MOBILE_COMMAND_MENU_V1_STATE */
const activeMobileEditorSection = ref("preview");

const mobileEditorSections = [
  { id: "preview", label: "Náhled", icon: "👁️" },
  { id: "setup", label: "Kniha", icon: "📘" },
  { id: "templates", label: "Předlohy", icon: "✨" },
  { id: "page", label: "Stránka", icon: "✍️" },
];

function updateViewportWidth() {
  if (typeof window === "undefined") return;
  viewportWidth.value = window.innerWidth || 1440;
}

const editorDeviceMode = computed(() => {
  const w = Number(viewportWidth.value || 0);
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  if (w < 1440) return "desktop";
  return "wide";
});

const isMobileEditor = computed(() => editorDeviceMode.value === "mobile");
const isTabletEditor = computed(() => editorDeviceMode.value === "tablet");
const isDesktopEditor = computed(() => editorDeviceMode.value === "desktop");
const isWideEditor = computed(() => editorDeviceMode.value === "wide");

function __tmClamp(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function __tmEnsurePageMedia(page) {
  if (!page || typeof page !== "object") return {};
  if (!page.media || typeof page.media !== "object" || Array.isArray(page.media)) {
    page.media = {};
  }
  return page.media;
}

const activePageMedia = computed(() => {
  const page = activePage.value;
  return __tmEnsurePageMedia(page);
});

const activeGallerySlotMedia = computed(() => {
  const page = activePage.value;
  const media = __tmEnsurePageMedia(page);
  if (!media.gallerySlots || typeof media.gallerySlots !== "object" || Array.isArray(media.gallerySlots)) {
    media.gallerySlots = {};
  }
  const key = String(Number(selectedGalleryImageIndex.value || 0));
  if (
    !media.gallerySlots[key] ||
    typeof media.gallerySlots[key] !== "object" ||
    Array.isArray(media.gallerySlots[key])
  ) {
    media.gallerySlots[key] = {};
  }
  return media.gallerySlots[key];
});

function __tmBgStyle(url, fit = "cover", zoom = 1, posX = 50, posY = 50) {
  const safeUrl = String(url || "");
  if (!safeUrl) return {};
  const safeFit = String(fit || "cover") === "contain" ? "contain" : "cover";
  const safeZoom = __tmClamp(zoom, 0.5, 3, 1);
  const safeX = __tmClamp(posX, 0, 100, 50);
  const safeY = __tmClamp(posY, 0, 100, 50);

  return {
    backgroundImage: "url(" + safeUrl + ")",
    backgroundRepeat: "no-repeat",
    backgroundPosition: safeX + "% " + safeY + "%",
    backgroundSize: safeFit === "contain" ? "contain" : safeZoom * 100 + "%",
  };
}

function coverPreviewStyle() {
  return __tmBgStyle(
    book.coverImage,
    book.coverImageFit || "cover",
    book.coverImageZoom ?? 1,
    book.coverImageX ?? 50,
    book.coverImageY ?? 50,
  );
}

function pageImageStyle(page) {
  const media = page?.media || {};
  return __tmBgStyle(
    page?.imageUrl || "",
    media.imageFit || "cover",
    media.imageZoom ?? 1,
    media.imageX ?? 50,
    media.imageY ?? 50,
  );
}

function authorImageStyle(page) {
  const media = page?.media || {};
  return __tmBgStyle(
    page?.avatarUrl || "",
    media.avatarFit || "contain",
    media.avatarZoom ?? 1,
    media.avatarX ?? 50,
    media.avatarY ?? 50,
  );
}

function galleryImageStyle(page, idx, img) {
  const media = page?.media || {};
  const slots =
    media.gallerySlots && typeof media.gallerySlots === "object"
      ? media.gallerySlots
      : {};
  const slot = slots[String(Number(idx || 0))] || {};
  return __tmBgStyle(
    img || "",
    slot.fit || "cover",
    slot.zoom ?? 1,
    slot.x ?? 50,
    slot.y ?? 50,
  );
}

function uid(prefix = "id") {
  try {
    const a = new Uint8Array(6);
    crypto.getRandomValues(a);
    return `${prefix}_${Array.from(a)
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")}`;
  } catch (_e) {
    return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
  }
}

function normalizeBlockTextBlocks(blocks = []) {
  const arr = Array.isArray(blocks) ? blocks : [];
  return arr.map((block) => {
    const src = block && typeof block === "object" ? block : {};
    const rawType = String(src.type || "").trim();

    const inferredType =
      rawType ||
      (Array.isArray(src.items) && src.items.length ? "checklist" : "") ||
      (String(src.title || "").trim() ? "heading" : "") ||
      "text";

    const content =
      src.content != null
        ? String(src.content)
        : src.text != null
          ? String(src.text)
          : src.title != null
            ? String(src.title)
            : "";

    const items = Array.isArray(src.items)
      ? src.items.map((item) => String(item ?? "")).filter(Boolean)
      : [];

    return {
      id: src.id || uid("block"),
      type: inferredType,
      content,
      items,
      fontSize: Number(
        src.fontSize ||
          (inferredType === "heading"
            ? 42
            : inferredType === "quote"
              ? 28
              : 18),
      ),
      fontWeight: String(
        src.fontWeight ||
          (inferredType === "heading"
            ? "800"
            : inferredType === "callout"
              ? "700"
              : "400"),
      ),
      textAlign: String(
        src.textAlign || (inferredType === "quote" ? "center" : "left"),
      ),
      color: String(src.color || ""),
      backgroundColor: String(src.backgroundColor || ""),
      italic: Boolean(src.italic || inferredType === "quote"),
      underline: Boolean(src.underline || false),
    };
  });
}

async function goToFinalize() {
  try {
    // TM_EBOOK_FINALIZE_HANDOFF_NO_HARDBLOCK_V1
    // Dokončit nesmí spadnout jen kvůli autosave. Finalize dostane snapshot přes query + sessionStorage.
    let localOk = false;
    try {
      localOk = saveDraft({ force: true });
    } catch (_) {
      localOk = false;
    }

    const fallbackDraftPayload = (() => {
      try {
        return buildEbookDraftPayload();
      } catch (_) {
        return null;
      }
    })();

    const localDraftId = String(
      localOk?.draftId ||
        activeDraftId.value ||
        fallbackDraftPayload?.draftId ||
        fallbackDraftPayload?.projectId ||
        ""
    ).trim();

    let serverOk = false;
    try {
      serverOk = await saveProjectToServer();
    } catch (_) {
      serverOk = false;
    }

    if (localOk === false || localOk === null || localOk === undefined || serverOk === false || serverOk === null || serverOk === undefined) {
      autosaveState.saved = !!localOk;
      autosaveState.saving = false;
      autosaveState.error = "Projekt předán do dokončení přes lokální snapshot";
    }

    autosaveState.saved = true;
    autosaveState.saving = false;
    autosaveState.lastLocalSavedAt = Date.now();
    autosaveState.lastServerSavedAt = Date.now();
    autosaveState.error = "";

    // TM_EBOOK_FINALIZE_PAYLOAD_V7
    const safeProjectId = String(
      projectId.value || localDraftId || activeDraftId.value || ""
    ).trim();
    const safeTitle = String(book.title || "").trim();
    const safeSubtitle = String(book.subtitle || "").trim();
    const safeAuthor = String(book.author || "").trim();
    const coverPage = Array.isArray(pages.value)
      ? pages.value.find((p) => String(p?.kind || "") === "cover") || null
      : null;
    const coverUrl = String(
      book.coverImage ||
        coverPage?.image ||
        coverPage?.imageUrl ||
        coverPage?.coverImage ||
        ""
    ).trim();
    const offer = typeof getOfferPage === "function" ? getOfferPage() : null;
    const firstContentPage = Array.isArray(pages.value)
      ? pages.value.find((p) => String(p?.kind || "") !== "cover")
      : null;
    const description = String(
      offer?.lead ||
        safeSubtitle ||
        firstContentPage?.text ||
        "E-book vytvořený v Canvas Ebook Editoru."
    ).trim();

    const finalizeQuery = {
      editor: "ebook",
      projectId: safeProjectId,
      sourceProjectId: safeProjectId,
      source: "ebook",
      sourceEditor: "ebook",
      editPath: safeProjectId
        ? "/canvas/ebook?projectId=" + encodeURIComponent(safeProjectId)
        : "/canvas/ebook",
      title: safeTitle || "Můj e-book",
      subtitle: safeSubtitle || undefined,
      author: safeAuthor || undefined,
      description,
      price: "0",
      currency: "CZK",
      visibility: "public",
      status: "draft",
      coverUrl: coverUrl || undefined,
      previewUrl: coverUrl || undefined,
      thumbnailUrl: coverUrl || undefined,
      returnTo: safeProjectId
        ? "/canvas/ebook?projectId=" + encodeURIComponent(safeProjectId)
        : "/canvas/ebook",
    };

    try {
      window.sessionStorage.setItem(
        "trezzo.creator.finalize.last.v1",
        JSON.stringify(finalizeQuery),
      );
    } catch (_) {}

    await router.push({
      path: "/creator-studio/finalize",
      query: finalizeQuery,
    });
    return true;
  } catch (_e) {
    autosaveState.saved = false;
    autosaveState.saving = false;
    autosaveState.error =
      "Nepodařilo se uložit projekt před přechodem do dokončení";
    return false;
  }
}

function normalizeBlockTextPage(page) {
  if (!page || page.kind !== "block-text") return page;
  return {
    ...page,
    blocks: normalizeBlockTextBlocks(page.blocks),
  };
}

function getOfferPage() {
  const list = Array.isArray(pages.value) ? pages.value : [];
  return (
    list.find((p) => String(p?.kind || "") === "offer") ||
    activePage.value ||
    null
  );
}

function parseOfferPriceMinor(raw) {
  const s = String(raw || "").trim();
  if (!s) return 0;

  let normalized = s
    .replace(/\s+/g, "")
    .replace(/,/g, ".")
    .replace(/[^0-9.]/g, "");

  if (!normalized) return 0;

  const parts = normalized.split(".");
  if (parts.length > 2) {
    const dec = parts.pop();
    normalized = parts.join("") + "." + dec;
  }

  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

function slugifyEbook(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function ensureTestEbookData() {
  const offer = getOfferPage();

  if (!String(book.title || "").trim()) {
    book.title = "Testovací e-book";
  }
  if (!String(book.subtitle || "").trim()) {
    book.subtitle = "End to end ověření publikace";
  }
  if (!String(book.author || "").trim()) {
    book.author = "Trezzo Creator";
  }

  if (offer && typeof offer === "object") {
    if (!String(offer.badge || "").trim()) {
      offer.badge = "NOVINKA";
    }
    if (!String(offer.title || "").trim()) {
      offer.title = "Testovací prodejní stránka";
    }
    if (!String(offer.lead || "").trim()) {
      offer.lead =
        "Tahle testovací kniha slouží pro ověření end to end publikace.";
    }
    if (!String(offer.price || "").trim()) {
      offer.price = "490 Kč";
    }
    if (!String(offer.oldPrice || "").trim()) {
      offer.oldPrice = "790 Kč";
    }
    if (!String(offer.ctaText || "").trim()) {
      offer.ctaText = "Koupit e-book";
    }
    if (!String(offer.ctaSubtext || "").trim()) {
      offer.ctaSubtext = "PDF + okamžité stažení";
    }
    if (!Array.isArray(offer.benefits) || !offer.benefits.length) {
      offer.benefits = [
        "Testovací benefit 1",
        "Testovací benefit 2",
        "Testovací benefit 3",
      ];
    }
  }

  if (!Array.isArray(pages.value) || !pages.value.length) {
    pages.value = normalizePagesList([
      createPage("cover"),
      createPage("chapter"),
      createPage("text"),
      createPage("offer"),
    ]);
    activePageId.value = String(pages.value?.[0]?.id || "");
  }
}

function pickPublishedProduct(data) {
  return (
    data?.product || data?.data?.product || data?.data || data?.item || null
  );
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function pageHtml(page, index) {
  const kind = String(page?.kind || "text");
  const title = escapeHtml(
    page?.title ||
      page?.eyebrow ||
      page?.badge ||
      fallbackPageTitle(page, index),
  );
  const text = escapeHtml(
    page?.text ||
      page?.lead ||
      page?.content ||
      page?.body ||
      page?.description ||
      "",
  ).replace(/\n/g, "<br />");
  const items = Array.isArray(page?.benefits)
    ? page.benefits
    : Array.isArray(page?.items)
      ? page.items
      : [];

  const itemsHtml = items.length
    ? `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
    : "";

  if (kind === "cover") {
    return `
      <section class="ebook-page ebook-page--cover">
        ${
          book.coverImage
            ? `<div class="ebook-coverImage"><img src="${escapeHtml(book.coverImage)}" alt="${escapeHtml(book.title || "Obálka e-booku")}" /></div>`
            : ""
        }
        <div class="ebook-badge">${escapeHtml(book.coverBadge || "E-book")}</div>
        <h1>${escapeHtml(book.title || "Název knihy")}</h1>
        <h2>${escapeHtml(book.subtitle || "")}</h2>
        <div class="ebook-author">${escapeHtml(book.author || "")}</div>
      </section>
    `;
  }

  if (kind === "offer") {
    return `
      <section class="ebook-page ebook-page--offer">
        <div class="ebook-kind">${escapeHtml(kindLabel(kind))}</div>
        <h2>${title}</h2>
        <div class="ebook-text">${text}</div>
        ${itemsHtml}
        ${
          page?.price
            ? `<div class="ebook-price">Cena: ${escapeHtml(page.price)}</div>`
            : ""
        }
        ${
          page?.oldPrice
            ? `<div class="ebook-oldPrice">Původně: ${escapeHtml(page.oldPrice)}</div>`
            : ""
        }
      </section>
    `;
  }

  return `
    <section class="ebook-page">
      <div class="ebook-kind">${escapeHtml(kindLabel(kind))}</div>
      <h2>${title}</h2>
      ${page?.image ? `<div class="ebook-image"><img src="${escapeHtml(page.image)}" alt="" /></div>` : ""}
      <div class="ebook-text">${text}</div>
      ${itemsHtml}
    </section>
  `;
}

function buildPublishedHtmlDocument() {
  const safeTitle = escapeHtml(book.title || "E-book");
  const safeSubtitle = escapeHtml(book.subtitle || "");
  const safeAuthor = escapeHtml(book.author || "");
  const safeBackCover = escapeHtml(book.backCoverText || "").replace(
    /\n/g,
    "<br />",
  );
  const safePrimary = escapeHtml(book.primary || "#6d5dfc");
  const safeText = escapeHtml(book.textColor || "#111827");
  const safeMuted = escapeHtml(book.textMuted || "#6b7280");
  const safeBg = escapeHtml(book.pageBackground || "#ffffff");
  const safeBg2 = escapeHtml(book.pageBackground2 || "#f8fafc");
  const safeHeadingFont = escapeHtml(book.headingFont || "Inter");
  const safeBodyFont = escapeHtml(book.bodyFont || "Inter");

  const pagesHtml = (Array.isArray(pages.value) ? pages.value : [])
    .map((page, index) => pageHtml(page, index))
    .join("\n");

  return `<!doctype html>
<html lang="cs">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeTitle}</title>
  <style>
    :root {
      --ebook-primary: ${safePrimary};
      --ebook-text: ${safeText};
      --ebook-muted: ${safeMuted};
      --ebook-bg: ${safeBg};
      --ebook-bg2: ${safeBg2};
      --ebook-heading-font: ${safeHeadingFont};
      --ebook-body-font: ${safeBodyFont};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      color: var(--ebook-text);
      background:
        linear-gradient(180deg, var(--ebook-bg), var(--ebook-bg2));
      font-family: var(--ebook-body-font), Arial, sans-serif;
      line-height: 1.7;
    }
    .ebook-wrap {
      max-width: 920px;
      margin: 0 auto;
      padding: 40px 24px 80px;
    }
    .ebook-header {
      margin-bottom: 32px;
      padding-bottom: 20px;
      border-bottom: 2px solid rgba(0,0,0,.08);
    }
    .ebook-title {
      margin: 0 0 10px;
      font-size: 40px;
      line-height: 1.1;
      font-family: var(--ebook-heading-font), Arial, sans-serif;
      font-weight: 900;
    }
    .ebook-subtitle {
      margin: 0 0 8px;
      font-size: 20px;
      color: var(--ebook-muted);
    }
    .ebook-authorLine {
      margin: 0;
      font-size: 15px;
      color: var(--ebook-muted);
    }
    .ebook-page {
      background: rgba(255,255,255,.88);
      border: 1px solid rgba(0,0,0,.06);
      border-radius: 20px;
      padding: 28px;
      margin: 0 0 24px;
      box-shadow: 0 16px 40px rgba(15,23,42,.08);
      page-break-inside: avoid;
    }
    .ebook-page--cover {
      text-align: center;
      background: linear-gradient(135deg, var(--ebook-primary), #111827);
      color: #fff;
    }
    .ebook-page--offer {
      border-color: rgba(109,93,252,.18);
    }
    .ebook-kind, .ebook-badge {
      display: inline-block;
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(109,93,252,.12);
      color: var(--ebook-primary);
      font-size: 12px;
      font-weight: 800;
      letter-spacing: .08em;
      text-transform: uppercase;
      margin-bottom: 14px;
    }
    .ebook-page--cover .ebook-badge {
      background: rgba(255,255,255,.16);
      color: #fff;
    }
    h1, h2 {
      font-family: var(--ebook-heading-font), Arial, sans-serif;
      line-height: 1.15;
      margin: 0 0 14px;
    }
    h2 { font-size: 28px; }
    .ebook-text {
      white-space: normal;
      font-size: 17px;
    }
    .ebook-price {
      margin-top: 16px;
      font-size: 22px;
      font-weight: 900;
      color: var(--ebook-primary);
    }
    .ebook-oldPrice {
      margin-top: 6px;
      color: var(--ebook-muted);
      text-decoration: line-through;
    }
    .ebook-image,
    .ebook-coverImage {
      margin: 0 0 18px;
    }
    .ebook-image img,
    .ebook-coverImage img {
      max-width: 100%;
      height: auto;
      border-radius: 16px;
      display: block;
      margin: 0 auto;
    }
    .ebook-author {
      margin-top: 12px;
      font-size: 16px;
      opacity: .92;
    }
    .ebook-backCover {
      margin-top: 28px;
      padding: 20px;
      background: rgba(255,255,255,.88);
      border: 1px solid rgba(0,0,0,.06);
      border-radius: 20px;
    }
    ul {
      margin: 16px 0 0;
      padding-left: 22px;
    }
    li { margin: 6px 0; }
    @media print {
      body { background: #fff; }
      .ebook-wrap { max-width: none; padding: 0; }
      .ebook-page, .ebook-backCover {
        box-shadow: none;
        border: 1px solid #ddd;
      }
    }
  


/* TM_EBOOK_MOBILE_BOOK_ACCORDION_V1_INJECT */
.__TM_EBOOK_MOBILE_BOOK_ACCORDION_PLACEHOLDER__ {}
/* TM_EBOOK_VISIBLE_UPLOAD_BUTTONS_V1_CSS */
.tm-ebUploadQuick {
  display: flex;
  width: 100%;
  margin: 10px 0 12px;
}

.tm-btn--upload {
  gap: 8px;
  font-weight: 900;
}

.tm-ebUploadQuick .tm-btn--upload {
  width: 100%;
  justify-content: center;
  min-height: 42px;
}

@media (max-width: 720px) {
  .tm-ebUploadQuick {
    margin: 8px 0 10px;
  }

  .tm-ebUploadQuick .tm-btn--upload {
    min-height: 44px;
    border-radius: 16px;
  }
}
</style>
</head>
<body>
  <main class="ebook-wrap">
    <header class="ebook-header">
      <h1 class="ebook-title">${safeTitle}</h1>
      ${safeSubtitle ? `<p class="ebook-subtitle">${safeSubtitle}</p>` : ""}
      ${safeAuthor ? `<p class="ebook-authorLine">Autor: ${safeAuthor}</p>` : ""}
    </header>
    ${pagesHtml}
    ${
      safeBackCover
        ? `<section class="ebook-backCover"><h2>Zadní obálka</h2><div class="ebook-text">${safeBackCover}</div></section>`
        : ""
    }
  </main>
</body>
</html>`;
}

async function publishEbook() {
  try {
    ensureTestEbookData();

    const offer = getOfferPage();
    const priceMinor = parseOfferPriceMinor(offer?.price || "490 Kč");
    const slugBase = slugifyEbook(book.title || "testovaci-ebook");

    const title = String(book.title || "").trim() || "Testovací e-book";
    const subtitle =
      String(book.subtitle || "").trim() || "End to end ověření publikace";
    const author = String(book.author || "").trim() || "Trezzo Creator";

    const description =
      String(offer?.lead || "").trim() ||
      "E-book vytvořený v Canvas Ebook Editoru.";

    const shortDescription =
      String(offer?.ctaSubtext || "").trim() || "Okamžité stažení po zaplacení";

    const benefits = Array.isArray(offer?.benefits) ? offer.benefits : [];
    const priceMajor = (priceMinor || 49000) / 100;
    const productSlug =
      slugBase ||
      `ebook-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const html = buildPublishedHtmlDocument();
    const htmlBlob = new Blob([html], { type: "text/html;charset=utf-8" });
    const ebookFile = new File([htmlBlob], `${productSlug}.html`, {
      type: "text/html",
    });

    const fd = new FormData();
    fd.append("file", ebookFile);
    fd.append("title", title);
    fd.append("slug", productSlug);
    fd.append("shortDescription", shortDescription);
    fd.append("description", description);
    fd.append("price", String(priceMajor));
    fd.append("currency", "CZK");
    fd.append("productType", "ebook");
    fd.append("status", "draft");
    fd.append("visibility", "public");
    fd.append("category", "ebooks");
    fd.append("tags", "ebook,canvas,trezzo");
    fd.append("authorName", author);
    fd.append("subtitle", subtitle);

    if (projectId.value) {
      fd.append("sourceProjectId", String(projectId.value));
      fd.append("sourceEditor", "canvas-ebook");
    }

    if (book.coverImage) {
      try {
        const coverResponse = await fetch(book.coverImage);
        if (coverResponse.ok) {
          const coverBlob = await coverResponse.blob();
          const coverFile = new File([coverBlob], `${productSlug}-cover.png`, {
            type: coverBlob.type || "image/png",
          });
          fd.append("cover", coverFile);
        }
      } catch (err) {
        console.warn("Cover upload skipped:", err);
      }
    }

    const createRes = await fetch("/api/plus/digital/products", {
      method: "POST",
      credentials: "include",
      body: fd,
    });

    const createData = await createRes.json().catch(() => ({}));

    if (!createRes.ok) {
      throw new Error(
        createData?.message ||
          createData?.error?.message ||
          createData?.error ||
          `HTTP_${createRes.status}_PLUS_DIGITAL_CREATE_FAILED`,
      );
    }

    const createdProduct = pickPublishedProduct(createData);

    if (!createdProduct) {
      throw new Error("API po vytvoření nevrátilo product objekt.");
    }

    const productId = String(
      createdProduct?.id ||
        createdProduct?._id ||
        createdProduct?.productId ||
        "",
    ).trim();

    if (!productId) {
      throw new Error("Po vytvoření chybí productId.");
    }

    const publishRes = await fetch(
      `/api/plus/digital/products/${encodeURIComponent(productId)}/publish`,
      {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      },
    );

    const publishData = await publishRes.json().catch(() => ({}));

    if (!publishRes.ok) {
      throw new Error(
        publishData?.message ||
          publishData?.error?.message ||
          publishData?.error ||
          `HTTP_${publishRes.status}_PLUS_DIGITAL_PUBLISH_FAILED`,
      );
    }

    const publishedProduct =
      pickPublishedProduct(publishData) || createdProduct;
    const finalProductId = String(
      publishedProduct?.id ||
        publishedProduct?._id ||
        publishedProduct?.productId ||
        productId,
    ).trim();

    const productTitle = String(publishedProduct?.title || title).trim();
    const productPrice =
      Number(publishedProduct?.price || priceMajor) || priceMajor;
    const productCurrency =
      String(publishedProduct?.currency || "CZK").trim() || "CZK";
    const productSlugOut = String(
      publishedProduct?.slug || productSlug || "",
    ).trim();

    const socialText = [
      `📘 Nový e-book právě publikován`,
      ``,
      `${productTitle}`,
      subtitle ? `${subtitle}` : ``,
      ``,
      description,
      ``,
      benefits.length ? `✅ ${benefits.join("\n✅ ")}` : ``,
      ``,
      `💰 Cena: ${productPrice} ${productCurrency}`,
      finalProductId ? `🆔 Produkt ID: ${finalProductId}` : ``,
    ]
      .filter(Boolean)
      .join("\n");

    const socialPayload = {
      text: socialText,
      type: "digital",
      meta: {
        targetType: "digital_product",
        productId: finalProductId || null,
        productSlug: productSlugOut || null,
        ctaLabel: "Otevřít e-book",
        to: finalProductId
          ? {
              name: "DigitalProductDetail",
              params: { id: finalProductId },
            }
          : productSlugOut
            ? {
                name: "DigitalProductDetailSlug",
                params: { slug: productSlugOut },
              }
            : null,
      },
    };

    const postRes = await fetch("/api/social/posts", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(socialPayload),
    });

    const postData = await postRes.json().catch(() => ({}));

    if (!postRes.ok) {
      throw new Error(
        postData?.message ||
          postData?.error?.message ||
          postData?.error ||
          `HTTP_${postRes.status}_SOCIAL_POST_CREATE_FAILED`,
      );
    }

    await router.push({
      name: "DigitalProductDetail",
      params: { id: finalProductId },
    });
  } catch (err) {
    console.error("publishEbook failed:", err);
    alert(String(err?.message || err || "Chyba při publikaci e-booku"));
  }
}

function goToEbookDrafts() {
  router.push("/canvas/ebook/drafts");
}

function blockStyle(block = {}) {
  return {
    fontSize: `${Number(block.fontSize || 18)}px`,
    fontWeight: String(block.fontWeight || "400"),
    textAlign: String(block.textAlign || "left"),
    color: String(block.color || ""),
    background: String(block.backgroundColor || ""),
    fontStyle: block.italic ? "italic" : "normal",
    textDecoration: block.underline ? "underline" : "none",
  };
}

function updateActivePageField(field, value) {
  if (!activePage.value) return;
  activePage.value[field] = String(value ?? "");
}

function onEditableInput(field, event) {
  const el = event?.target;
  if (!el) return;
  updateActivePageField(field, el.innerText || "");
}
// TM_EBOOK_BLOCKTEXT_NORMALIZE_V1

const pagePresets = [
  {
    id: "ebook",
    title: "E-book",
    desc: "Čtení na obrazovce",
    w: 1600,
    h: 2560,
  },
  { id: "a4p", title: "A4 na výšku", desc: "PDF / tisk", w: 1240, h: 1754 },
  {
    id: "workbook",
    title: "Pracovní sešit",
    desc: "Worksheet / manuál",
    w: 1400,
    h: 2000,
  },
];

const themeColors = [
  "#6d5dfc",
  "#2563eb",
  "#0f766e",
  "#15803d",
  "#c2410c",
  "#be123c",
  "#7c3aed",
  "#111827",
];

/* TM_EBOOK_BOOK_TEMPLATES_V1_SCRIPT */
const bookTemplates = [
  {
    id: "detective",
    title: "Detektivka",
    desc: "Temnější styl, kontrast, napětí a výrazné kapitoly.",
    primary: "#7c3aed",
    textColor: "#e5e7eb",
    headingFont: "Inter",
    bodyFont: "Georgia",
    bodySize: 18,
    presetId: "ebook",
    titleText: "Temná stopa",
    subtitleText: "Napínavý příběh plný stop a zvratů",
    authorText: "Autor detektivky",
  },
  {
    id: "kids",
    title: "Pro děti",
    desc: "Hravé barvy, přívětivý tón a lehké čtení.",
    primary: "#2563eb",
    textColor: "#111827",
    headingFont: "Inter",
    bodyFont: "Inter",
    bodySize: 20,
    presetId: "workbook",
    titleText: "Dobrodružství pro malé čtenáře",
    subtitleText: "Veselé čtení s obrázky a úkoly",
    authorText: "Dětský autor",
  },
  {
    id: "romance",
    title: "Román",
    desc: "Jemnější styl pro delší vyprávění a emoce.",
    primary: "#be123c",
    textColor: "#1f2937",
    headingFont: "Georgia",
    bodyFont: "Georgia",
    bodySize: 19,
    presetId: "ebook",
    titleText: "Mezi řádky srdce",
    subtitleText: "Příběh emocí, vztahů a rozhodnutí",
    authorText: "Autor románu",
  },
  {
    id: "literature",
    title: "Literatura / naučná",
    desc: "Čisté rozvržení pro odbornější nebo literární text.",
    primary: "#0f766e",
    textColor: "#111827",
    headingFont: "Inter",
    bodyFont: "Georgia",
    bodySize: 18,
    presetId: "a4p",
    titleText: "Eseje a myšlenky",
    subtitleText: "Promyšlený obsah v elegantním stylu",
    authorText: "Autor publikace",
  },
  {
    id: "business",
    title: "Business / expert",
    desc: "Profesionální styl pro praktické návody a know-how.",
    primary: "#111827",
    textColor: "#111827",
    headingFont: "Inter",
    bodyFont: "Inter",
    bodySize: 18,
    presetId: "a4p",
    titleText: "Praktický byznys průvodce",
    subtitleText: "Postupy, strategie a konkrétní kroky",
    authorText: "Expert / konzultant",
  },
  ,
  /* TM_EBOOK_COVER_TEMPLATES_V1 */
  {
    id: "premium-black",
    title: "Premium / černá obálka",
    desc: "Luxusní tmavá obálka pro byznys, osobní brand nebo exkluzivní obsah.",
    primary: "#c8a96b",
    textColor: "#f5efe2",
    headingFont: "Georgia",
    bodyFont: "Georgia",
    bodySize: 19,
    presetId: "ebook",
    titleText: "Mistrovství v detailu",
    subtitleText: "Prémiový průvodce strategií, stylem a výsledky",
    authorText: "Autor / značka",
    pageBackground: "#0f0f10",
    pageBackground2: "#1b1b1d",
    useGradientBackground: true,
  },
  {
    id: "business-clean",
    title: "Business / clean",
    desc: "Čistá profesionální obálka pro návody, byznys a know-how.",
    primary: "#2563eb",
    textColor: "#f8fafc",
    headingFont: "Inter",
    bodyFont: "Inter",
    bodySize: 18,
    presetId: "ebook",
    titleText: "Jak růst chytře",
    subtitleText: "Systém, který ti pomůže dostat projekt na vyšší úroveň",
    authorText: "Business autor",
    pageBackground: "#0f172a",
    pageBackground2: "#1e3a8a",
    useGradientBackground: true,
  },
  {
    id: "selfhelp-soft",
    title: "Self-help / jemná",
    desc: "Příjemná obálka pro seberozvoj, psychologii a osobní transformaci.",
    primary: "#7c3aed",
    textColor: "#ffffff",
    headingFont: "Georgia",
    bodyFont: "Lora",
    bodySize: 19,
    presetId: "ebook",
    titleText: "Nový začátek",
    subtitleText: "Praktický průvodce změnou myšlení, návyků a života",
    authorText: "Autor seberozvoje",
    pageBackground: "#4c1d95",
    pageBackground2: "#a78bfa",
    useGradientBackground: true,
  },
  {
    id: "romance-deluxe",
    title: "Román / deluxe",
    desc: "Elegantní obálka pro romány, příběhy a emotivní vyprávění.",
    primary: "#be123c",
    textColor: "#fff7fb",
    headingFont: "Georgia",
    bodyFont: "Georgia",
    bodySize: 19,
    presetId: "ebook",
    titleText: "Pod hladinou ticha",
    subtitleText: "Příběh emocí, blízkosti a rozhodnutí, která změní vše",
    authorText: "Autor románu",
    pageBackground: "#831843",
    pageBackground2: "#e11d48",
    useGradientBackground: true,
  },
  {
    id: "cookbook-warm",
    title: "Kuchařka / warm",
    desc: "Teplá a přitažlivá obálka pro recepty, jídlo a lifestyle.",
    primary: "#ea580c",
    textColor: "#fffaf5",
    headingFont: "Georgia",
    bodyFont: "Open Sans",
    bodySize: 18,
    presetId: "workbook",
    titleText: "Chuť domova",
    subtitleText: "Recepty, které si lidé zapamatují a budou chtít vařit znovu",
    authorText: "Autor kuchařky",
    pageBackground: "#7c2d12",
    pageBackground2: "#fb923c",
    useGradientBackground: true,
  },
  {
    id: "kids-storybook",
    title: "Dětská kniha / storybook",
    desc: "Veselá hravá obálka pro děti, pohádky a lehké čtení.",
    primary: "#0ea5e9",
    textColor: "#ffffff",
    headingFont: "Montserrat",
    bodyFont: "Inter",
    bodySize: 20,
    presetId: "workbook",
    titleText: "Dobrodružství za duhou",
    subtitleText: "Barevný příběh plný fantazie, radosti a objevování",
    authorText: "Autor pro děti",
    pageBackground: "#0369a1",
    pageBackground2: "#38bdf8",
    useGradientBackground: true,
  },
];

function resolveCoverTemplateMeta(tplId = "") {
  const id = String(tplId || "").trim();

  const map = {
    detective: {
      coverLayout: "premium",
      coverBadge: "Detektivka",
      coverOverlay: 0.34,
      themeId: "detective",
    },
    kids: {
      coverLayout: "playful",
      coverBadge: "Pro děti",
      coverOverlay: 0.16,
      themeId: "kids",
    },
    romance: {
      coverLayout: "centered",
      coverBadge: "Román",
      coverOverlay: 0.22,
      themeId: "romance",
    },
    literature: {
      coverLayout: "classic",
      coverBadge: "Publikace",
      coverOverlay: 0.18,
      themeId: "literature",
    },
    business: {
      coverLayout: "split",
      coverBadge: "Business",
      coverOverlay: 0.28,
      themeId: "business",
    },
    "premium-black": {
      coverLayout: "premium",
      coverBadge: "Premium",
      coverOverlay: 0.36,
      themeId: "premium-black",
    },
    "business-clean": {
      coverLayout: "split",
      coverBadge: "Know-how",
      coverOverlay: 0.3,
      themeId: "business-clean",
    },
    "selfhelp-soft": {
      coverLayout: "centered",
      coverBadge: "Self-help",
      coverOverlay: 0.2,
      themeId: "selfhelp-soft",
    },
    "romance-deluxe": {
      coverLayout: "centered",
      coverBadge: "Román",
      coverOverlay: 0.18,
      themeId: "romance-deluxe",
    },
    "cookbook-warm": {
      coverLayout: "editorial",
      coverBadge: "Kuchařka",
      coverOverlay: 0.18,
      themeId: "cookbook-warm",
    },
    "kids-storybook": {
      coverLayout: "playful",
      coverBadge: "Dětská kniha",
      coverOverlay: 0.12,
      themeId: "kids-storybook",
    },
  };

  return (
    map[id] || {
      coverLayout: "classic",
      coverBadge: "E-book",
      coverOverlay: 0.22,
      themeId: id || "default",
    }
  );
}

const ebookTemplateGroups = computed(() => {
  const source = Array.isArray(ebookTemplates)
    ? ebookTemplates.filter(Boolean)
    : [];

  const defs = [
    {
      id: "business-practical",
      label: "Business & praktické",
      ids: [
        "lead-magnet",
        "business-book",
        "workbook",
        "mini-course",
        "case-study",
        "checklist-pack",
        "planner-journal",
        "brand-book",
        "onboarding-handbook",
        "sales-playbook",
      ],
    },
    {
      id: "lifestyle-content",
      label: "Lifestyle & obsah",
      ids: ["recipe-book", "poetry-book", "memoir-book"],
    },
    {
      id: "fiction-genres",
      label: "Beletrie & žánry",
      ids: [
        "detective-novel",
        "scifi-adventure",
        "action-story",
        "romance-book",
        "fantasy-book",
        "thriller-book",
        "ya-novel",
      ],
    },
    {
      id: "kids-visual",
      label: "Dětské & vizuální",
      ids: ["kids-story", "comic-book", "fairy-tale-book"],
    },
  ];

  const assigned = new Set(defs.flatMap((group) => group.ids));

  const groups = defs
    .map((group) => ({
      ...group,
      items: source.filter((tpl) => group.ids.includes(String(tpl?.id || ""))),
    }))
    .filter((group) => Array.isArray(group.items) && group.items.length);

  const extras = source.filter((tpl) => !assigned.has(String(tpl?.id || "")));

  if (extras.length) {
    groups.push({
      id: "other",
      label: "Ostatní",
      items: extras,
    });
  }

  return groups;
});

// TM_EBOOK_TEMPLATE_GROUPS_V1
const activeBookTemplateId = ref("");

const activeEbookDocTemplateId = ref("");

const publicDomainEbookTemplates = [
  {
    id: "pd-alice-starter",
    title: "Alice – dobrodružná předloha",
    license: "Public domain předloha",
    description: "Ukázková struktura pro pohádkový / fantasy e-book.",
    book: {
      title: "Alice – ukázková předloha",
      subtitle: "Editovatelný e-book start pro vlastní příběh",
      author: "Public domain inspirace",
      coverBadge: "Free template",
      coverLayout: "playful",
      coverOverlay: 0.24,
    },
    pages: [
      {
        kind: "cover",
        title: "Obálka",
      },
      {
        kind: "intro",
        eyebrow: "Úvod",
        title: "Jak s touto předlohou pracovat",
        lead: "Tahle šablona slouží jako startovací kniha. Text si uprav podle sebe.",
        text: "Nahraď ukázkové kapitoly vlastním příběhem, poznámkami nebo výukovým obsahem. Přidej obálku, bonus a nabídku na konci knihy.",
      },
      {
        kind: "chapter",
        title: "Kapitola 1: Začátek cesty",
        text: "Sem vlož první část příběhu. Můžeš začít scénou, otázkou nebo problémem, který čtenáře okamžitě vtáhne do děje.",
      },
      {
        kind: "chapter",
        title: "Kapitola 2: Objev",
        text: "Tady rozveď hlavní myšlenku. U public-domain inspirace můžeš pracovat s vlastní interpretací, komentářem nebo novým zpracováním.",
      },
      {
        kind: "offer",
        badge: "Bonus",
        title: "Pokračuj vlastním produktem",
        lead: "Přidej bonusovou kapitolu, pracovní list nebo pokračování.",
        price: "0 Kč",
        oldPrice: "",
        ctaText: "Otevřít e-book",
      },
    ],
  },
  {
    id: "pd-sherlock-starter",
    title: "Detektivní e-book",
    license: "Public domain předloha",
    description: "Struktura pro detektivku, případovou studii nebo mystery obsah.",
    book: {
      title: "Detektivní případ",
      subtitle: "Editovatelná předloha pro napínavý obsah",
      author: "Public domain inspirace",
      coverBadge: "Mystery",
      coverLayout: "dark",
      coverOverlay: 0.34,
    },
    pages: [
      {
        kind: "cover",
        title: "Obálka",
      },
      {
        kind: "intro",
        eyebrow: "Briefing",
        title: "Případ začíná",
        lead: "Představ problém, záhadu nebo otázku, kterou bude čtenář řešit.",
        text: "Tato předloha se hodí nejen pro beletrii, ale i pro případové studie, návody a analytické materiály.",
      },
      {
        kind: "chapter",
        title: "Kapitola 1: Stopa",
        text: "Popiš první indicii. U naučného e-booku zde může být první problém zákazníka nebo první důležitý princip.",
      },
      {
        kind: "chapter",
        title: "Kapitola 2: Rozuzlení",
        text: "Vysvětli závěr, řešení nebo postup. Přidej jasný výsledek a doporučení pro čtenáře.",
      },
      {
        kind: "checklist",
        title: "Checklist čtenáře",
        items: ["Co jsem zjistil", "Co mám ověřit", "Jaký je další krok"],
      },
    ],
  },
  {
    id: "pd-art-of-war-starter",
    title: "Strategická příručka",
    license: "Public domain předloha",
    description: "Předloha pro byznys, strategii, mindset nebo praktický návod.",
    book: {
      title: "Strategická příručka",
      subtitle: "Od myšlenky k jasnému postupu",
      author: "Public domain inspirace",
      coverBadge: "Strategy",
      coverLayout: "bold",
      coverOverlay: 0.28,
    },
    pages: [
      {
        kind: "cover",
        title: "Obálka",
      },
      {
        kind: "intro",
        eyebrow: "Strategie",
        title: "Nejdřív směr, potom akce",
        lead: "Tahle předloha pomáhá převést znalost do jasných kroků.",
        text: "Použij ji pro vlastní návod, mini-kurz, pracovní sešit nebo placený digitální produkt.",
      },
      {
        kind: "chapter",
        title: "Princip 1: Poznej situaci",
        text: "Popiš kontext, problém a cílového čtenáře. Silný produkt začíná tím, že přesně ví, komu pomáhá.",
      },
      {
        kind: "chapter",
        title: "Princip 2: Navrhni postup",
        text: "Rozděl řešení do jednoduchých kroků. Každý krok by měl být konkrétní, ověřitelný a použitelný.",
      },
      {
        kind: "cta",
        title: "Další krok",
        text: "Přidej odkaz na bonus, konzultaci, kurz nebo navazující produkt.",
        buttonLabel: "Pokračovat",
        note: "CTA můžeš později propojit s funnel builderem nebo digitálním produktem.",
      },
    ],
  },
];

function applyPublicDomainEbookTemplate(tpl) {
  if (!tpl) return;

  activeEbookDocTemplateId.value = String(tpl.id || "");

  const srcBook = tpl.book || {};
  book.title = String(srcBook.title || book.title || "");
  book.subtitle = String(srcBook.subtitle || book.subtitle || "");
  book.author = String(srcBook.author || book.author || "");
  book.coverBadge = String(srcBook.coverBadge || book.coverBadge || "E-book");
  book.coverLayout = String(srcBook.coverLayout || book.coverLayout || "classic");
  book.coverOverlay = Number(srcBook.coverOverlay ?? book.coverOverlay ?? 0.22);
  book.spineTitle = String(book.title || book.spineTitle || "");

  const srcPages = Array.isArray(tpl.pages) ? tpl.pages : [];
  if (!srcPages.length) return;

  pages.value = normalizePagesList(
    srcPages.map((page) => ({
      ...createPage(String(page?.kind || "text")),
      ...(page || {}),
      id: uid("page"),
    })),
  );

  activePageId.value = String(pages.value?.[0]?.id || "");
  scheduleAutosave();
}


function applyEbookDocTemplate(tpl) {
  if (!tpl) return;

  activeEbookDocTemplateId.value = String(tpl.id || "");

  const srcBook = tpl.book || {};
  book.title = String(srcBook.title || book.title || "");
  book.subtitle = String(srcBook.subtitle || book.subtitle || "");
  book.author = String(srcBook.author || book.author || "");
  book.coverImage = String(srcBook.coverImage || book.coverImage || "");
  book.coverBadge = String(srcBook.coverBadge || book.coverBadge || "E-book");
  book.coverLayout = String(
    srcBook.coverLayout || book.coverLayout || "classic",
  );
  book.coverOverlay = Number(srcBook.coverOverlay ?? book.coverOverlay ?? 0.22);

  const srcPages = Array.isArray(tpl.pages) ? tpl.pages : [];
  if (!srcPages.length) return;

  const outline = srcPages.map((p) => {
    const kind = String(p?.kind || "text");
    const base = createPage(kind);
    return { ...base, ...(p || {}) };
  });

  const normalized = normalizePagesList(outline);
  pages.value = normalized;
  activePageId.value = String(normalized?.[0]?.id || "");
  generateTableOfContents();
}

function applyBookTemplate(tpl) {
  if (!tpl) return;

  const coverMeta = resolveCoverTemplateMeta(tpl.id);

  activeBookTemplateId.value = String(tpl.id || "");
  book.pagePresetId = String(tpl.presetId || book.pagePresetId || "ebook");

  book.primary = String(tpl.primary || book.primary || "#6d5dfc");
  book.textColor = String(tpl.textColor || book.textColor || "#111827");
  book.textMuted = String(tpl.textMuted || book.textMuted || "#6b7280");

  book.pageBackground = String(
    tpl.pageBackground || book.pageBackground || "#ffffff",
  );
  book.pageBackground2 = String(
    tpl.pageBackground2 || book.pageBackground2 || "#f8fafc",
  );
  book.useGradientBackground = Boolean(
    tpl.useGradientBackground ?? book.useGradientBackground ?? false,
  );
  book.pageShadow = Number(tpl.pageShadow ?? book.pageShadow ?? 18);
  book.pageRadius = Number(tpl.pageRadius ?? book.pageRadius ?? 28);
  book.primaryShadow = Number(tpl.primaryShadow ?? book.primaryShadow ?? 0.22);

  book.headingFont = String(tpl.headingFont || book.headingFont || "Inter");
  book.bodyFont = String(tpl.bodyFont || book.bodyFont || "Inter");

  book.headingSize = Number(tpl.headingSize || book.headingSize || 42);
  book.bodySize = Number(tpl.bodySize || book.bodySize || 18);

  book.headingWeight = String(tpl.headingWeight || book.headingWeight || "800");
  book.bodyWeight = String(tpl.bodyWeight || book.bodyWeight || "400");

  book.lineHeight = Number(tpl.lineHeight || book.lineHeight || 1.8);
  book.letterSpacing = String(tpl.letterSpacing || book.letterSpacing || "0px");

  book.title = String(tpl.titleText || book.title || "");
  book.subtitle = String(tpl.subtitleText || book.subtitle || "");
  book.author = String(tpl.authorText || book.author || "");

  book.coverThemeId = String(coverMeta.themeId || tpl.id || "");
  book.coverLayout = String(
    coverMeta.coverLayout || book.coverLayout || "classic",
  );
  book.coverBadge = String(coverMeta.coverBadge || book.coverBadge || "E-book");
  book.coverOverlay = Number(
    coverMeta.coverOverlay != null
      ? coverMeta.coverOverlay
      : book.coverOverlay || 0.22,
  );
  book.spineTitle = String(
    book.title || tpl.titleText || book.spineTitle || "",
  );
  book.backCoverText = String(
    book.backCoverText ||
      tpl.subtitleText ||
      "Stručný popis knihy, přínos pro čtenáře a důvod, proč ji otevřít právě teď.",
  );

  // automaticky vytvoří strukturu knihy
  generateTemplateOutline();
  generateTableOfContents();
}

function applyTypographyPreset(kind) {
  if (kind === "modern") {
    book.headingFont = "Inter";
    book.bodyFont = "Inter";
    book.headingSize = 42;
    book.bodySize = 18;
    book.headingWeight = "800";
    book.bodyWeight = "400";
    book.lineHeight = 1.8;
    book.letterSpacing = "0px";
    return;
  }

  if (kind === "book") {
    book.headingFont = "Merriweather";
    book.bodyFont = "Georgia";
    book.headingSize = 40;
    book.bodySize = 19;
    book.headingWeight = "700";
    book.bodyWeight = "400";
    book.lineHeight = 1.9;
    book.letterSpacing = "0px";
    return;
  }

  if (kind === "magazine") {
    book.headingFont = "Montserrat";
    book.bodyFont = "Open Sans";
    book.headingSize = 46;
    book.bodySize = 17;
    book.headingWeight = "900";
    book.bodyWeight = "400";
    book.lineHeight = 1.7;
    book.letterSpacing = "0.3px";
    return;
  }

  if (kind === "elegant") {
    book.headingFont = "Playfair Display";
    book.bodyFont = "Lora";
    book.headingSize = 44;
    book.bodySize = 18;
    book.headingWeight = "700";
    book.bodyWeight = "400";
    book.lineHeight = 1.85;
    book.letterSpacing = "0.2px";
  }
}

function applyHeadingStyle(style) {
  if (style === "book") {
    book.headingSize = 42;
    book.headingWeight = "800";
    book.letterSpacing = "-0.5px";
    book.lineHeight = 1.25;
  }

  if (style === "modern") {
    book.headingSize = 48;
    book.headingWeight = "700";
    book.letterSpacing = "-1px";
    book.lineHeight = 1.2;
  }

  if (style === "magazine") {
    book.headingSize = 56;
    book.headingWeight = "900";
    book.letterSpacing = "-1.5px";
    book.lineHeight = 1.1;
  }

  if (style === "minimal") {
    book.headingSize = 36;
    book.headingWeight = "600";
    book.letterSpacing = "0px";
    book.lineHeight = 1.4;
  }

  if (style === "elegant") {
    book.headingSize = 46;
    book.headingWeight = "700";
    book.letterSpacing = "0.5px";
    book.lineHeight = 1.3;
  }
}

/* TM_EBOOK_TEMPLATE_OUTLINE_V2_SCRIPT */
const activeBookTemplate = computed(
  () =>
    (Array.isArray(bookTemplates) ? bookTemplates.filter(Boolean) : []).find(
      (tpl) =>
        String(tpl?.id || "") === String(activeBookTemplateId.value || ""),
    ) || null,
);

function buildTemplateOutline(templateId) {
  function make(kind, extra = {}) {
    if (kind === "cover") {
      return {
        id: uid("page"),
        kind: "cover",
        title: "Obálka",
        text: "",
        items: [],
        ...extra,
      };
    }
    if (kind === "chapter") {
      return {
        id: uid("page"),
        kind: "chapter",
        title: "Nová kapitola",
        text: "Sem napiš úvod kapitoly, hlavní myšlenku a shrnutí.",
        items: [],
        ...extra,
      };
    }
    if (kind === "offer") {
      return {
        id: uid("page"),
        kind: "offer",
        badge: "Hotovo",
        title: "Tvoje kniha je připravená",
        lead: "Kompletní e-book připravený ke čtení i prodeji.",
        price: "490 Kč",
        oldPrice: "790 Kč",
        ctaText: "Koupit e-book",
        ctaSubtext: "PDF + okamžité stažení",
        productSlug: "",
        benefits: [
          "Praktické tipy a konkrétní kroky",
          "Přehledná struktura a jasné kapitoly",
          "Okamžité použití v praxi",
        ],
        items: [],
      };
    }

    if (kind === "checklist") {
      return {
        id: uid("page"),
        kind: "checklist",
        title: "Checklist",
        text: "",
        items: ["První bod", "Druhý bod", "Třetí bod"],
        ...extra,
      };
    }
    if (kind === "quote") {
      return {
        id: uid("page"),
        kind: "quote",
        title: "Citace",
        quoteText:
          "Sem napiš silnou myšlenku, citaci nebo hlavní poselství kapitoly.",
        quoteAuthor: "Autor citace",
        ...extra,
      };
    }
    if (kind === "tip") {
      return {
        id: uid("page"),
        kind: "tip",
        title: "Důležitý tip",
        text: "Sem napiš krátké doporučení, upozornění nebo praktický tip pro čtenáře.",
        ...extra,
      };
    }
    if (kind === "columns") {
      return {
        id: uid("page"),
        kind: "columns",
        title: "Dva sloupce",
        leftTitle: "Levý sloupec",
        leftText: "Sem napiš obsah levého sloupce.",
        rightTitle: "Pravý sloupec",
        rightText: "Sem napiš obsah pravého sloupce.",
        ...extra,
      };
    }
    if (kind === "toc") {
      return {
        id: uid("page"),
        kind: "toc",
        title: "Obsah knihy",
        includeIntro: true,
        includeChapters: true,
        includeTextPages: false,
        includeBonusPages: false,
        ...extra,
      };
    }
    if (kind === "image") {
      return {
        id: uid("page"),
        kind: "image",
        title: "Obrázková strana",
        imageUrl: "",
        text: "Krátký popisek obrázku.",
        ...extra,
      };
    }
    if (kind === "gallery") {
      return {
        id: uid("page"),
        kind: "gallery",
        title: "Galerie",
        images: ["", "", ""],
        ...extra,
      };
    }
    if (kind === "callout") {
      return {
        id: uid("page"),
        kind: "callout",
        title: "Důležité upozornění",
        text: "Sem napiš zvýrazněný blok s důležitým sdělením.",
        ...extra,
      };
    }
    if (kind === "price") {
      return {
        id: uid("page"),
        kind: "price",
        title: "Cenová karta",
        badge: "Doporučeno",
        price: "499 Kč",
        text: "Stručné vysvětlení nabídky.",
        features: ["První benefit", "Druhý benefit", "Třetí benefit"],
        ...extra,
      };
    }
    if (kind === "faq") {
      return {
        id: uid("page"),
        kind: "faq",
        title: "Často kladené otázky",
        items: [
          { q: "Otázka 1", a: "Odpověď 1" },
          { q: "Otázka 2", a: "Odpověď 2" },
        ],
        ...extra,
      };
    }
    if (kind === "references") {
      return {
        id: uid("page"),
        kind: "references",
        title: "Reference",
        items: [
          { text: "Skvělý obsah, který mi pomohl.", name: "Čtenář / klient" },
          { text: "Praktické a srozumitelné.", name: "Další reference" },
        ],
        ...extra,
      };
    }
    if (kind === "author") {
      return {
        id: uid("page"),
        kind: "author",
        title: book.author || "Autor",
        role: "Autor / tvůrce",
        bio: "Sem napiš krátké představení autora a jeho zkušenosti.",
        avatarUrl: "",
        ...extra,
      };
    }
    if (kind === "cta") {
      return {
        id: uid("page"),
        kind: "cta",
        title: "Pokračuj dál",
        text: "Sem napiš další krok, výzvu nebo nabídku pro čtenáře.",
        buttonLabel: "Chci pokračovat",
        note: "Krátká doplňující poznámka.",
        ...extra,
      };
    }
    if (kind === "bonus") {
      return {
        id: uid("page"),
        kind: "bonus",
        title: "Bonusy ke knize",
        text: "Doplňkové materiály, checklisty nebo pracovní listy.",
        items: ["Bonus 1", "Bonus 2", "Bonus 3"],
        ...extra,
      };
    }
    if (kind === "block-text") {
      return {
        id: uid("page"),
        kind: "block-text",
        title: "Bloková strana",
        blocks: [
          {
            id: uid("block"),
            type: "heading",
            content: "Úvodní blok",
            items: [],
          },
          {
            id: uid("block"),
            type: "text",
            content: "Sem napiš obsah prvního bloku.",
            items: [],
          },
        ],
        items: [],
      };
    }
    return {
      id: uid("page"),
      kind: "text",
      title: "Textová strana",
      text: "Sem napiš obsah stránky. Může to být delší odstavec, poznámka nebo konkrétní postup.",
      items: [],
      ...extra,
    };
  }

  if (templateId === "detective") {
    return [
      make("cover", { title: "Obálka" }),
      make("toc", { title: "Obsah případu" }),
      make("quote", {
        title: "Úvodní citace",
        quoteText: "Každá stopa vede k pravdě.",
        quoteAuthor: "Vypravěč",
      }),
      make("chapter", {
        title: "Kapitola 1 · Zmizení",
        text: "Představ zápletku, místo a první indicie.",
      }),
      make("chapter", {
        title: "Kapitola 2 · Stopy",
        text: "Rozveď podezřelé, motivy a první zvraty.",
      }),
      make("callout", {
        title: "Důležitá stopa",
        text: "Sem dej klíčové odhalení nebo důležitý detail.",
      }),
      make("chapter", {
        title: "Kapitola 3 · Rozuzlení",
        text: "Vyvrcholení, odhalení a konečný závěr.",
      }),
      make("author", { title: book.author || "Autor detektivky" }),
    ];
  }

  if (templateId === "kids") {
    return [
      make("cover", { title: "Obálka" }),
      make("gallery", { title: "Barevná galerie", images: ["", "", "", ""] }),
      make("chapter", {
        title: "Kapitola 1 · Dobrodružství začíná",
        text: "Krátký a hravý úvod pro děti.",
      }),
      make("tip", {
        title: "Zkus si to",
        text: "Sem dej malý úkol nebo interaktivní tip pro malé čtenáře.",
      }),
      make("checklist", {
        title: "Co si zapamatovat",
        items: ["Hlavní hrdina", "Co se stalo", "Co bylo vtipné"],
      }),
      make("bonus", {
        title: "Bonusy pro děti",
        items: ["Omalovánka", "Mini hra", "Otázky ke kapitole"],
      }),
      make("author", {
        title: book.author || "Dětský autor",
        role: "Autor dětských příběhů",
      }),
    ];
  }

  if (templateId === "romance") {
    return [
      make("cover", { title: "Obálka" }),
      make("toc", { title: "Obsah příběhu" }),
      make("quote", {
        title: "Citace",
        quoteText: "Někdy stačí jediný pohled a změní se celý příběh.",
        quoteAuthor: "Vypravěč",
      }),
      make("chapter", {
        title: "Kapitola 1 · Setkání",
        text: "První setkání, emoce a atmosféra.",
      }),
      make("chapter", {
        title: "Kapitola 2 · Napětí",
        text: "Konflikt, pochybnosti a prohloubení vztahu.",
      }),
      make("chapter", {
        title: "Kapitola 3 · Rozhodnutí",
        text: "Vyvrcholení, rozhodnutí a uzavření příběhu.",
      }),
      make("author", { title: book.author || "Autor románu" }),
    ];
  }

  if (templateId === "literature") {
    return [
      make("cover", { title: "Obálka" }),
      make("toc", { title: "Obsah publikace" }),
      make("chapter", {
        title: "Úvod",
        text: "Uveď čtenáře do tématu a vysvětli směr publikace.",
      }),
      make("text", {
        title: "Hlavní část",
        text: "Rozveď hlavní myšlenky, argumenty nebo literární analýzu.",
      }),
      make("columns", {
        title: "Srovnání",
        leftTitle: "Myšlenka A",
        rightTitle: "Myšlenka B",
      }),
      make("references", { title: "Reference" }),
      make("author", { title: book.author || "Autor publikace" }),
    ];
  }

  if (templateId === "business") {
    return [
      make("cover", { title: "Obálka" }),
      make("toc", { title: "Obsah průvodce" }),
      make("chapter", {
        title: "Kapitola 1 · Kontext",
        text: "Popiš problém, příležitost a cíl dokumentu.",
      }),
      make("checklist", {
        title: "Akční checklist",
        items: ["Krok 1", "Krok 2", "Krok 3"],
      }),
      make("price", {
        title: "Nabídka / produkt",
        price: "1 990 Kč",
        features: ["Strategie", "Šablony", "Podpora"],
      }),
      make("faq", { title: "FAQ" }),
      make("cta", {
        title: "Další krok",
        buttonLabel: "Chci to zavést",
        note: "Kontakt / odkaz / bonus",
      }),
      make("author", {
        title: book.author || "Expert / konzultant",
        role: "Expert / konzultant",
      }),
    ];
  }

  return [make("cover"), make("chapter"), make("text")];
}

/* TM_EBOOK_NORMALIZE_WRITES_V2 */
function generateTemplateOutline() {
  const tpl = activeBookTemplate.value;
  if (!tpl) return;
  const outline = buildTemplateOutline(String(tpl.id || ""));
  if (!Array.isArray(outline) || !outline.length) return;
  const normalized = normalizePagesList(outline);
  pages.value = normalized;
  activePageId.value = String(normalized?.[0]?.id || "");
}
function generateTableOfContents() {
  const chapterPages = pages.value.filter((p) => p.kind === "chapter");

  const tocItems = chapterPages.map((p, i) => ({
    title: p.title || `Kapitola ${i + 1}`,
    page: i + 1,
  }));

  const tocPage = {
    id: uid("page"),
    kind: "toc",
    title: "Obsah",
    items: tocItems,
  };

  pages.value.unshift(tocPage);
}
// === BOOK DESIGN SETTINGS ===
const book = reactive({
  title: "",
  subtitle: "",
  author: "",
  coverImage: "",
  coverThemeId: "",
  coverLayout: "classic",
  coverBadge: "E-book",
  coverOverlay: 0.22,
  spineTitle: "",
  backCoverText: "",

  headingFont: "Inter",
  bodyFont: "Inter",

  headingSize: 42,
  bodySize: 18,

  headingWeight: "800",
  bodyWeight: "400",

  lineHeight: 1.8,
  letterSpacing: "0px",

  primary: "#6d5dfc",
  textColor: "#111827",
  textMuted: "#6b7280",

  pageBackground: "#ffffff",
  pageBackground2: "#f8fafc",

  useGradientBackground: false,

  pageShadow: 18,
  pageRadius: 28,
  primaryShadow: 0.22,
  paragraphIndent: 0,
  writerMaxWidth: 760,
  paragraphSpacing: 16,
});

function createPage(kind) {
  if (kind === "cover") {
    return {
      id: uid("page"),
      kind: "cover",
      title: "Obálka",
      text: "",
      items: [],
    };
  }
  if (kind === "chapter") {
    return {
      id: uid("page"),
      kind: "chapter",
      title: "Nová kapitola",
      text: "Sem napiš úvod kapitoly, hlavní myšlenku a shrnutí.",
      items: [],
    };
  }
  if (kind === "intro") {
    return {
      id: uid("page"),
      kind: "intro",
      eyebrow: "Úvod",
      title: "Vítej v této knize",
      lead: "Krátké naladění čtenáře a vysvětlení, co mu tato kniha přinese.",
      text: "Sem napiš úvod knihy, kontext, proč vznikla, pro koho je určená a jak ji nejlépe číst.",
      textColor: "#111827",
      textAlign: "left",
      lineHeight: 1.8,
      bold: false,
      italic: false,
      underline: false,
      items: [],
    };
  }
  if (kind === "offer") {
    return {
      id: uid("page"),
      kind: "offer",
      badge: "Hotovo",
      title: "Tvoje kniha je připravená",
      lead: "Kompletní e-book připravený ke čtení i prodeji.",
      price: "490 Kč",
      oldPrice: "790 Kč",
      ctaText: "Koupit e-book",
      ctaSubtext: "PDF + okamžité stažení",
      productSlug: "",
      benefits: [
        "Praktické tipy a konkrétní kroky",
        "Přehledná struktura a jasné kapitoly",
        "Okamžité použití v praxi",
      ],
      items: [],
    };
  }
  if (kind === "checklist") {
    return {
      id: uid("page"),
      kind: "checklist",
      title: "Checklist",
      text: "",
      items: ["První bod", "Druhý bod", "Třetí bod"],
    };
  }
  if (kind === "block-text") {
    return {
      id: uid("page"),
      kind: "block-text",
      title: "Bloková strana",
      blocks: [
        {
          id: uid("block"),
          type: "heading",
          content: "Nadpis bloku",
          items: [],
        },
        {
          id: uid("block"),
          type: "text",
          content:
            "Sem napiš hlavní obsah bloku. Může to být odstavec, vysvětlení nebo konkrétní postup.",
          items: [],
        },
      ],
    };
  }
  return {
    id: uid("page"),
    kind: "text",
    title: "Textová strana",
    text: "Sem napiš obsah stránky. Může to být delší odstavec, poznámka nebo konkrétní postup.",
    items: [],
  };
}

const pages = ref([
  createPage("cover"),
  createPage("chapter"),
  createPage("text"),
]);

const activePageId = ref(String(pages.value?.[0]?.id || ""));

const draggedPageId = ref("");
const dropPageId = ref("");

/* TM_EBOOK_PAGEGUARD_ANCHORED_V2 */
function normalizePageEntry(page) {
  try {
    if (!page || typeof page !== "object" || Array.isArray(page)) return null;

    const rawKind = String(page.kind || "text");
    const safeKind = [
      "cover",
      "chapter",
      "intro",
      "offer",
      "checklist",
      "block-text",
      "text",
      "toc",
      "faq",
      "references",
      "author",
      "cta",
      "bonus",
        "image",
        "gallery",
        "callout",
        "price",
        "quote",
        "columns",
        "tip",
    ].includes(rawKind)
      ? rawKind
      : "text";

    const base = createPage(safeKind);
    const merged = {
      ...base,
      ...page,
      id: String(page.id || base.id || uid("page")),
      kind: safeKind,
      items: Array.isArray(page.items)
        ? page.items.filter(Boolean)
        : Array.isArray(base.items)
          ? base.items.filter(Boolean)
          : [],
    };

    return safeKind === "block-text" ? normalizeBlockTextPage(merged) : merged;
  } catch (_e) {
    return null;
  }
}

function normalizePagesList(input) {
  const list = Array.isArray(input) ? input : [];
  const next = list.map(normalizePageEntry).filter(Boolean);
  return next.length
    ? next
    : [createPage("cover"), createPage("chapter"), createPage("text")];
}

const activePreset = computed(
  () =>
    (Array.isArray(pagePresets) ? pagePresets.filter(Boolean) : []).find(
      (p) => String(p?.id || "") === String(book.pagePresetId || ""),
    ) || pagePresets[0],
);

const pagesWithNumbers = computed(() =>
  normalizePagesList(pages.value).map((page, index) => ({
    ...page,
    pageNo: index + 1,
  })),
);

/* TM_EBOOK_TEMPLATE_ID_GUARD_V1 */
/* TM_EBOOK_TEMPLATE_PAGES_GUARD_V1 */
const safePages = computed(() => normalizePagesList(pages.value));

const activePageIndex = computed(() =>
  (Array.isArray(pages.value) ? pages.value : []).findIndex(
    (p) => String(p?.id || "") === String(activePageId.value || ""),
  ),
);

const activePage = computed(() => {
  const idx = activePageIndex.value;
  if (idx < 0) return null;
  return pages.value[idx] || null;
});

/* TM_EBOOK_PHASE3_TEXTSPLIT_FIX_V1 */
const isAutoSplittingTextPage = ref(false);

function findTextSplitIndex(text, targetIndex) {
  const raw = String(text || "");
  const len = raw.length;
  if (!len) return 0;

  const target = Math.max(160, Math.min(len - 80, Number(targetIndex || 0)));

  const newlineIdx = raw.lastIndexOf("\n", target);
  if (newlineIdx >= 160) return newlineIdx;

  const sentenceIdx = Math.max(
    raw.lastIndexOf(". ", target),
    raw.lastIndexOf("! ", target),
    raw.lastIndexOf("? ", target),
  );
  if (sentenceIdx >= 160) return sentenceIdx + 1;

  const spaceIdx = raw.lastIndexOf(" ", target);
  if (spaceIdx >= 160) return spaceIdx;

  return target;
}

function makeTextContinuationPage(sourcePage, textPart) {
  return {
    ...createPage("text"),
    title: String(sourcePage?.title || "Textová strana") + " (pokračování)",
    text: String(textPart || ""),
    textAlign: String(sourcePage?.textAlign || "left"),
    textColor: String(sourcePage?.textColor || book.textColor || "#111827"),
    lineHeight: Number(sourcePage?.lineHeight || book.lineHeight || 1.8),
    bold: !!sourcePage?.bold,
    italic: !!sourcePage?.italic,
    underline: !!sourcePage?.underline,
    __autoContinuedFrom: String(sourcePage?.id || ""),
  };
}

function rebalanceActiveTextOverflow() {
  try {
    if (isAutoSplittingTextPage.value) return;

    const idx = activePageIndex.value;
    if (idx < 0) return;

    const page = pages.value[idx];
    if (!page || page.kind !== "text") return;

    const overflow = activePageOverflow?.value || {};
    if (!overflow.isOverflow) return;

    const body = String(page.text || "");
    if (!body || body.trim().length < 500) return;

    const clientHeight = Math.max(1, Number(overflow.clientHeight || 0));
    const scrollHeight = Math.max(
      clientHeight,
      Number(overflow.scrollHeight || 0),
    );
    const ratio = Math.max(0.38, Math.min(0.9, clientHeight / scrollHeight));
    const splitAt = findTextSplitIndex(
      body,
      Math.floor(body.length * ratio * 0.985),
    );

    if (splitAt < 180 || splitAt >= body.length - 80) return;

    const head = body.slice(0, splitAt).trimEnd();
    const tail = body.slice(splitAt).trimStart();

    if (!head || !tail) return;

    isAutoSplittingTextPage.value = true;
    page.text = head;

    const nextPage = pages.value[idx + 1];
    if (
      nextPage &&
      nextPage.kind === "text" &&
      String(nextPage.__autoContinuedFrom || "") === String(page.id || "")
    ) {
      nextPage.text = tail;
    } else {
      pages.value.splice(idx + 1, 0, makeTextContinuationPage(page, tail));
    }

    nextTick(() => {
      try {
        refreshEditorAutoHeights();
      } catch (_e) {}
      isAutoSplittingTextPage.value = false;
    });
  } catch (_e) {
    isAutoSplittingTextPage.value = false;
  }
}

/* TM_EBOOK_PHASE2_OVERFLOW_REAL_V1 */
const activePageOverflow = ref({
  isOverflow: false,
  overBy: 0,
  scrollHeight: 0,
  clientHeight: 0,
});

function measureActivePageOverflow() {
  try {
    if (typeof document === "undefined") return;
    const el = document.querySelector(".tm-ebPage");
    if (!el) {
      activePageOverflow.value = {
        isOverflow: false,
        overBy: 0,
        scrollHeight: 0,
        clientHeight: 0,
      };
      return;
    }
    const scrollHeight = Number(el.scrollHeight || 0);
    const clientHeight = Number(el.clientHeight || 0);
    const overBy = Math.max(0, scrollHeight - clientHeight);
    activePageOverflow.value = {
      isOverflow: overBy > 2,
      overBy,
      scrollHeight,
      clientHeight,
    };
  } catch (_e) {}
}

const chapters = computed(() =>
  pagesWithNumbers.value.filter((page) => page && page.kind === "chapter"),
);

const tocItems = computed(() => {
  const tocPage = activePage.value?.kind === "toc" ? activePage.value : null;

  const includeIntro = tocPage?.includeIntro !== false;
  const includeChapters = tocPage?.includeChapters !== false;
  const includeTextPages = tocPage?.includeTextPages === true;
  const includeBonusPages = tocPage?.includeBonusPages === true;

  return pagesWithNumbers.value.filter((page) => {
    if (page.kind === "toc") return false;
    if (page.kind === "cover") return false;

    if (page.kind === "intro") return includeIntro;
    if (page.kind === "chapter") return includeChapters;
    if (page.kind === "text") return includeTextPages;

    if (
      ["faq", "references", "author", "cta", "bonus", "checklist"].includes(
        page.kind,
      )
    ) {
      return includeBonusPages;
    }

    return false;
  });
});

const canMoveUp = computed(() => activePageIndex.value > 0);
const canMoveDown = computed(
  () =>
    activePageIndex.value >= 0 &&
    activePageIndex.value < pages.value.length - 1,
);

function pageStyleFor(_page) {
  const primary = String(book.primary || "#6d5dfc");
  const textColor = String(book.textColor || "#111827");
  const bg1 = String(book.pageBackground || "#ffffff");
  const bg2 = String(book.pageBackground2 || "#f8fafc");
  const shadow = Number(book.pageShadow || 18);
  const radius = Number(book.pageRadius || 28);
  const primaryShadow = Number(book.primaryShadow || 0.22);

  return {
    "--tm-eb-accent": primary,
    "--tm-eb-text": textColor,
    "--tm-eb-muted": String(book.textMuted || "#6b7280"),
    "--tm-eb-heading-font": String(book.headingFont || "Inter"),
    "--tm-eb-body-font": String(book.bodyFont || "Inter"),
    "--tm-eb-heading-size": `${Number(book.headingSize || 42)}px`,
    "--tm-eb-heading-weight": String(book.headingWeight || "800"),
    "--tm-eb-body-size": `${Number(book.bodySize || 18)}px`,
    "--tm-eb-body-weight": String(book.bodyWeight || "400"),
    "--tm-eb-line-height": Number(book.lineHeight || 1.8),
    "--tm-eb-letter-spacing": String(book.letterSpacing || "0px"),
    color: textColor,
    background: book.useGradientBackground
      ? `linear-gradient(180deg, ${bg1} 0%, ${bg2} 100%)`
      : bg1,
    borderRadius: `${radius}px`,
    boxShadow: `0 20px ${shadow * 2}px rgba(15, 23, 42, 0.18), 0 0 0 1px rgba(255,255,255,0.7), 0 24px 60px rgba(109,93,252,${primaryShadow})`,
    aspectRatio: `${activePreset.value.w} / ${activePreset.value.h}`,
  };
}

const pageStyle = computed(() => {
  const primary = String(book.primary || "#6d5dfc");
  const textColor = String(book.textColor || "#111827");
  const bg1 = String(book.pageBackground || "#ffffff");
  const bg2 = String(book.pageBackground2 || "#f8fafc");
  const shadow = Number(book.pageShadow || 18);
  const radius = Number(book.pageRadius || 28);
  const primaryShadow = Number(book.primaryShadow || 0.22);

  return {
    "--tm-eb-accent": primary,
    "--tm-eb-text": textColor,
    "--tm-eb-muted": String(book.textMuted || "#6b7280"),

    "--tm-eb-heading-size": `${Number(book.headingSize || 42)}px`,
    "--tm-eb-heading-weight": String(book.headingWeight || "800"),
    "--tm-eb-body-size": `${Number(book.bodySize || 18)}px`,
    "--tm-eb-body-weight": String(book.bodyWeight || "400"),
    "--tm-eb-line-height": String(book.lineHeight || 1.8),
    "--tm-eb-letter-spacing": String(book.letterSpacing || "0px"),

    color: textColor,
    background: book.useGradientBackground
      ? `linear-gradient(180deg, ${bg1} 0%, ${bg2} 100%)`
      : bg1,
    borderRadius: `${radius}px`,
    boxShadow: `0 20px ${shadow * 2}px rgba(15, 23, 42, 0.18), 0 0 0 1px rgba(255,255,255,0.7), 0 24px 60px rgba(109,93,252,${primaryShadow})`,
  };
});

const checklistText = computed({
  get() {
    if (!activePage.value || activePage.value.kind !== "checklist") return "";
    return Array.isArray(activePage.value.items)
      ? activePage.value.items.join("\n")
      : "";
  },
  set(val) {
    const idx = activePageIndex.value;
    if (idx < 0) return;
    if (pages.value[idx].kind !== "checklist") return;
    pages.value[idx].items = String(val || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
  },
});

/* TM_EBOOK_MEDIA_CARDS_V2_COMPUTED */
/* TM_EBOOK_BOOK_PAGES_V1_COMPUTED */
const faqText = computed({
  get() {
    if (!activePage.value || activePage.value.kind !== "faq") return "";
    return Array.isArray(activePage.value.items)
      ? activePage.value.items
          .map((x) => `${x.q || ""} | ${x.a || ""}`)
          .join("\n")
      : "";
  },
  set(val) {
    const idx = activePageIndex.value;
    if (idx < 0 || pages.value[idx].kind !== "faq") return;
    pages.value[idx].items = String(val || "")
      .split("\n")
      .map((row) => row.trim())
      .filter(Boolean)
      .map((row) => {
        const parts = row.split("|");
        return {
          q: String(parts[0] || "").trim(),
          a: String(parts.slice(1).join("|") || "").trim(),
        };
      });
  },
});

const referencesText = computed({
  get() {
    if (!activePage.value || activePage.value.kind !== "references") return "";
    return Array.isArray(activePage.value.items)
      ? activePage.value.items
          .map((x) => `${x.text || ""} | ${x.name || ""}`)
          .join("\n")
      : "";
  },
  set(val) {
    const idx = activePageIndex.value;
    if (idx < 0 || pages.value[idx].kind !== "references") return;
    pages.value[idx].items = String(val || "")
      .split("\n")
      .map((row) => row.trim())
      .filter(Boolean)
      .map((row) => {
        const parts = row.split("|");
        return {
          text: String(parts[0] || "").trim(),
          name: String(parts.slice(1).join("|") || "").trim(),
        };
      });
  },
});

const bonusItemsText = computed({
  get() {
    if (!activePage.value || activePage.value.kind !== "bonus") return "";
    return Array.isArray(activePage.value.items)
      ? activePage.value.items.join("\n")
      : "";
  },
  set(val) {
    const idx = activePageIndex.value;
    if (idx < 0 || pages.value[idx].kind !== "bonus") return;
    pages.value[idx].items = String(val || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
  },
});

const galleryText = computed({
  get() {
    return Array.isArray(activePage.value?.images)
      ? activePage.value.images.join("\n")
      : "";
  },
  set(val) {
    if (!activePage.value || activePage.value.kind !== "gallery") return;
    activePage.value.images = String(val || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
  },
});

const priceFeaturesText = computed({
  get() {
    return Array.isArray(activePage.value?.features)
      ? activePage.value.features.join("\n")
      : "";
  },
  set(val) {
    if (!activePage.value || activePage.value.kind !== "price") return;
    activePage.value.features = String(val || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
  },
});

function createDefaultBlock(type = "text") {
  const t = String(type || "text");
  if (t === "heading") {
    return {
      id: uid("block"),
      type: "heading",
      content: "Nadpis bloku",
      items: [],
    };
  }
  if (t === "quote") {
    return {
      id: uid("block"),
      type: "quote",
      content: "Sem napiš citaci nebo silnou myšlenku.",
      items: [],
    };
  }
  if (t === "callout") {
    return {
      id: uid("block"),
      type: "callout",
      content: "Sem napiš zvýrazněné sdělení.",
      items: [],
    };
  }
  if (t === "checklist") {
    return {
      id: uid("block"),
      type: "checklist",
      content: "Checklist",
      items: ["První bod", "Druhý bod"],
    };
  }
  return {
    id: uid("block"),
    type: "text",
    content: "Sem napiš obsah bloku.",
    items: [],
  };
}

function normalizeBlock(block) {
  const src = block && typeof block === "object" ? block : {};
  const type = String(src.type || "text");
  const content = String(src.content ?? src.text ?? src.title ?? "");
  const items = Array.isArray(src.items)
    ? src.items.map((x) => String(x || "").trim()).filter(Boolean)
    : [];
  return {
    id: src.id || uid("block"),
    type,
    content,
    items: type === "checklist" ? items : [],
  };
}

function addBlock(type = "text") {
  const idx = activePageIndex.value;
  if (idx < 0) return;
  const page = pages.value[idx];
  if (!page || page.kind !== "block-text") return;
  const arr = Array.isArray(page.blocks)
    ? normalizeBlockTextBlocks(page.blocks.slice())
    : [];
  arr.push(normalizeBlock(createDefaultBlock(type)));
  page.blocks = normalizeBlockTextBlocks(arr);
}

function blockItemsText(block) {
  return Array.isArray(block?.items) ? block.items.join("\n") : "";
}

function setBlockItemsText(block, val) {
  if (!block || String(block.type || "") !== "checklist") return;
  block.items = String(val || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
}

/* TM_EBOOK_BLOCKS_V4_FUNCS */
function moveBlock(blockIndex, dir) {
  const idx = activePageIndex.value;
  if (idx < 0) return;
  const page = pages.value[idx];
  if (!page || page.kind !== "block-text" || !Array.isArray(page.blocks))
    return;
  page.blocks = normalizeBlockTextBlocks(page.blocks); // TM_EBOOK_BLOCKTEXT_CARDS_CZ_V2

  const nextIndex = Number(blockIndex) + Number(dir || 0);
  if (nextIndex < 0 || nextIndex >= page.blocks.length) return;

  const arr = page.blocks.slice();
  const tmp = arr[blockIndex];
  arr[blockIndex] = arr[nextIndex];
  arr[nextIndex] = tmp;
  page.blocks = arr;
}

function duplicateBlock(blockIndex) {
  const idx = activePageIndex.value;
  if (idx < 0) return;
  const page = pages.value[idx];
  if (!page || page.kind !== "block-text" || !Array.isArray(page.blocks))
    return;
  page.blocks = normalizeBlockTextBlocks(page.blocks); // TM_EBOOK_BLOCKTEXT_CARDS_CZ_V2

  const src = page.blocks[blockIndex];
  if (!src) return;

  const copy = normalizeBlock(JSON.parse(JSON.stringify(src)));
  copy.id = uid("block");

  const arr = page.blocks.slice();
  arr.splice(Number(blockIndex) + 1, 0, copy);
  page.blocks = arr;
}

function removeBlock(blockIndex) {
  const idx = activePageIndex.value;
  if (idx < 0) return;
  const page = pages.value[idx];
  if (!page || page.kind !== "block-text" || !Array.isArray(page.blocks))
    return;
  page.blocks = normalizeBlockTextBlocks(page.blocks); // TM_EBOOK_BLOCKTEXT_CARDS_CZ_V2
  if (page.blocks.length <= 1) return;

  const arr = page.blocks.slice();
  arr.splice(Number(blockIndex), 1);
  page.blocks = arr;
}

function fallbackPageTitle(page, index) {
  if (page?.kind === "cover") return "Obálka";
  if (page?.kind === "chapter") return "Kapitola " + String(index + 1);
  if (page?.kind === "checklist") return "Checklist";
  if (page?.kind === "quote") return "Citace";
  if (page?.kind === "tip") return "Tip";
  if (page?.kind === "columns") return "2 sloupce";
  if (page?.kind === "toc") return "Obsah";
  if (page?.kind === "image") return "Obrázek";
  if (page?.kind === "gallery") return "Galerie";
  if (page?.kind === "callout") return "Zvýraznění";
  if (page?.kind === "price") return "Cenová karta";
  if (page?.kind === "block-text") return "Bloková strana";
  return "Textová strana";
}

function kindLabel(kind) {
  if (kind === "cover") return "Obálka";
  if (kind === "chapter") return "Kapitola";
  if (kind === "intro") return "Úvod";
  if (kind === "checklist") return "Checklist";
  if (kind === "quote") return "Citace";
  if (kind === "tip") return "Tip";
  if (kind === "columns") return "2 sloupce";
  if (kind === "toc") return "Obsah";
  if (kind === "image") return "Obrázek";
  if (kind === "gallery") return "Galerie";
  if (kind === "callout") return "Zvýraznění";
  if (kind === "price") return "Cenová karta";
  if (kind === "offer") return "Nabídka / konec";
  if (kind === "block-text") return "Bloková strana";
  return "Text";
}

function selectPage(pageId) {
  activePageId.value = String(pageId || "");
}

function onPageDragStart(pageId) {
  draggedPageId.value = String(pageId || "");
  dropPageId.value = String(pageId || "");
}

function onPageDragOver(pageId) {
  if (!draggedPageId.value) return;
  dropPageId.value = String(pageId || "");
}

function onPageDrop(targetPageId) {
  const draggedId = String(draggedPageId.value || "");
  const targetId = String(targetPageId || "");
  if (!draggedId || !targetId || draggedId === targetId) {
    onPageDragEnd();
    return;
  }

  const arr = Array.isArray(pages.value) ? pages.value.slice() : [];
  const fromIndex = arr.findIndex((p) => String(p?.id || "") === draggedId);
  const toIndex = arr.findIndex((p) => String(p?.id || "") === targetId);

  if (fromIndex < 0 || toIndex < 0) {
    onPageDragEnd();
    return;
  }

  const moved = arr.splice(fromIndex, 1)[0];
  const nextIndex = fromIndex < toIndex ? toIndex - 1 : toIndex;
  arr.splice(nextIndex, 0, moved);

  pages.value = normalizePagesList(arr);
  activePageId.value = String(moved?.id || activePageId.value || "");

  onPageDragEnd();
}

function onPageDragEnd() {
  draggedPageId.value = "";
  dropPageId.value = "";
}

function insertPage(page, index = activePageIndex.value + 1) {
  const nextPage = page && typeof page === "object" ? page : null;
  if (!nextPage) return null;

  const arr = Array.isArray(pages.value) ? pages.value.slice() : [];
  const safeIndex = Math.max(0, Math.min(Number(index) || 0, arr.length));

  arr.splice(safeIndex, 0, nextPage);
  pages.value = normalizePagesList(arr);
  activePageId.value = String(nextPage?.id || "");

  return nextPage;
}

function duplicatePage(pageId) {
  const id = String(pageId || activePageId.value || "");
  const index = pages.value.findIndex((p) => String(p?.id || "") === id);
  if (index < 0) return;
  const cloned = JSON.parse(JSON.stringify(pages.value[index]));
  cloned.id = uid("page");
  if (Array.isArray(cloned.blocks)) {
    cloned.blocks = cloned.blocks.map((block) => ({
      ...block,
      id: uid("block"),
    }));
  }
  pages.value.splice(index + 1, 0, cloned);
  activePageId.value = cloned.id;
}
// TM_EBOOK_PAGE_MGMT_V1

function removePage(pageId) {
  if (!Array.isArray(pages.value) || pages.value.length <= 1) return;
  const id = String(pageId || activePageId.value || "");
  const index = pages.value.findIndex((p) => String(p?.id || "") === id);
  if (index < 0) return;
  const nextActive =
    pages.value[index + 1]?.id ||
    pages.value[index - 1]?.id ||
    pages.value[0]?.id ||
    "";
  pages.value.splice(index, 1);
  activePageId.value = String(nextActive || "");
}

function insertPageAfterCurrent(kind = "text") {
  const page = createPage(kind);
  const currentId = String(activePageId.value || "");
  const index = pages.value.findIndex((p) => String(p?.id || "") === currentId);
  if (index < 0) {
    pages.value.push(page);
  } else {
    pages.value.splice(index + 1, 0, page);
  }
  activePageId.value = String(page?.id || "");
}
function addIntroPage() {
  insertPageAfterCurrent("intro");
}

const addPageCards = [
  { kind: "chapter", title: "Kapitola", desc: "Nová kapitola nebo sekce" },
  { kind: "intro", title: "Úvod", desc: "Začátek knihy nebo předmluva" },
  { kind: "text", title: "Text", desc: "Běžná textová stránka" },
  { kind: "checklist", title: "Checklist", desc: "Seznam bodů a úkolů" },
  { kind: "quote", title: "Citace", desc: "Silná myšlenka nebo výrok" },
  { kind: "tip", title: "Tip", desc: "Důležité doporučení" },
  { kind: "image", title: "Obrázek", desc: "Stránka s jedním obrázkem" },
  { kind: "gallery", title: "Galerie", desc: "Více obrázků na stránce" },
  { kind: "faq", title: "FAQ", desc: "Často kladené otázky" },
  { kind: "author", title: "Autor", desc: "Představení autora" },
  { kind: "cta", title: "CTA", desc: "Výzva k dalšímu kroku" },
  { kind: "bonus", title: "Bonus", desc: "Doplňkové materiály" },
  { kind: "block-text", title: "Bloková strana", desc: "Kombinace více bloků" },
];
// TM_EBOOK_ADDPAGE_PANEL_V1

function insertPresetPageAfterCurrent(kind = "text") {
  const k = String(kind || "text");
  if (k === "quote") return addQuotePage();
  if (k === "tip") return addTipPage();
  if (k === "image") return addImagePage();
  if (k === "gallery") return addGalleryPage();
  if (k === "faq") return addFaqPage();
  if (k === "author") return addAuthorPage();
  if (k === "cta") return addCtaPage();
  if (k === "bonus") return addBonusPage();
  if (k === "columns") return addColumnsPage();
  if (k === "toc") return addTocPage();
  if (k === "references") return addReferencesPage();
  insertPageAfterCurrent(k);
}

function addPageByKind(kind) {
  insertPageAfterCurrent(kind);
}
async function addCover() {
  addPageByKind("cover");
  await nextTick();
  openImagePicker("cover");
}
function addChapter() {
  addPageByKind("chapter");
}
function addTextPage() {
  addPageByKind("text");
}
function addChecklistPage() {
  addPageByKind("checklist");
}

/* TM_EBOOK_PAGE_TYPES_V3_FUNCS */
function addQuotePage() {
  const page = {
    id: uid("page"),
    kind: "quote",
    title: "Citace",
    quoteText:
      "Sem napiš silnou myšlenku, citaci nebo hlavní poselství kapitoly.",
    quoteAuthor: "Autor citace",
  };
  insertPage(page);
}

function addTipPage() {
  const page = {
    id: uid("page"),
    kind: "tip",
    title: "Důležitý tip",
    text: "Sem napiš krátké doporučení, upozornění nebo praktický tip pro čtenáře.",
  };
  insertPage(page);
}

function addColumnsPage() {
  const page = {
    id: uid("page"),
    kind: "columns",
    title: "Dva sloupce",
    leftTitle: "Levý sloupec",
    leftText: "Sem napiš obsah levého sloupce.",
    rightTitle: "Pravý sloupec",
    rightText: "Sem napiš obsah pravého sloupce.",
  };
  insertPage(page);
}

function addTocPage() {
  const page = createPage("toc");
  insertPage(page);
}

/* TM_EBOOK_MEDIA_CARDS_V2_FUNCS */
/* TM_EBOOK_BOOK_PAGES_V1_FUNCS */
function addFaqPage() {
  const page = {
    id: uid("page"),
    kind: "faq",
    title: "Často kladené otázky",
    items: [
      {
        q: "Pro koho je tato kniha?",
        a: "Pro každého, kdo chce jít krok za krokem.",
      },
      {
        q: "Jak s ní pracovat?",
        a: "Začni od začátku a vyplňuj si vlastní poznámky.",
      },
    ],
  };
  insertPage(page);
}

function addReferencesPage() {
  const page = {
    id: uid("page"),
    kind: "references",
    title: "Co říkají čtenáři",
    items: [
      { text: "Skvěle vysvětlené a praktické.", name: "Spokojený čtenář" },
      { text: "Přehledné, stručné a použitelné.", name: "Klient / zákazník" },
    ],
  };
  insertPage(page);
}

function addAuthorPage() {
  const page = {
    id: uid("page"),
    kind: "author",
    title: book.author || "Autor",
    role: "Autor / tvůrce",
    avatarUrl: "",
    bio: "Sem napiš krátké představení autora, zkušenosti a důvod, proč tuto knihu vytvořil.",
  };
  insertPage(page);
}

function addCtaPage() {
  const page = {
    id: uid("page"),
    kind: "cta",
    title: "Pokračuj dalším krokem",
    text: "Teď je čas převést informace z této knihy do praxe.",
    buttonLabel: "Chci pokračovat",
    note: "Můžeš přidat odkaz, bonus nebo další nabídku.",
  };
  insertPage(page);
}

function addBonusPage() {
  const page = {
    id: uid("page"),
    kind: "bonus",
    title: "Bonusy ke knize",
    text: "Tady najdeš doplňkové materiály, které ti pomohou jít ještě dál.",
    items: ["Checklist ke stažení", "Pracovní list", "Soukromý odkaz na bonus"],
  };
  insertPage(page);
}

function addOfferPage() {
  insertPageAfterCurrent("offer");
}
async function addImagePage() {
  insertPage({
    id: uid("page"),
    kind: "image",
    title: "Obrázková stránka",
    imageUrl: "",
    text: "Sem napiš popisek, vysvětlení nebo krátký odstavec k obrázku.",
  });
  await nextTick();
  openImagePicker("image");
}
async function addGalleryPage() {
  insertPage({
    id: uid("page"),
    kind: "gallery",
    title: "Galerie",
    images: [],
  });
  await nextTick();
  openImagePicker("gallery");
}

function addCalloutPage() {
  insertPage({
    id: uid("page"),
    kind: "callout",
    title: "Tohle si zapamatuj",
    text: "Sem napiš důležitou myšlenku, upozornění nebo klíčové doporučení pro čtenáře.",
  });
}

function addPriceCardPage() {
  insertPage({
    id: uid("page"),
    kind: "price",
    title: "Premium balíček",
    badge: "🔥 Nejprodávanější",
    price: "499 Kč",
    text: "Krátký popis nabídky, bonusů a hodnoty pro zákazníka.",
    features: [
      "PDF verze",
      "Praktické checklisty",
      "Bonusové šablony",
      "Okamžité stažení",
    ],
  });
}

function duplicateActivePage() {
  const idx = activePageIndex.value;
  if (idx < 0) return;
  const copy = JSON.parse(JSON.stringify(pages.value[idx]));
  copy.id = uid("page");
  copy.title = `${copy.title || fallbackPageTitle(copy, idx)} – kopie`;
  pages.value.splice(idx + 1, 0, copy);
  activePageId.value = copy.id;
}

function removeActivePage() {
  if (pages.value.length <= 1) return;
  const idx = activePageIndex.value;
  if (idx < 0) return;
  pages.value.splice(idx, 1);
  const next = pages.value[Math.max(0, idx - 1)] || pages.value[0] || null;
  activePageId.value = next ? String(next.id) : "";
}

function moveActivePage(dir) {
  const idx = activePageIndex.value;
  if (idx < 0) return;
  const nextIdx = idx + Number(dir || 0);
  if (nextIdx < 0 || nextIdx >= pages.value.length) return;
  const arr = pages.value.slice();
  const tmp = arr[idx];
  arr[idx] = arr[nextIdx];
  arr[nextIdx] = tmp;
  pages.value = normalizePagesList(arr);
  activePageId.value = String(arr[nextIdx]?.id || activePageId.value || "");
}
const imageUploadTarget = ref("");
const selectedGalleryImageIndex = ref(0);

function getSelectedGalleryImages() {
  return Array.isArray(activePage.value?.images)
    ? [...activePage.value.images]
    : [];
}

function selectGalleryImageIndex(idx = 0) {
  selectedGalleryImageIndex.value = clampGalleryIndex(activePage.value, idx);
}

function openImagePicker(target = "image", options = {}) {
  imageUploadTarget.value = String(target || "image");

  if (String(target || "") === "gallery") {
    selectedGalleryImageIndex.value = clampGalleryIndex(
      activePage.value,
      options?.galleryIndex ?? selectedGalleryImageIndex.value ?? 0,
    );
  }

  const el = document.getElementById("tm-ebook-image-upload-input");
  if (!el) return;

  try {
    el.value = "";
  } catch (_e) {}

  el.click();
}

// TM_EBOOK_MEDIA_PANEL_BRIDGE_V2
function __tm_handleMediaPanelPick(kind, payload) {
  const target = String(kind || payload?.kind || "image");
  const dataUrl = String(payload?.dataUrl || "");
  const galleryIndex = Number(
    payload?.galleryIndex ?? selectedGalleryImageIndex.value ?? 0,
  );

  if (!dataUrl) return false;

  if (target === "cover") {
    book.coverImage = dataUrl;
    return true;
  }

  const currentId = String(activePageId.value || "");
  const idx = Array.isArray(pages.value)
    ? pages.value.findIndex((p) => String(p?.id || "") === currentId)
    : -1;
  if (idx < 0) return false;

  const current =
    pages.value[idx] && typeof pages.value[idx] === "object"
      ? pages.value[idx]
      : {};
  const next = { ...current };

  if (target === "image") {
    if (String(next.kind || "") !== "image") return false;
    next.imageUrl = dataUrl;
    next.image = dataUrl;
  } else if (target === "author") {
    if (String(next.kind || "") !== "author") return false;
    next.avatarUrl = dataUrl;
  } else if (target === "gallery") {
    if (String(next.kind || "") !== "gallery") return false;
    const arr = Array.isArray(next.images) ? [...next.images] : [];
    const safeIdx = Math.max(
      0,
      Math.min(arr.length, Number.isFinite(galleryIndex) ? galleryIndex : 0),
    );
    arr[safeIdx] = dataUrl;
    next.images = arr;
  } else {
    return false;
  }

  const out = Array.isArray(pages.value) ? [...pages.value] : [];
  out[idx] = next;
  pages.value = out;

  if (target === "gallery") {
    selectedGalleryImageIndex.value = clampGalleryIndex(next, galleryIndex);
  }

  return true;
}

function removeCurrentImageTarget(target = "image") {
  try {
    const safeTarget = String(target || "image");

    if (safeTarget === "cover") {
      book.coverImage = "";
      return true;
    }

    const currentId = String(activePageId.value || "");
    const idx = Array.isArray(pages.value)
      ? pages.value.findIndex((p) => String(p?.id || "") === currentId)
      : -1;
    if (idx < 0) return false;

    const current =
      pages.value[idx] && typeof pages.value[idx] === "object"
        ? pages.value[idx]
        : {};
    const next = { ...current };

    if (safeTarget === "image") {
      if (String(next.kind || "") !== "image") return false;
      next.imageUrl = "";
      next.image = "";
    } else if (safeTarget === "author") {
      if (String(next.kind || "") !== "author") return false;
      next.avatarUrl = "";
    } else if (safeTarget === "gallery") {
      if (String(next.kind || "") !== "gallery") return false;
      const arr = Array.isArray(next.images) ? [...next.images] : [];
      if (!arr.length) return false;
      const safeIdx = Math.max(
        0,
        Math.min(arr.length - 1, Number(selectedGalleryImageIndex.value || 0)),
      );
      arr.splice(safeIdx, 1);
      next.images = arr;
    } else {
      return false;
    }

    const out = Array.isArray(pages.value) ? [...pages.value] : [];
    out[idx] = next;
    pages.value = out;

    if (safeTarget === "gallery") {
      selectedGalleryImageIndex.value = clampGalleryIndex(
        next,
        selectedGalleryImageIndex.value,
      );
    }

    return true;
  } catch (_e) {
    return false;
  }
}

/* TM_EBOOK_EPUB_IMPORT_STRUCTURED_V4 */
function openEbookFileImporter() {
  const el = document.getElementById("tm-ebook-file-import-input");
  if (!el) return;

  try {
    el.value = "";
  } catch (_e) {}

  el.click();
}

function decodeImportedEntities(raw = "") {
  return String(raw || "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2019;/g, "’")
    .replace(/&#x201c;/g, "“")
    .replace(/&#x201d;/g, "”")
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : " ";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, code) => {
      const n = parseInt(String(code || ""), 16);
      return Number.isFinite(n) ? String.fromCharCode(n) : " ";
    });
}

function stripImportedHtmlToText(raw = "") {
  const text = String(raw || "");
  if (!text) return "";

  return decodeImportedEntities(text)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<header[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<\/h[1-6]>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractImportedHtmlTitle(raw = "", fallback = "") {
  const html = String(raw || "");
  const hit =
    html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
    html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i) ||
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);

  const clean = hit
    ? stripImportedHtmlToText(String(hit[1] || ""))
    : String(fallback || "");

  return clean.replace(/\s+/g, " ").trim();
}

function splitImportedEbookText(raw = "", maxLen = 3200) {
  const clean = String(raw || "").replace(/\r\n/g, "\n").trim();
  if (!clean) return [];

  const chunks = [];
  const paragraphs = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  let bucket = "";

  for (const paragraph of paragraphs) {
    const next = bucket ? bucket + "\n\n" + paragraph : paragraph;
    if (next.length > maxLen && bucket) {
      chunks.push(bucket);
      bucket = paragraph;
    } else {
      bucket = next;
    }
  }

  if (bucket) chunks.push(bucket);
  return chunks.length ? chunks : [clean];
}

function cleanImportedFileTitle(fileName = "") {
  return (
    String(fileName || "Importovaný e-book")
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim() || "Importovaný e-book"
  );
}

function importStructuredEbookIntoEditor({ fileName = "", title = "", author = "", coverImage = "", sections = [] } = {}) {
  const sourceTitle = String(title || cleanImportedFileTitle(fileName)).trim() || "Importovaný e-book";
  const safeSections = Array.isArray(sections)
    ? sections
        .map((section, index) => ({
          title:
            String(section?.title || "").replace(/\s+/g, " ").trim() ||
            (index === 0 ? "Začátek knihy" : "Kapitola " + (index + 1)),
          text: String(section?.text || "").trim(),
        }))
        .filter((section) => section.text.length > 20)
    : [];

  if (!safeSections.length) {
    alert("Soubor neobsahuje čitelný text.");
    return;
  }

  book.title = sourceTitle;
  book.subtitle = "";
  book.author = String(author || "").trim();

  // TM_EBOOK_IMPORT_RESET_TEMPLATE_V5
  activeBookTemplateId.value = "";
  activeEbookDocTemplateId.value = "";
  book.coverThemeId = "imported-ebook";
  book.coverLayout = "classic";
  book.coverBadge = "E-book";
  // TM_EBOOK_EPUB_COVER_APPLY_V1
  book.coverImage = String(coverImage || "").trim();
  book.coverOverlay = 0.22;
  book.spineTitle = sourceTitle;
  book.pagePresetId = book.pagePresetId || "ebook";

  const importedPages = [
    {
      ...createPage("cover"),
      title: sourceTitle,
      text: "Text byl načten z e-booku ze zařízení.",
    },
  ];

  safeSections.forEach((section, sectionIndex) => {
    const chunks = splitImportedEbookText(section.text);
    chunks.forEach((chunk, chunkIndex) => {
      importedPages.push({
        ...createPage(chunkIndex === 0 ? "chapter" : "text"),
        title:
          chunkIndex === 0
            ? section.title
            : section.title + " – pokračování " + (chunkIndex + 1),
        text: chunk,
      });
    });
  });

  // TM_EBOOK_IMPORT_FORCE_PERSIST_V6
  hydrationState.applying = true;
  autosaveState.suspendOnce = true;

  // TM_EBOOK_IMPORT_SKIP_RESTORE_V7
  try {
    sessionStorage.setItem("trezzo.ebook.import.justApplied", String(Date.now()));
  } catch (_e) {}

  pages.value = normalizePagesList(importedPages);
  activePageId.value = String(pages.value?.[0]?.id || "");
  activeMobileEditorSection.value = "preview";

  try {
    saveDraft({ force: true });
    autosaveState.saved = true;
    autosaveState.saving = false;
    autosaveState.lastLocalSavedAt = Date.now();
    autosaveState.error = "";
  } catch (_e) {}

  setTimeout(() => {
    hydrationState.applying = false;
    try {
      syncProjectToServerSafely?.();
    } catch (_e) {}
  }, 0);
}

function getEpubDir(path = "") {
  const clean = String(path || "");
  const idx = clean.lastIndexOf("/");
  return idx >= 0 ? clean.slice(0, idx + 1) : "";
}

function joinEpubPath(base = "", relative = "") {
  const raw = String(relative || "").split("#")[0];
  if (!raw) return "";
  if (raw.startsWith("/")) return raw.slice(1);

  const stack = String(base || "").split("/").filter(Boolean);
  raw.split("/").forEach((part) => {
    if (!part || part === ".") return;
    if (part === "..") stack.pop();
    else stack.push(part);
  });

  return stack.join("/");
}

async function readZipText(zip, name = "") {
  const entry = zip.file(String(name || ""));
  return entry ? await entry.async("string") : "";
}


// TM_EBOOK_EPUB_COVER_IMPORT_V2
function getMimeFromEpubPath(path = "") {
  const lower = String(path || "").toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

async function readZipDataUrl(zip, path = "") {
  const cleanPath = String(path || "").replace(/^\//, "");
  if (!cleanPath) return "";
  const entry = zip.file(cleanPath);
  if (!entry) return "";
  const base64 = await entry.async("base64");
  if (!base64) return "";
  return "data:" + getMimeFromEpubPath(cleanPath) + ";base64," + base64;
}

function findEpubCoverItem(opf = "", opfDir = "") {
  const raw = String(opf || "");
  const manifest = {};
  const itemRe = /<item\b([^>]+)>/gi;
  let itemMatch;

  while ((itemMatch = itemRe.exec(raw))) {
    const attrs = String(itemMatch[1] || "");
    const id = (attrs.match(/\bid=["']([^"']+)["']/i) || [])[1] || "";
    const href = (attrs.match(/\bhref=["']([^"']+)["']/i) || [])[1] || "";
    const mediaType = String((attrs.match(/\bmedia-type=["']([^"']+)["']/i) || [])[1] || "").toLowerCase();
    const properties = String((attrs.match(/\bproperties=["']([^"']+)["']/i) || [])[1] || "").toLowerCase();

    if (id && href) {
      manifest[id] = { id, href: joinEpubPath(opfDir, href), mediaType, properties };
    }
  }

  const metaCoverId =
    (raw.match(/<meta\b[^>]*name=["']cover["'][^>]*content=["']([^"']+)["'][^>]*>/i) || [])[1] ||
    (raw.match(/<meta\b[^>]*content=["']([^"']+)["'][^>]*name=["']cover["'][^>]*>/i) || [])[1] ||
    "";

  if (metaCoverId && manifest[metaCoverId]) return manifest[metaCoverId];

  const imageItems = Object.values(manifest).filter((item) =>
    String(item.mediaType || "").startsWith("image/") ||
    /\.(jpe?g|png|webp|gif|svg)$/i.test(String(item.href || ""))
  );

  return (
    imageItems.find((item) => String(item.properties || "").includes("cover-image")) ||
    imageItems.find((item) => /cover|obal|front/i.test(String(item.id || "") + " " + String(item.href || ""))) ||
    imageItems[0] ||
    null
  );
}

async function getEpubOpfPath(zip) {
  const containerXml = await readZipText(zip, "META-INF/container.xml");
  const hit = containerXml.match(/full-path=["']([^"']+)["']/i);
  if (hit && hit[1]) return String(hit[1]);
  const fallback = Object.keys(zip.files || {}).find((name) =>
    String(name || "").toLowerCase().endsWith(".opf"),
  );
  return fallback || "";
}

function parseEpubMeta(opf = "") {
  const title =
    stripImportedHtmlToText((opf.match(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i) || [])[1] || "") ||
    "";
  const author =
    stripImportedHtmlToText((opf.match(/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i) || [])[1] || "") ||
    "";

  return { title, author };
}

function parseEpubManifestAndSpine(opf = "", opfDir = "") {
  const manifest = {};
  const itemRe = /<item\b([^>]+)>/gi;
  let itemMatch;

  while ((itemMatch = itemRe.exec(opf))) {
    const attrs = String(itemMatch[1] || "");
    const id = (attrs.match(/\bid=["']([^"']+)["']/i) || [])[1] || "";
    const href = (attrs.match(/\bhref=["']([^"']+)["']/i) || [])[1] || "";
    const mediaType = (attrs.match(/\bmedia-type=["']([^"']+)["']/i) || [])[1] || "";

    if (id && href) {
      manifest[id] = {
        href: joinEpubPath(opfDir, href),
        mediaType: String(mediaType || "").toLowerCase(),
      };
    }
  }

  const spineIds = [];
  const spineRe = /<itemref\b([^>]+)>/gi;
  let spineMatch;

  while ((spineMatch = spineRe.exec(opf))) {
    const attrs = String(spineMatch[1] || "");
    const idref = (attrs.match(/\bidref=["']([^"']+)["']/i) || [])[1] || "";
    if (idref) spineIds.push(idref);
  }

  return spineIds
    .map((id) => manifest[id])
    .filter((item) => {
      const href = String(item?.href || "").toLowerCase();
      return href.endsWith(".xhtml") || href.endsWith(".html") || href.endsWith(".htm");
    });
}

async function readEpubStructured(file) {
  const zip = await JSZip.loadAsync(file);
  const opfPath = await getEpubOpfPath(zip);
  const opf = opfPath ? await readZipText(zip, opfPath) : "";
  const opfDir = getEpubDir(opfPath);
  const meta = parseEpubMeta(opf);
  const coverItem = findEpubCoverItem(opf, opfDir);
  const coverImage = coverItem?.href ? await readZipDataUrl(zip, coverItem.href) : "";

  let orderedItems = parseEpubManifestAndSpine(opf, opfDir);

  if (!orderedItems.length) {
    orderedItems = Object.values(zip.files || {})
      .filter((entry) => {
        const name = String(entry?.name || "").toLowerCase();
        return (
          entry &&
          !entry.dir &&
          (name.endsWith(".xhtml") || name.endsWith(".html") || name.endsWith(".htm"))
        );
      })
      .map((entry) => ({ href: String(entry.name || "") }))
      .sort((a, b) => String(a.href || "").localeCompare(String(b.href || ""), "cs"));
  }

  const sections = [];

  for (const item of orderedItems) {
    const html = await readZipText(zip, item.href);
    if (!html) continue;

    const text = stripImportedHtmlToText(html);
    if (!text || text.length < 40) continue;

    const title =
      extractImportedHtmlTitle(html, "") ||
      "Kapitola " + (sections.length + 1);

    sections.push({ title, text });
  }

  return {
    title: meta.title || cleanImportedFileTitle(file?.name || ""),
    author: meta.author || "",
    coverImage,
    sections,
  };
}

function importTextIntoEbook(fileName = "", rawText = "") {
  const sourceTitle = cleanImportedFileTitle(fileName);
  const chunks = splitImportedEbookText(rawText);

  importStructuredEbookIntoEditor({
    fileName,
    title: sourceTitle,
    sections: chunks.map((chunk, index) => ({
      title: index === 0 ? sourceTitle : "Pokračování " + (index + 1),
      text: chunk,
    })),
  });
}

async function onEbookFilePicked(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const name = String(file.name || "");
  const lower = name.toLowerCase();

  try {
    if (lower.endsWith(".epub")) {
      const data = await readEpubStructured(file);
      importStructuredEbookIntoEditor({
        fileName: name,
        title: data.title,
        author: data.author,
        coverImage: data.coverImage,
        sections: data.sections,
      });
      return;
    }

    if (lower.endsWith(".pdf")) {
      alert("PDF import zatím není napojený. Použij EPUB, TXT, MD nebo HTML.");
      return;
    }

    const raw = await file.text();
    const text =
      lower.endsWith(".html") || lower.endsWith(".htm")
        ? stripImportedHtmlToText(raw)
        : raw;

    importTextIntoEbook(name, text);
  } catch (err) {
    console.error("E-book import failed:", err);
    alert("E-book se nepodařilo načíst. Zkus jiný EPUB/TXT/HTML soubor.");
  } finally {
    try {
      event.target.value = "";
    } catch (_e) {}
  }
}

function onEbookImagePicked(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const result = String(reader.result || "");
    const target = String(imageUploadTarget.value || "image");

    if (!result) {
      try {
        event.target.value = "";
      } catch (_e) {}
      return;
    }

    __tm_handleMediaPanelPick(target, {
      kind: target,
      file,
      dataUrl: result,
      galleryIndex: selectedGalleryImageIndex.value,
    });

    try {
      event.target.value = "";
    } catch (_e) {}
  };
  reader.readAsDataURL(file);
}
// TM_EBOOK_IMAGE_UPLOAD_V2

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      data?.error?.message ||
        data?.error?.detail ||
        data?.message ||
        `HTTP ${res.status}`,
    );
  }

  return data;
}

function buildServerPayload() {
  return {
    title: String(book.title || "").trim() || "Můj e-book",
    kind: "ebook",
    doc: {
      book: JSON.parse(JSON.stringify(book)),
      pages: JSON.parse(JSON.stringify(pages.value || [])),
      activePageId: String(activePageId.value || ""),
    },
    meta: {
      editor: "ebook",
      pagePresetId: String(book.pagePresetId || ""),
      pageCount: Array.isArray(pages.value) ? pages.value.length : 0,
      updatedAt: new Date().toISOString(),
    },
  };
}

async function loadProjectFromServer() {
  if (!projectId.value) return false;

  serverState.loading = true;
  serverState.error = "";

  try {
    const data = await apiJson(
      `/api/v1/canvas/projects/${projectId.value}?raw=1`,
    );

    const rawDoc =
      data?.data?.current?.doc ||
      data?.current?.doc ||
      data?.data?.project?.doc ||
      null;

    if (!rawDoc) return false;

    await runWithoutAutosave(async () => {
      Object.assign(book, rawDoc.book || {});

      if (Array.isArray(rawDoc.pages) && rawDoc.pages.length) {
        pages.value = normalizePagesList(
          rawDoc.pages.map((p) =>
            p?.kind === "block-text" ? normalizeBlockTextPage(p) : p,
          ),
        );
      }

      activePageId.value =
        String(rawDoc.activePageId || "") || String(pages.value?.[0]?.id || "");
    });

    return true;
  } catch (e) {
    serverState.error = String(e?.message || e || "LOAD_FAILED");
    return false;
  } finally {
    serverState.loading = false;
  }
}

async function saveProjectToServer() {
  const draftPayload = buildEbookDraftPayload();
  if (!shouldPersistDraftPayload(draftPayload)) {
    return null;
  }

  try {
    serverState.saving = true;

    if (!projectId.value) {
      const created = await apiJson("/api/v1/canvas/projects", {
        method: "POST",
        body: JSON.stringify(buildServerPayload()),
      });

      projectId.value =
        created?.data?.projectId ||
        created?.projectId ||
        created?.data?.project?._id ||
        "";

      if (projectId.value) {
        const url = new URL(window.location.href);
        url.searchParams.set("projectId", projectId.value);
        window.history.replaceState({}, "", url.toString());
      }
    } else {
      await apiJson(`/api/v1/canvas/projects/${projectId.value}`, {
        method: "PATCH",
        body: JSON.stringify(buildServerPayload()),
      });
    }

    serverState.lastSavedAt = Date.now();
    serverState.error = "";
    return true;
  } catch (e) {
    serverState.error = String(e?.message || e);
    return false;
  } finally {
    serverState.saving = false;
  }
}

// TM_EBOOK_DRAFT_KEYS_REMOVED_V3

function normalizeDraftTextValue(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function isMeaningfulDraftPageForSave(page = {}) {
  const kind = String(page?.kind || "")
    .trim()
    .toLowerCase();
  const title = normalizeDraftTextValue(page?.title || "");
  const text = normalizeDraftTextValue(page?.text || "");
  const lead = normalizeDraftTextValue(page?.lead || "");
  const badge = normalizeDraftTextValue(page?.badge || "");
  const price = normalizeDraftTextValue(page?.price || "");
  const oldPrice = normalizeDraftTextValue(page?.oldPrice || "");
  const ctaText = normalizeDraftTextValue(page?.ctaText || "");
  const ctaSubtext = normalizeDraftTextValue(page?.ctaSubtext || "");
  const role = normalizeDraftTextValue(page?.role || "");
  const note = normalizeDraftTextValue(page?.note || "");
  const leftTitle = normalizeDraftTextValue(page?.leftTitle || "");
  const rightTitle = normalizeDraftTextValue(page?.rightTitle || "");
  const eyebrow = normalizeDraftTextValue(page?.eyebrow || "");
  const image = normalizeDraftTextValue(page?.image || page?.imageUrl || "");

  if (kind === "chapter") {
    if (title && title !== "nová kapitola") return true;
    if (
      text &&
      text !== "sem napiš úvod kapitoly, hlavní myšlenku a shrnutí."
    ) {
      return true;
    }
    return false;
  }

  if (kind === "text") {
    if (title && title !== "textová strana") return true;
    if (
      text &&
      text !==
        "sem napiš obsah stránky. může to být delší odstavec, poznámka nebo konkrétní postup."
    ) {
      return true;
    }
    return false;
  }

  if (kind === "cover") {
    if (title && title !== "obálka") return true;
    return !!image;
  }

  if (kind === "checklist") {
    const items = Array.isArray(page?.items)
      ? page.items.map((x) => normalizeDraftTextValue(x)).filter(Boolean)
      : [];
    if (title && title !== "checklist") return true;
    return (
      items.length > 0 && items.join("|") !== "první bod|druhý bod|třetí bod"
    );
  }

  return !!(
    title ||
    text ||
    lead ||
    badge ||
    price ||
    oldPrice ||
    ctaText ||
    ctaSubtext ||
    role ||
    note ||
    leftTitle ||
    rightTitle ||
    eyebrow ||
    image
  );
}

function shouldPersistDraftPayload(payload = {}) {
  const safeProjectId = String(payload?.projectId || "").trim();
  if (safeProjectId) return true;

  const title = normalizeDraftTextValue(payload?.title || "");
  const subtitle = normalizeDraftTextValue(payload?.subtitle || "");
  const author = normalizeDraftTextValue(payload?.author || "");

  if (title && title !== "bez názvu") return true;
  if (subtitle) return true;
  if (author && author !== "tvoje jméno" && author !== "trezzo creator") {
    return true;
  }

  const pagesList = Array.isArray(payload?.pages) ? payload.pages : [];
  if (pagesList.some((page) => isMeaningfulDraftPageForSave(page))) {
    return true;
  }

  return false;
}

function buildEbookDraftPayload() {
  const safeTitle = String(book.title || "").trim();
  const safeProjectId = String(projectId.value || "").trim();

  return {
    draftId:
      safeProjectId ||
      (safeTitle
        ? safeTitle
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
        : "") ||
      "ebook-draft-" + String(Date.now()),
    projectId: safeProjectId,
    book: JSON.parse(JSON.stringify(book)),
    pages: JSON.parse(JSON.stringify(pages.value || [])),
    activePageId: String(activePageId.value || ""),
    title: safeTitle || "Bez názvu",
    subtitle: String(book.subtitle || "").trim(),
    author: String(book.author || "").trim(),
    coverImage: String(book.coverImage || ""),
    coverBadge: String(book.coverBadge || "E-book"),
    coverLayout: String(book.coverLayout || "classic"),
    source: "ebook-editor",
    savedAt: new Date().toISOString(),
  };
}

function isValidDraftPayload(data) {
  if (!data || typeof data !== "object") return false;
  if (!data.book || typeof data.book !== "object") return false;
  if (!Array.isArray(data.pages) || !data.pages.length) return false;
  return true;
}
// TM_EBOOK_DRAFT_HARDEN_V1

function saveDraft(options = {}) {
  if (!Array.isArray(pages.value) || !pages.value.length) return false;

  try {
    const force = options === true || options?.force === true;
    const payload = buildEbookDraftPayload();

    if (!force && !shouldPersistDraftPayload(payload)) return null;

    const saved = saveEbookDraftRecord(payload);
    activeDraftId.value = String(saved?.draftId || payload?.draftId || "");

    if (force) {
      autosaveState.saved = true;
      autosaveState.saving = false;
      autosaveState.lastLocalSavedAt = Date.now();
      autosaveState.error = "";
    }

    return true;
  } catch (_e) {
    return false;
  }
}


// TM_EBOOK_RESET_BOOK_V2
function resetEbookEditor() {
  try {
    const ok = window.confirm("Opravdu resetovat rozepsanou knihu? Aktuální lokální draft se smaže.");
    if (!ok) return false;

    const targetDraftId =
      String(activeDraftId.value || "") ||
      String(getLatestEbookDraftRecord(projectId.value)?.draftId || "");

    if (targetDraftId) {
      removeEbookDraftRecord(targetDraftId);
    }

    book.title = "";
    book.subtitle = "";
    book.author = "";
    book.coverImage = "";
    book.coverThemeId = "";
    book.coverLayout = "classic";
    book.coverBadge = "E-book";
    book.coverOverlay = 0.22;
    book.spineTitle = "";
    book.backCoverText = "";

    pages.value = normalizePagesList([
      createPage("cover"),
      createPage("chapter"),
      createPage("text"),
    ]);
    activePageId.value = String(pages.value?.[0]?.id || "");
    activeDraftId.value = "";

    autosaveState.saved = false;
    autosaveState.saving = false;
    autosaveState.syncing = false;
    autosaveState.lastLocalSavedAt = null;
    autosaveState.lastServerSavedAt = null;
    autosaveState.error = "";

    recoveryState.restored = false;
    setRecoveryMessage("");

    return true;
  } catch (_e) {
    autosaveState.error = "Reset knihy selhal";
    return false;
  }
}

function saveDraftManually() {
  try {
    const ok = saveDraft({ force: true });

    if (ok) {
      autosaveState.saved = true;
      autosaveState.saving = false;
      autosaveState.lastLocalSavedAt = Date.now();
      autosaveState.error = "";
      return true;
    }

    autosaveState.saved = false;
    autosaveState.saving = false;
    autosaveState.error = "Ruční uložení draftu selhalo";
    return false;
  } catch (_e) {
    autosaveState.saved = false;
    autosaveState.saving = false;
    autosaveState.error = "Ruční uložení draftu selhalo";
    return false;
  }
}

function loadDraft(draftId = "") {
  const applyData = (data) => {
    if (!isValidDraftPayload(data)) return false;

    hydrationState.applying = true;
    autosaveState.suspendOnce = true;

    try {
      Object.assign(book, data.book);

      const nextPages = Array.isArray(data.pages) ? data.pages : [];
      if (!nextPages.length) return false;

      pages.value = normalizePagesList(
        nextPages.map((page) =>
          page?.kind === "block-text" ? normalizeBlockTextPage(page) : page,
        ),
      );

      activePageId.value =
        String(data.activePageId || "") || String(pages.value?.[0]?.id || "");

      activeDraftId.value = String(data.draftId || draftId || "");

      return true;
    } finally {
      setTimeout(() => {
        hydrationState.applying = false;
      }, 0);
    }
  };

  try {
    const data = draftId
      ? loadEbookDraftRecord(draftId)
      : getLatestEbookDraftRecord(projectId.value);

    return applyData(data);
  } catch (_e) {
    return false;
  }
}

function flushDraftNow() {
  try {
    const ok = saveDraft();

    if (ok === null) {
      autosaveState.saved = false;
      autosaveState.saving = false;
      autosaveState.lastLocalSavedAt = null;
      autosaveState.error = "";
      return false;
    }

    if (ok) {
      autosaveState.saved = true;
      autosaveState.saving = false;
      autosaveState.lastLocalSavedAt = Date.now();
      if (!autosaveState.error) autosaveState.error = "";
    }

    return !!ok;
  } catch (_e) {
    return false;
  }
}

function clearDraft() {
  try {
    const ok = window.confirm("Opravdu smazat uložený draft?");
    if (!ok) return false;

    const targetDraftId =
      String(activeDraftId.value || "") ||
      String(getLatestEbookDraftRecord(projectId.value)?.draftId || "");

    if (targetDraftId) {
      removeEbookDraftRecord(targetDraftId);
    }

    if (String(activeDraftId.value || "") === String(targetDraftId || "")) {
      activeDraftId.value = "";
    }

    autosaveState.saved = false;
    autosaveState.saving = false;
    autosaveState.lastLocalSavedAt = null;
    recoveryState.restored = false;
    setRecoveryMessage("");
    return true;
  } catch (_e) {
    return false;
  }
}

const activeDraftId = ref("");

const ebookDraftListItems = computed(() => {
  try {
    return buildEbookDraftListItems(projectId.value);
  } catch (_e) {
    return [];
  }
});

function formatDraftDate(value) {
  try {
    if (!value) return "neznámý čas";
    return new Date(value).toLocaleString("cs-CZ");
  } catch (_e) {
    return "neznámý čas";
  }
}

function loadDraftById(draftId) {
  const ok = loadDraft(draftId);
  if (ok) {
    activeDraftId.value = String(draftId || "");
    recoveryState.restored = false;
    setRecoveryMessage("");
  }
  return ok;
}

function removeDraftById(draftId) {
  try {
    const ok = window.confirm("Opravdu smazat tuto rozepsanou knihu?");
    if (!ok) return false;

    const removed = removeEbookDraftRecord(draftId);
    if (!removed) return false;

    if (String(activeDraftId.value || "") === String(draftId || "")) {
      activeDraftId.value = "";
    }

    autosaveState.saved = false;
    autosaveState.lastLocalSavedAt = null;
    recoveryState.restored = false;
    setRecoveryMessage("");
    return true;
  } catch (_e) {
    return false;
  }
}

const autosaveState = reactive({
  saving: false,
  syncing: false,
  saved: false,
  timer: null,
  suspendOnce: false,
  pendingServerSync: false,
  error: "",
  lastLocalSavedAt: null,
  lastServerSavedAt: null,
});

async function syncProjectToServerSafely() {
  if (autosaveState.syncing || serverState.saving) {
    autosaveState.pendingServerSync = true;
    return false;
  }

  autosaveState.syncing = true;
  autosaveState.pendingServerSync = false;

  try {
    do {
      autosaveState.pendingServerSync = false;
      const serverOk = await saveProjectToServer();

      if (serverOk === null) {
        autosaveState.error = "";
        return null;
      }

      if (!serverOk) {
        autosaveState.error = "Draft uložen lokálně, server sync selhal";
        return false;
      }

      autosaveState.lastServerSavedAt = Date.now();
      autosaveState.error = "";
    } while (autosaveState.pendingServerSync);

    return true;
  } catch (_e) {
    autosaveState.error = "Draft uložen lokálně, server sync selhal";
    return false;
  } finally {
    autosaveState.syncing = false;
  }
}

function scheduleAutosave() {
  if (autosaveState.suspendOnce) {
    autosaveState.suspendOnce = false;
    return;
  }

  if (!Array.isArray(pages.value) || !pages.value.length) return;

  if (autosaveState.timer) clearTimeout(autosaveState.timer);

  autosaveState.saving = true;
  autosaveState.saved = false;
  autosaveState.error = "";

  autosaveState.timer = setTimeout(async () => {
    try {
      const ok = saveDraft();

      autosaveState.saving = false;

      if (ok === null) {
        autosaveState.saved = false;
        autosaveState.lastLocalSavedAt = null;
        autosaveState.error = "";
        return;
      }

      autosaveState.saved = !!ok;

      if (!ok) {
        autosaveState.error = "Nepodařilo se uložit lokální draft";
        return;
      }

      autosaveState.lastLocalSavedAt = Date.now();
      await syncProjectToServerSafely();
    } catch (_e) {
      autosaveState.saving = false;
      autosaveState.syncing = false;
      autosaveState.saved = false;
      autosaveState.error = "Autosave selhal";
    }
  }, 900);
}

function restoreBackupDraft() {
  try {
    const ok = loadDraft();
    if (ok) {
      setRecoveryMessage(
        "Projekt byl obnoven z nejnovějšího lokálního draftu.",
      );
    }
    return ok;
  } catch (_e) {
    return false;
  }
}

// TM_EBOOK_RECOVERY_V1
// TM_EBOOK_AUTOSAVE_V1
// TM_EBOOK_SAVELOAD_V1

function autoGrowTextarea(selector) {
  try {
    if (typeof document === "undefined") return;
    const nodes = document.querySelectorAll(selector);
    nodes.forEach((el) => {
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    });
  } catch (_e) {}
}

function refreshEditorAutoHeights() {
  try {
    autoGrowTextarea(".tm-ebCoverTitleInput");
    autoGrowTextarea(".tm-ebCoverSubtitleInput");
    autoGrowTextarea(".tm-ebChapterTitleInput");
    autoGrowTextarea(".tm-ebChapterBodyInput");
    autoGrowTextarea(".tm-ebIntroTitleInput");
    autoGrowTextarea(".tm-ebIntroBodyInput");
    autoGrowTextarea(".tm-ebIntroEyebrowInput");
    autoGrowTextarea(".tm-ebIntroLeadInput");
    nextTick(() => {
      measureActivePageOverflow();
      /* TM_EBOOK_PHASE3_TEXTSPLIT_FIX_REFRESH_V1 */
      rebalanceActiveTextOverflow();
    });
  } catch (_e) {}
}

onMounted(() => {
  try {
    updateViewportWidth();
    window.addEventListener("resize", updateViewportWidth);
    window.addEventListener("resize", refreshEditorAutoHeights);
    window.addEventListener("pagehide", flushDraftNow);
    window.addEventListener("beforeunload", flushDraftNow);
  } catch (_e) {}

  Promise.resolve()
    .then(async () => {
      let loaded = false;

      try {
        if (projectId.value) {
          loaded = await loadProjectFromServer();
        }
      } catch (_e) {}

      if (!loaded) {
        try {
          // TM_EBOOK_IMPORT_SKIP_RESTORE_V7
          const importedAt = Number(sessionStorage.getItem("trezzo.ebook.import.justApplied") || 0);
          const skipRestoreAfterImport =
            importedAt && Date.now() - importedAt < 15000;

          if (!skipRestoreAfterImport) {
            const ok = loadDraft();
            if (!ok) activeDraftId.value = "";
          } else {
            activeDraftId.value = "";
          }
        } catch (_e) {
          activeDraftId.value = "";
        }
      }
    })
    .finally(() => {
      nextTick(() => {
        refreshEditorAutoHeights();
      });
    });
});

onBeforeUnmount(() => {
  try {
    flushDraftNow();
    window.removeEventListener("resize", updateViewportWidth);
    window.removeEventListener("resize", refreshEditorAutoHeights);
    window.removeEventListener("pagehide", flushDraftNow);
    window.removeEventListener("beforeunload", flushDraftNow);
  } catch (_e) {}
});

// TM_EBOOK_AUTOSAVE_WATCH_FIX_V2
function buildAutosaveFingerprint() {
  try {
    const safePages = (Array.isArray(pages.value) ? pages.value : []).map(
      (page) => ({
        id: String(page?.id || ""),
        kind: String(page?.kind || ""),
        title: String(page?.title || ""),
        text: String(page?.text || ""),
        lead: String(page?.lead || ""),
        badge: String(page?.badge || ""),
        price: String(page?.price || ""),
        oldPrice: String(page?.oldPrice || ""),
        ctaText: String(page?.ctaText || ""),
        ctaSubtext: String(page?.ctaSubtext || ""),
        role: String(page?.role || ""),
        note: String(page?.note || ""),
        leftTitle: String(page?.leftTitle || ""),
        rightTitle: String(page?.rightTitle || ""),
        eyebrow: String(page?.eyebrow || ""),
        image: String(page?.image || ""),
        imageUrl: String(page?.imageUrl || ""),
        items: Array.isArray(page?.items)
          ? page.items.map((x) => String(x || ""))
          : [],
      }),
    );

    return JSON.stringify({
      title: String(book.title || ""),
      subtitle: String(book.subtitle || ""),
      author: String(book.author || ""),
      coverImage: String(book.coverImage || ""),
      coverBadge: String(book.coverBadge || ""),
      coverLayout: String(book.coverLayout || ""),
      activePageId: String(activePageId.value || ""),
      pages: safePages,
    });
  } catch (_e) {
    return "";
  }
}

watch(
  () => buildAutosaveFingerprint(),
  () => {
    if (!hydrationState.applying) {
      try {
        scheduleAutosave();
      } catch (_e) {}
    }

    nextTick(() => {
      refreshEditorAutoHeights();
    });
  },
);

function exportPdf() {
  try {
    const prevTitle = document.title;
    document.title = String(book.title || "ebook");
    window.print();
    setTimeout(() => {
      try {
        document.title = prevTitle;
      } catch (_e) {}
    }, 50);
  } catch (_e) {}
}

// TM_EBOOK_PDF_EXPORT_V3
</script>

<style scoped>
.tm-eb {
  min-height: 100%;
  color: #eef2ff;
  background:
    radial-gradient(
      circle at top left,
      rgba(109, 93, 252, 0.18),
      transparent 30%
    ),
    radial-gradient(
      circle at top right,
      rgba(37, 99, 235, 0.12),
      transparent 26%
    ),
    #0b1020;
}
.tm-ebTop {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.tm-ebTop__left,
.tm-ebTop__right {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}
.tm-ebHead {
  display: grid;
  gap: 8px;
}
.tm-ebBadge {
  display: inline-flex;
  width: fit-content;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
}
.tm-ebTitle {
  min-width: 320px;
  max-width: 560px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.06);
  color: inherit;
  border-radius: 14px;
  padding: 12px 14px;
  font-size: 22px;
  font-weight: 900;
}
.tm-ebMeta,
.tm-pageActions,
.tm-inlineActions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* TM_EBOOK_STUDIO_PUBLIC_DOMAIN_V1_CSS */
.tm-ebStudioIntro {
  margin: 16px 24px 0;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background:
    radial-gradient(circle at 8% 0%, rgba(109, 93, 252, 0.2), transparent 32%),
    radial-gradient(circle at 92% 12%, rgba(14, 165, 233, 0.16), transparent 32%),
    rgba(255, 255, 255, 0.055);
  border-radius: 24px;
  padding: 18px;
  display: grid;
  grid-template-columns: minmax(260px, 0.8fr) minmax(0, 1.2fr);
  gap: 16px;
  align-items: stretch;
}

.tm-ebStudioIntro__copy {
  display: grid;
  align-content: center;
  gap: 8px;
}

.tm-ebStudioIntro__badge {
  width: fit-content;
  border-radius: 999px;
  padding: 7px 11px;
  background: rgba(255, 255, 255, 0.1);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.tm-ebStudioIntro h2 {
  margin: 0;
  font-size: clamp(24px, 3vw, 36px);
  line-height: 1.02;
  letter-spacing: -0.04em;
}

.tm-ebStudioIntro p {
  margin: 0;
  max-width: 640px;
  color: rgba(226, 232, 240, 0.82);
  line-height: 1.65;
}

.tm-ebStudioIntro__templates {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.tm-ebStudioTpl {
  text-align: left;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(2, 6, 23, 0.3);
  color: inherit;
  border-radius: 18px;
  padding: 14px;
  cursor: pointer;
  display: grid;
  gap: 8px;
  min-height: 150px;
}

.tm-ebStudioTpl:hover,
.tm-ebStudioTpl.is-active {
  border-color: rgba(109, 93, 252, 0.5);
  background: rgba(109, 93, 252, 0.14);
  transform: translateY(-1px);
}

.tm-ebStudioTpl__license {
  width: fit-content;
  border-radius: 999px;
  padding: 5px 8px;
  background: rgba(34, 197, 94, 0.12);
  color: #bbf7d0;
  font-size: 11px;
  font-weight: 900;
}

.tm-ebStudioTpl strong {
  font-size: 16px;
  line-height: 1.2;
}

.tm-ebStudioTpl small {
  color: rgba(226, 232, 240, 0.72);
  line-height: 1.45;
}

@media (max-width: 1100px) {
  .tm-ebStudioIntro {
    grid-template-columns: 1fr;
  }

  .tm-ebStudioIntro__templates {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .tm-ebStudioIntro {
    margin: 10px 10px 0;
    padding: 14px;
  }

  .tm-ebStudioIntro__templates {
    grid-template-columns: 1fr;
  }
}

.tm-ebShell {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr) 320px;
  gap: 16px;
  padding: 16px 24px 24px;
}
.tm-ebSide,
.tm-ebRight {
  display: grid;
  gap: 14px;
  align-content: start;
}
.tm-ebStage {
  min-width: 0;
  display: grid;
  gap: 14px;
}
.tm-ebStage__toolbar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.tm-card {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.05);
  border-radius: 18px;
  padding: 14px;
}
.tm-card__title {
  font-weight: 900;
  margin-bottom: 12px;
}
.tm-field {
  display: grid;
  gap: 6px;
  margin-bottom: 10px;
}
.tm-field span {
  font-size: 13px;
  opacity: 0.86;
  font-weight: 700;
}
.tm-field input,
.tm-field textarea,
.tm-field select {
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(0, 0, 0, 0.18);
  color: inherit;
  border-radius: 12px;
  padding: 10px 12px;
  resize: vertical;
  line-height: 1.65;
  font-kerning: normal;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.tm-field textarea::placeholder,
.tm-field input::placeholder,
.tm-ebWriterSurface::placeholder,
.tm-ebIntroLeadInput::placeholder,
.tm-ebIntroBodyInput::placeholder,
.tm-ebOffer__textarea::placeholder,
.tm-ebPriceCard__titleInput::placeholder,
.tm-ebPriceCard__textInput::placeholder {
  opacity: 0.68;
}

.tm-field textarea:focus,
.tm-field input:focus,
.tm-ebWriterSurface:focus,
.tm-ebIntroLeadInput:focus,
.tm-ebIntroBodyInput:focus,
.tm-ebOffer__textarea:focus,
.tm-ebPriceCard__titleInput:focus,
.tm-ebPriceCard__textInput:focus {
  border-color: rgba(255, 255, 255, 0.22);
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.06);
  outline: none;
}
.tm-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.1);
  color: inherit;
  border-radius: 14px;
  padding: 10px 14px;
  font-weight: 800;
  cursor: pointer;
}
.tm-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}
.tm-btn--ghost {
  background: transparent;
}
.tm-btn--primary {
  background: rgba(109, 93, 252, 0.22);
  border-color: rgba(109, 93, 252, 0.34);
}
.tm-btn--danger {
  background: rgba(220, 38, 38, 0.18);
  border-color: rgba(220, 38, 38, 0.28);
}
.tm-btn--sm {
  padding: 8px 10px;
  border-radius: 12px;
  font-size: 13px;
}
.tm-sep {
  width: 1px;
  height: 28px;
  background: rgba(255, 255, 255, 0.12);
  margin: 0 2px;
}
.tm-pill {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.22);
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 12px;
}
.tm-ebMiniPages {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 14px;
  align-items: start;
}

.tm-sideCard,
.tm-pageItem {
  width: 100%;
  text-align: left;
  display: block;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.05);
  color: inherit;
  border-radius: 16px;
  padding: 12px;
  cursor: pointer;
}

.tm-miniPage {
  width: 100%;
  text-align: left;
  display: block;
  border: none;
  background: transparent;
  color: inherit;
  padding: 0;
  cursor: pointer;
  transition:
    transform 0.18s ease,
    opacity 0.18s ease;
}

.tm-miniPage:hover {
  transform: translateY(-2px);
}

.tm-miniPage.is-dragging {
  opacity: 0.55;
}

.tm-miniPage.is-drop-target .tm-miniSheet {
  outline: 2px solid rgba(109, 93, 252, 0.75);
  outline-offset: 2px;
}

.tm-miniPage.is-active .tm-miniSheet {
  box-shadow:
    0 16px 34px rgba(3, 8, 28, 0.28),
    0 0 0 2px rgba(109, 93, 252, 0.38);
}

.tm-miniSheet {
  position: relative;
  width: 100%;
  aspect-ratio: 1600 / 2560;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow:
    0 10px 24px rgba(3, 8, 28, 0.22),
    0 0 0 1px rgba(255, 255, 255, 0.06) inset;
}

.tm-miniSheet__inner {
  padding: 16px 14px 26px;
  height: 100%;
  overflow: hidden;
}

.tm-miniSheet__num {
  position: absolute;
  right: 10px;
  bottom: 8px;
  font-size: 10px;
  color: rgba(15, 23, 42, 0.58);
}

.tm-btn--success {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  border: none;
  color: white;
  font-weight: 600;
}

.tm-btn--success:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
}

.tm-miniCover__badge,
.tm-miniIntro__eyebrow,
.tm-miniChapter__over,
.tm-miniGeneric__kind {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--tm-eb-accent);
  margin-bottom: 8px;
}

.tm-miniCover__title,
.tm-miniIntro__title,
.tm-miniChapter__title,
.tm-miniGeneric__title {
  font-weight: 900;
  font-size: 22px;
  line-height: 1.08;
  color: var(--tm-eb-text);
  margin-bottom: 10px;
  overflow: hidden;
  max-height: 72px;
}

.tm-miniCover__subtitle,
.tm-miniIntro__text,
.tm-miniChapter__text,
.tm-miniGeneric__text {
  font-size: 12px;
  line-height: 1.45;
  color: var(--tm-eb-text);
  opacity: 0.82;
  overflow: hidden;
  max-height: 104px;
}

.tm-miniGeneric__text {
  max-height: 86px;
}

@media (max-width: 900px) {
  .tm-ebMiniPages {
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  }

  .tm-miniSheet__inner {
    padding: 12px 10px 22px;
  }

  .tm-miniCover__title,
  .tm-miniIntro__title,
  .tm-miniChapter__title,
  .tm-miniGeneric__title {
    font-size: 18px;
  }

  .tm-miniCover__subtitle,
  .tm-miniIntro__text,
  .tm-miniChapter__text,
  .tm-miniGeneric__text {
    font-size: 11px;
  }
}

.tm-sideCard__title,
.tm-pageItem__title {
  font-weight: 900;
  font-size: 18px;
  line-height: 1.2;
  color: #f8fafc;
}

.tm-sideCard__desc {
  font-size: 13px;
  opacity: 0.9;
  line-height: 1.45;
  margin-top: 8px;
  color: rgba(226, 232, 240, 0.92);
}
.tm-pageItem__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}
.tm-pageItem__num,
.tm-pageItem__kind,
.tm-miniPage__label,
.tm-outline__kind {
  font-size: 12px;
  opacity: 0.76;
}
.tm-ebPreviewWrap {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 22px;
  padding: 20px;
}
.tm-ebPage {
  width: min(100%, 820px);
  margin: 0 auto;
  border-radius: 20px;
  background: #ffffff;
  color: var(--tm-eb-text);
  padding: 48px 44px 56px;
  position: relative;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.28);
  font-family: var(--tm-eb-body-font), Inter, system-ui, sans-serif;
  font-size: var(--tm-eb-body-size);
}
.tm-ebPage {
  overflow: hidden;
}
.tm-ebCover,
.tm-ebChapter,
.tm-ebBlock {
  height: 100%;
}
.tm-ebCover {
  display: grid;
  align-content: center;
  gap: 18px;
  min-height: 100%;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--tm-eb-accent) 90%, white 10%),
    #ffffff 160%
  );
  border-radius: 16px;
  padding: 42px;
}

/* TM_EBOOK_COVER_CSS_REALBOOK_V1 */
.tm-ebCover {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    inset 0 0 0 1px rgba(255, 255, 255, 0.04),
    0 24px 70px rgba(0, 0, 0, 0.3);
}

.tm-ebCover::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.18),
      transparent 18%,
      transparent 82%,
      rgba(0, 0, 0, 0.1)
    ),
    radial-gradient(
      circle at top right,
      rgba(255, 255, 255, 0.22),
      transparent 28%
    ),
    radial-gradient(circle at bottom left, rgba(0, 0, 0, 0.18), transparent 30%);
  z-index: 0;
}

.tm-ebCover::after {
  content: "";
  position: absolute;
  top: 18px;
  bottom: 18px;
  left: 18px;
  right: 18px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  pointer-events: none;
  z-index: 0;
}

.tm-ebCover > * {
  position: relative;
  z-index: 1;
}

.tm-ebCover__badge {
  width: fit-content;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.86);
  color: #111827;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.12em;
}

/* TM_EBOOK_COVER_BADGE_CSS_REALBOOK_V1 */
.tm-ebCover__badge {
  backdrop-filter: blur(10px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.35),
    0 10px 30px rgba(0, 0, 0, 0.18);
}

.tm-ebCover__title,
.tm-ebChapter__title,
.tm-ebBlock__title {
  margin: 0;
  font-family: var(--tm-eb-heading-font), Inter, system-ui, sans-serif;
  line-height: 1.08;
}
.tm-ebCover__title {
  font-size: clamp(36px, 5vw, 64px);
}

/* TM_EBOOK_COVER_TITLE_CSS_REALBOOK_V1 */
.tm-ebCover__title {
  text-wrap: balance;
  text-shadow:
    0 2px 12px rgba(0, 0, 0, 0.18),
    0 1px 0 rgba(255, 255, 255, 0.06);
  letter-spacing: -0.02em;
}

.tm-ebCover__subtitle {
  margin: 0;
  font-size: 22px;
  line-height: 1.45;
}

/* TM_EBOOK_COVER_SUBTITLE_CSS_REALBOOK_V1 */
.tm-ebCover__subtitle {
  max-width: 82%;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.16);
}

.tm-ebCover__author {
  font-size: 18px;
  font-weight: 800;
}

/* TM_EBOOK_COVER_AUTHOR_CSS_REALBOOK_V1 */
.tm-ebCover__author {
  margin-top: auto;
  padding-top: 24px;
  opacity: 0.95;
  letter-spacing: 0.02em;
}

.tm-ebChapter__over {
  color: var(--tm-eb-accent);
  font-weight: 900;
  font-size: 14px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 14px;
}
.tm-ebChapter__title,
.tm-ebBlock__title {
  font-size: 36px;
  margin-bottom: 18px;
}
.tm-ebText {
  margin: 0;
  line-height: 1.72;
  white-space: pre-wrap;
}
.tm-ebChecklist {
  margin: 0;
  padding-left: 22px;
  display: grid;
  gap: 10px;
  line-height: 1.65;
}
.tm-ebPage__num {
  position: absolute;
  right: 24px;
  bottom: 20px;
  font-size: 12px;
  color: #6b7280;
}
.tm-ebMiniPages {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 10px;
}
.tm-miniPage__title {
  font-weight: 800;
  margin-top: 6px;
}
.tm-outline {
  display: grid;
  gap: 8px;
}
.tm-outline__row {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
  padding: 8px 0;
  border-bottom: 1px dashed rgba(255, 255, 255, 0.08);
}
.tm-colorGrid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 10px;
}
.tm-colorSwatch {
  height: 38px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  cursor: pointer;
}
@media (max-width: 1240px) {
  .tm-ebShell {
    grid-template-columns: 280px minmax(0, 1fr);
  }
  .tm-ebRight {
    grid-column: 1 / -1;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 860px) {
  .tm-ebTop {
    flex-direction: column;
  }
  .tm-ebShell {
    grid-template-columns: 1fr;
  }
  .tm-ebRight {
    grid-template-columns: 1fr;
  }
  .tm-ebTitle {
    min-width: 0;
    width: 100%;
  }
}

.tm-ebTypeGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.tm-ebTypePresets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

@media (max-width: 720px) {
  .tm-ebTypeGrid {
    grid-template-columns: 1fr;
  }
}

.tm-colorInputRow {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 64px;
  gap: 10px;
  align-items: center;
}

.tm-colorInput {
  width: 64px;
  height: 48px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: transparent;
  border-radius: 12px;
  padding: 4px;
  cursor: pointer;
}

.tm-checkRow {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 10px 0 14px;
  font-weight: 700;
}

.tm-checkRow input {
  width: 18px;
  height: 18px;
}

.tm-field input[type="range"] {
  padding: 0;
  height: 36px;
  background: transparent;
  border: none;
}

/* TM_EBOOK_PAGE_TYPES_V3_STYLES */
.tm-ebQuote {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 18px;
  padding: 56px;
}
.tm-ebQuote__mark {
  font-size: 72px;
  line-height: 1;
  color: var(--tm-eb-primary, #7c3aed);
  font-weight: 900;
}
.tm-ebQuote__text {
  margin: 0;
  font-size: 34px;
  line-height: 1.35;
  font-weight: 800;
}
.tm-ebQuote__author {
  opacity: 0.72;
  font-size: 16px;
  font-weight: 700;
}
.tm-ebTip {
  height: 100%;
  border-radius: 28px;
  padding: 42px;
  background: color-mix(in srgb, var(--tm-eb-primary, #7c3aed) 12%, white 88%);
  border: 1px solid
    color-mix(in srgb, var(--tm-eb-primary, #7c3aed) 32%, white 68%);
}
.tm-ebTip__badge {
  display: inline-flex;
  padding: 6px 12px;
  border-radius: 999px;
  background: #111827;
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  margin-bottom: 18px;
}
.tm-ebTip__title {
  margin: 0 0 16px;
  font-size: 30px;
  line-height: 1.2;
}
.tm-ebCols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 28px;
  height: 100%;
}
.tm-ebCols__col {
  border: 1px solid rgba(15, 23, 42, 0.1);
  border-radius: 22px;
  padding: 28px;
  background: rgba(255, 255, 255, 0.78);
}
.tm-ebCols__title {
  margin: 0 0 14px;
  font-size: 24px;
  line-height: 1.2;
}
.tm-ebToc {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 22px;
}
.tm-ebToc__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px dashed rgba(15, 23, 42, 0.18);
}
@media (max-width: 900px) {
  .tm-ebCols {
    grid-template-columns: 1fr;
  }
}

.tm-ebPriceCard__cover {
  width: 100%;
  max-width: 220px;
  display: block;
  margin: 0 0 18px;
  border-radius: 16px;
  object-fit: cover;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.24);
}

/* TM_EBOOK_MEDIA_CARDS_V2_STYLES */
/* TM_EBOOK_BOOK_PAGES_V1_STYLES */

.tm-templateGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 10px;
}

.tm-templateBtn {
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: linear-gradient(180deg, #2e3a6d, #1b244b);
  color: white;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s;
}

.tm-templateBtn:hover {
  transform: translateY(-2px);
  background: linear-gradient(180deg, #4454a3, #2e3a6d);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
}

.tm-ebFaq {
  display: grid;
  gap: 12px;
}

.tm-ebFaq__item {
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.04);
}

.tm-ebFaq__q {
  font-weight: 900;
  margin-bottom: 6px;
}

.tm-ebFaq__a {
  opacity: 0.92;
  line-height: 1.6;
}

.tm-ebRefs {
  display: grid;
  gap: 12px;
}

.tm-ebRefs__item {
  border-left: 3px solid var(--tm-eb-accent);
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 12px;
}

.tm-ebRefs__text {
  font-style: italic;
  line-height: 1.7;
  margin-bottom: 8px;
}

.tm-ebRefs__name {
  font-weight: 800;
  opacity: 0.9;
}

.tm-ebAuthor {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.tm-ebAuthor__avatar {
  min-height: 220px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.06);
  background-size: cover;
  background-position: center;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.tm-ebAuthor__label {
  display: inline-flex;
  width: fit-content;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  margin-bottom: 10px;
}

.tm-ebAuthor__name {
  font-size: 32px;
  line-height: 1.1;
  margin: 0 0 8px;
  font-family: var(--tm-eb-heading-font);
}

.tm-ebAuthor__role {
  font-weight: 800;
  opacity: 0.8;
  margin-bottom: 12px;
}

.tm-ebCta {
  border-radius: 28px;
  padding: 28px;
  background: linear-gradient(
    135deg,
    rgba(109, 93, 252, 0.2),
    rgba(37, 99, 235, 0.14)
  );
  border: 1px solid rgba(255, 255, 255, 0.12);
  text-align: center;
}

.tm-ebCta__badge {
  display: inline-flex;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  font-size: 12px;
  font-weight: 800;
  margin-bottom: 14px;
}

.tm-ebCta__title {
  font-size: 34px;
  line-height: 1.1;
  margin: 0 0 12px;
  font-family: var(--tm-eb-heading-font);
}

.tm-ebCta__button {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  min-width: 220px;
  margin-top: 16px;
  padding: 14px 20px;
  border-radius: 16px;
  background: var(--tm-eb-accent);
  color: #fff;
  font-weight: 900;
}

.tm-ebCta__note {
  margin-top: 12px;
  opacity: 0.78;
}

.tm-ebBonus {
  display: grid;
  gap: 10px;
  padding-left: 18px;
}

.tm-ebBonus li {
  line-height: 1.6;
}

@media (max-width: 900px) {
  .tm-ebAuthor {
    grid-template-columns: 1fr;
  }

  .tm-ebAuthor__avatar {
    min-height: 180px;
  }
}

.tm-ebMediaPage {
  display: flex;
  flex-direction: column;
  gap: 22px;
  height: 100%;
}
.tm-ebMediaPage__image {
  width: 100%;
  min-height: 420px;
  border-radius: 24px;
  background: center/cover no-repeat;
  border: 1px solid rgba(15, 23, 42, 0.1);
}
.tm-ebGallery {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 18px;
}
.tm-ebGallery__item {
  min-height: 220px;
  border-radius: 20px;
  background: center/cover no-repeat;
  border: 1px solid rgba(15, 23, 42, 0.1);
}
.tm-ebCallout {
  padding: 36px;
  border-radius: 28px;
  background: color-mix(in srgb, var(--tm-eb-primary, #6d5dfc) 10%, white 90%);
  border-left: 8px solid var(--tm-eb-primary, #6d5dfc);
}
.tm-ebCallout__label {
  display: inline-flex;
  margin-bottom: 14px;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.72;
}
.tm-ebCallout__title {
  margin: 0 0 16px;
  font-size: 30px;
  line-height: 1.2;
}
.tm-ebPriceCard {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding: 34px;
  border-radius: 28px;
  color: #fff;
  overflow: hidden;
  background: linear-gradient(
    135deg,
    #111827 0%,
    var(--tm-eb-primary, #6d5dfc) 100%
  );
}
.tm-ebPriceCard__badge {
  display: inline-flex;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  font-size: 12px;
  font-weight: 800;
  margin-bottom: 18px;
}
.tm-ebPriceCard__title {
  margin: 0 0 12px;
  font-size: 32px;
  line-height: 1.15;
}
.tm-ebPriceCard__price {
  font-size: 44px;
  line-height: 1;
  font-weight: 900;
  margin-bottom: 16px;
}
.tm-ebPriceCard__features {
  margin: 18px 0 0;
  padding-left: 18px;
}
.tm-ebPriceCard__features li + li {
  margin-top: 8px;
}
@media (max-width: 900px) {
  .tm-ebGallery {
    grid-template-columns: 1fr;
  }
}

.tm-ebBlockStack {
  display: grid;
  gap: 18px;
}

.tm-ebInlineQuote {
  margin: 0;
  padding: 18px 20px;
  border-left: 4px solid var(--tm-eb-accent);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.06);
  font-size: 20px;
  line-height: 1.6;
  font-style: italic;
}

.tm-ebInlineCallout {
  padding: 16px 18px;
  border-radius: 16px;
  background: rgba(109, 93, 252, 0.1);
  border: 1px solid rgba(109, 93, 252, 0.2);
  font-weight: 700;
}

.tm-card--inner {
  margin-top: 10px;
}

/* TM_EBOOK_BLOCKTEXT_TYPOGRAPHY_V3 */
.tm-ebBlockStyleGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 10px 0 12px;
}
.tm-ebColorRow {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.tm-ebColorSwatch {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  cursor: pointer;
}
@media (max-width: 720px) {
  .tm-ebBlockStyleGrid {
    grid-template-columns: 1fr;
  }
}

/* TM_EBOOK_BLOCKTEXT_TYPOGRAPHY_V3 */
.tm-ebBlockStyleGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 10px 0 12px;
}

.tm-ebColorRow {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tm-ebColorSwatch {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  cursor: pointer;
}

@media (max-width: 720px) {
  .tm-ebBlockStyleGrid {
    grid-template-columns: 1fr;
  }
}

/* TM_EBOOK_BLOCKTEXT_CARDS_CZ_STYLE_V2 */
.tm-ebAddCards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 0 0 14px;
}
.tm-ebAddCard {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: #fff;
  border-radius: 14px;
  padding: 12px 14px;
  text-align: left;
  cursor: pointer;
  transition: 0.18s ease;
}
.tm-ebAddCard:hover {
  transform: translateY(-1px);
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.07);
}
.tm-ebAddCard strong {
  display: block;
  font-size: 14px;
  line-height: 1.2;
  margin-bottom: 4px;
}
.tm-ebAddCard span {
  display: block;
  font-size: 12px;
  opacity: 0.78;
  line-height: 1.35;
}
@media (max-width: 720px) {
  .tm-ebAddCards {
    grid-template-columns: 1fr;
  }
}
/* TM_EBOOK_PAGE_MGMT_STYLE_V1 */
.tm-ebMiniPages .tm-miniPage {
  position: relative;
}
/* TM_EBOOK_ADDPAGE_PANEL_STYLE_V1 */
.tm-ebAddPagePanel {
  margin: 14px 0 16px;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.03);
}
.tm-ebAddPagePanel__title {
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 10px;
  color: rgba(255, 255, 255, 0.92);
}
.tm-ebAddPageGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.tm-ebAddPageCard {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: #fff;
  border-radius: 14px;
  padding: 12px 14px;
  text-align: left;
  cursor: pointer;
  transition: 0.18s ease;
}
.tm-ebAddPageCard:hover {
  transform: translateY(-1px);
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.07);
}
.tm-ebAddPageCard strong {
  display: block;
  font-size: 14px;
  line-height: 1.2;
  margin-bottom: 4px;
}
.tm-ebAddPageCard span {
  display: block;
  font-size: 12px;
  line-height: 1.35;
  opacity: 0.78;
}
@media (max-width: 720px) {
  .tm-ebAddPageGrid {
    grid-template-columns: 1fr;
  }
}
/* TM_EBOOK_IMAGE_UPLOAD_STYLE_V2 */
#tm-ebook-image-upload-input {
  display: none;
}
/* TM_EBOOK_IMAGE_PLACEHOLDERS_V1 */
.tm-ebMediaPage__image.is-empty,
.tm-ebGallery__item.is-empty,
.tm-ebAuthor__avatar.is-empty {
  background:
    linear-gradient(135deg, rgba(109, 93, 252, 0.16), rgba(37, 99, 235, 0.12)),
    rgba(255, 255, 255, 0.04);
  border: 1px dashed rgba(255, 255, 255, 0.16);
  background-image: none !important;
}

.tm-ebMediaPage__ph,
.tm-ebGallery__ph,
.tm-ebAuthor__ph {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  text-align: center;
  padding: 12px;
  font-size: 13px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.78);
}

.tm-ebGallery__item.is-empty--wide {
  min-height: 120px;
}

/* TM_EBOOK_PDF_EXPORT_V3 */
.tm-ebExportPages {
  display: grid;
  gap: 28px;
}
.tm-ebPageWrapExport {
  display: flex;
  justify-content: center;
}

.tm-ebWriterPage {
  height: 100%;
  display: flex;
}

.tm-ebWriterSurface {
  width: 100%;
  min-height: 100%;
  height: 100%;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  color: #111827;
  padding: 56px 64px 72px;
  box-sizing: border-box;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 20px;
  line-height: 1.9;
  font-weight: 400;
}

.tm-ebWriterSurface::placeholder {
  color: rgba(17, 24, 39, 0.38);
}

@media (max-width: 860px) {
  .tm-ebWriterSurface {
    padding: 34px 28px 42px;
    font-size: 18px;
    line-height: 1.8;
  }
}

@media print {
  .tm-ebTop,
  .tm-ebSide,
  .tm-ebRight,
  .tm-ebMiniPages,
  .tm-ebStage__toolbar {
    display: none !important;
  }

  .tm-eb,
  .tm-ebShell,
  .tm-ebStage,
  .tm-ebPreviewWrap,
  .tm-ebExportPages,
  .tm-ebPageWrapExport {
    display: block !important;
    background: #fff !important;
    padding: 0 !important;
    margin: 0 !important;
  }

  .tm-ebPageWrapExport {
    break-after: page;
    page-break-after: always;
  }

  .tm-ebPageWrapExport:last-child {
    break-after: auto;
    page-break-after: auto;
  }

  .tm-ebPage {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    box-shadow: none !important;
    border: none !important;
  }
}

/* TM_EBOOK_RESPONSIVE_AUTO_V1 */
.tm-eb.is-mobile .tm-ebShell {
  grid-template-columns: 1fr;
}

.tm-eb.is-mobile .tm-mediaTools__grid,
.tm-eb.is-tablet .tm-mediaTools__grid {
  grid-template-columns: 1fr;
}

.tm-eb.is-mobile .tm-ebSide,
.tm-eb.is-mobile .tm-ebRight {
  order: 2;
}

.tm-eb.is-mobile .tm-ebStage {
  order: 1;
}

.tm-eb.is-mobile .tm-ebTop {
  flex-direction: column;
  align-items: stretch;
}

.tm-eb.is-mobile .tm-ebTop__left,
.tm-eb.is-mobile .tm-ebTop__right {
  width: 100%;
}

.tm-eb.is-mobile .tm-ebTop__right {
  gap: 8px;
}

.tm-eb.is-mobile .tm-ebPreviewWrap {
  overflow: auto;
}

.tm-eb.is-mobile .tm-ebPage {
  transform: none;
  transform-origin: top center;
  margin: 0 auto;
}

.tm-eb.is-tablet .tm-ebShell {
  grid-template-columns: minmax(240px, 280px) 1fr;
}

.tm-eb.is-tablet .tm-ebRight {
  grid-column: 1 / -1;
}

.tm-eb.is-tablet .tm-ebPage {
  transform: none;
  transform-origin: top center;
  margin: 0 auto;
}

.tm-eb.is-desktop .tm-ebPage {
  transform: none;
  transform-origin: top center;
  margin: 0 auto;
}

.tm-eb.is-wide .tm-ebPage {
  transform: scale(1);
  transform-origin: top center;
  margin: 0 auto;
}

.tm-eb.is-wide .tm-ebShell {
  grid-template-columns: 320px minmax(0, 1fr) 360px;
  gap: 24px;
}

.tm-eb.is-wide .tm-ebPage {
  transform: scale(1);
  transform-origin: top center;
  margin: 0 auto;
}

.tm-eb.is-wide .tm-ebStage {
  padding-left: 12px;
  padding-right: 12px;
}

.tm-ebEditable {
  outline: none;
  width: 100%;
  white-space: pre-wrap;
  word-break: break-word;
  color: inherit;
}

.tm-ebEditable:empty::before {
  content: attr(data-placeholder);
  opacity: 0.38;
}

.tm-ebEditable--title {
  font-size: var(--tm-eb-heading-size, 42px);
  font-weight: var(--tm-eb-heading-weight, 800);
  line-height: 1.15;
  margin: 0 0 18px;
  min-height: 48px;
}

.tm-ebEditable--body {
  font-size: var(--tm-eb-body-size, 18px);
  font-weight: var(--tm-eb-body-weight, 400);
  line-height: var(--tm-eb-line-height, 1.8);
  letter-spacing: var(--tm-eb-letter-spacing, 0px);
  min-height: 420px;
}

.tm-ebChapterTitleInput,
.tm-ebChapterBodyInput {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: inherit;
  resize: none;
  overflow: hidden;
  font-family: inherit;
  box-sizing: border-box;
}

.tm-ebChapterTitleInput {
  font-size: var(--tm-eb-heading-size, 42px);
  font-weight: var(--tm-eb-heading-weight, 800);
  line-height: 1.15;
  letter-spacing: var(--tm-eb-letter-spacing, 0px);
  min-height: 72px;
  margin: 0 0 18px;
}

.tm-ebChapterBodyInput {
  font-size: var(--tm-eb-body-size, 18px);
  font-weight: var(--tm-eb-body-weight, 400);
  line-height: var(--tm-eb-line-height, 1.8);
  letter-spacing: var(--tm-eb-letter-spacing, 0px);
  min-height: 520px;
}

.tm-ebChapterTitleInput::placeholder,
.tm-ebChapterBodyInput::placeholder {
  color: rgba(107, 114, 128, 0.7);
}

.tm-ebQuickFormat {
  margin: 0 0 18px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.05);
  border-radius: 18px;
}

.tm-ebQuickFormat__title {
  font-size: 14px;
  font-weight: 900;
  margin-bottom: 12px;
}

.tm-ebQuickFormat__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.tm-ebQuickFormat__actions {
  display: flex;
  align-items: end;
  gap: 8px;
  flex-wrap: wrap;
}

.tm-btn.is-active {
  background: rgba(109, 93, 252, 0.22);
  border-color: rgba(109, 93, 252, 0.38);
}

@media (max-width: 900px) {
  .tm-ebQuickFormat__grid {
    grid-template-columns: 1fr;
  }
}

.tm-ebCoverTitleInput,
.tm-ebCoverSubtitleInput,
.tm-ebCoverAuthorInput {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: inherit;
  font-family: inherit;
  box-sizing: border-box;
}

.tm-ebCoverTitleInput {
  display: block;
  resize: none;
  overflow: hidden;
  min-height: 110px;
  margin: 0 0 18px;
  font-size: var(--tm-eb-heading-size, 42px);
  font-weight: var(--tm-eb-heading-weight, 800);
  line-height: 1.05;
  letter-spacing: var(--tm-eb-letter-spacing, 0px);
  text-align: center;
}

.tm-ebCoverSubtitleInput {
  display: block;
  resize: none;
  overflow: hidden;
  min-height: 84px;
  margin: 0 0 22px;
  font-size: var(--tm-eb-body-size, 18px);
  font-weight: var(--tm-eb-body-weight, 400);
  line-height: var(--tm-eb-line-height, 1.8);
  text-align: center;
}

.tm-ebCoverAuthorInput {
  display: block;
  text-align: center;
  font-size: 18px;
  font-weight: 700;
}

.tm-ebCoverTitleInput::placeholder,
.tm-ebCoverSubtitleInput::placeholder,
.tm-ebCoverAuthorInput::placeholder {
  color: rgba(107, 114, 128, 0.75);
}

.tm-ebIntro {
  display: grid;
  align-content: start;
  gap: 14px;
}

.tm-ebIntro__eyebrow {
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--tm-eb-accent);
}

.tm-ebIntroTitleInput,
.tm-ebIntroBodyInput {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: inherit;
  resize: none;
  overflow: hidden;
  font-family: inherit;
  box-sizing: border-box;
}

.tm-ebIntroTitleInput {
  min-height: 72px;
  font-size: var(--tm-eb-heading-size, 42px);
  font-weight: var(--tm-eb-heading-weight, 800);
  line-height: 1.12;
}

.tm-ebIntroBodyInput {
  min-height: 420px;
  font-size: var(--tm-eb-body-size, 18px);
  font-weight: var(--tm-eb-body-weight, 400);
  line-height: var(--tm-eb-line-height, 1.8);
}

.tm-ebIntroTitleInput::placeholder,
.tm-ebIntroBodyInput::placeholder {
  color: rgba(107, 114, 128, 0.75);
}

.tm-ebIntro {
  display: grid;
  align-content: start;
  gap: 12px;
  padding-top: 10px;
}

.tm-ebIntroEyebrowInput,
.tm-ebIntroTitleInput,
.tm-ebIntroLeadInput,
.tm-ebIntroBodyInput {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: inherit;
  resize: none;
  overflow: hidden;
  font-family: inherit;
  box-sizing: border-box;
}

.tm-ebIntroEyebrowInput {
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--tm-eb-accent);
}

.tm-ebIntroTitleInput {
  min-height: 88px;
  font-size: var(--tm-eb-heading-size, 42px);
  font-weight: var(--tm-eb-heading-weight, 800);
  line-height: 1.08;
}

.tm-ebIntroLeadInput {
  min-height: 56px;
  max-width: 78%;
  font-size: 22px;
  line-height: 1.45;
  color: var(--tm-eb-muted);
}

.tm-ebIntroBodyInput {
  min-height: 260px;
  max-width: 82%;
  font-size: var(--tm-eb-body-size, 18px);
  font-weight: var(--tm-eb-body-weight, 400);
  line-height: var(--tm-eb-line-height, 1.8);
}

.tm-ebIntroEyebrowInput::placeholder,
.tm-ebIntroTitleInput::placeholder,
.tm-ebIntroLeadInput::placeholder,
.tm-ebIntroBodyInput::placeholder {
  color: rgba(107, 114, 128, 0.72);
}

.tm-pageItem.is-dragging {
  opacity: 0.55;
}

.tm-pageItem.is-drop-target {
  border-color: rgba(109, 93, 252, 0.75);
  background: rgba(109, 93, 252, 0.18);
  transform: translateY(-1px);
}

.tm-ebPreviewSize {
  display: grid;
  gap: 6px;
  min-width: 220px;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
}

.tm-ebPreviewSize span {
  font-size: 12px;
  font-weight: 800;
  color: rgba(226, 232, 240, 0.9);
}

.tm-ebPreviewSize input {
  width: 100%;
}

.tm-ebPreviewWrap {
  display: grid;
  justify-items: center;
}

.tm-ebPageWrapExport {
  width: 100%;
  max-width: var(--tm-eb-preview-width, 760px);
  margin: 0 auto;
}

.tm-ebPage {
  width: 100%;
}

.tm-ebSide .tm-pageItem {
  width: 100%;
  text-align: left;
  display: block;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.05);
  color: inherit;
  border-radius: 16px;
  padding: 12px;
  cursor: pointer;
}

.tm-ebSide .tm-pageItem + .tm-pageItem {
  margin-top: 10px;
}

.tm-ebSide .tm-pageItem__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.tm-ebSide .tm-pageItem__num,
.tm-ebSide .tm-pageItem__kind {
  font-size: 12px;
  opacity: 0.76;
}

.tm-ebSide .tm-pageItem__title {
  font-weight: 900;
  font-size: 16px;
  line-height: 1.2;
}

.tm-ebSide .tm-pageItem:hover {
  border-color: rgba(109, 93, 252, 0.34);
  background: rgba(109, 93, 252, 0.08);
}

.tm-ebSide .tm-pageItem.is-active {
  border-color: rgba(109, 93, 252, 0.45);
  background: rgba(109, 93, 252, 0.14);
}

.tm-ebSide .tm-pageItem.is-dragging {
  opacity: 0.55;
}

.tm-ebSide .tm-pageItem.is-drop-target {
  outline: 2px solid rgba(109, 93, 252, 0.75);
  outline-offset: 2px;
}

.tm-ebOffer {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(240px, 0.9fr);
  gap: 20px;
  align-items: start;
  min-height: 0;
}

.tm-ebOffer__badge {
  display: inline-flex;
  width: fit-content;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(109, 93, 252, 0.12);
  color: var(--tm-eb-accent);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 14px;
}

.tm-ebOffer__title {
  margin: 0 0 16px;
  font-size: 48px;
  line-height: 1.02;
}

.tm-ebOffer__lead {
  margin: 0 0 18px;
  font-size: 20px;
  line-height: 1.55;
  color: var(--tm-eb-muted);
}

.tm-ebOffer__priceRow {
  display: flex;
  align-items: end;
  gap: 14px;
  margin: 0 0 20px;
}

.tm-ebOffer__oldPrice {
  font-size: 22px;
  color: #94a3b8;
  text-decoration: line-through;
}

.tm-ebOffer__price {
  font-size: 42px;
  font-weight: 900;
  color: var(--tm-eb-accent);
  line-height: 1;
}

.tm-ebOffer__benefits {
  margin: 0 0 24px;
  padding-left: 20px;
  display: grid;
  gap: 10px;
  line-height: 1.6;
}

.tm-ebOffer__cta {
  border: none;
  border-radius: 16px;
  padding: 16px 22px;
  font-size: 18px;
  font-weight: 900;
  cursor: pointer;
  color: white;
  background: linear-gradient(135deg, var(--tm-eb-accent), #2563eb);
  box-shadow: 0 18px 34px rgba(37, 99, 235, 0.24);
}

.tm-ebOffer__sub {
  margin-top: 10px;
  font-size: 13px;
  color: var(--tm-eb-muted);
}

.tm-ebOfferBook {
  border-radius: 24px;
  padding: 22px 18px;
  min-height: 0;
  background:
    linear-gradient(180deg, rgba(15, 23, 42, 0.78), rgba(51, 65, 85, 0.88)),
    linear-gradient(135deg, var(--tm-eb-accent), #2563eb);
  color: #f8fafc;
  display: grid;
  align-content: center;
  text-align: center;
  box-shadow:
    0 24px 60px rgba(15, 23, 42, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.tm-ebOfferBook__badge {
  justify-self: center;
  display: inline-flex;
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: #111827;
  font-size: 12px;
  font-weight: 900;
  margin-bottom: 22px;
}

.tm-ebOfferBook__title {
  font-size: 32px;
  font-weight: 900;
  line-height: 1.05;
  margin-bottom: 12px;
}

.tm-ebOfferBook__subtitle {
  font-size: 20px;
  line-height: 1.45;
  opacity: 0.92;
  margin-bottom: 28px;
}

.tm-ebOfferBook__author {
  font-size: 18px;
  font-weight: 700;
  opacity: 0.95;
}

@media (max-width: 900px) {
  .tm-ebOffer {
    grid-template-columns: 1fr;
  }

  .tm-ebOffer__title {
    font-size: 36px;
  }

  .tm-ebOfferBook {
    min-height: 380px;
  }

  .tm-ebOfferBook__title {
    font-size: 32px;
  }
}

/* TM_EBOOK_LAYOUT_CSS_OVERRIDE_V2 */
.tm-ebPagesSideCard {
  display: none;
}
.tm-ebShell {
  grid-template-columns: minmax(260px, 300px) minmax(0, 1fr) minmax(
      280px,
      320px
    );
  align-items: start;
}
.tm-ebStage {
  min-width: 0;
  gap: 16px;
}
.tm-ebPreviewWrap {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  overflow: auto;
  padding: 0;
}
.tm-ebExportPages {
  display: block;
  width: 100%;
}
.tm-ebPageWrapExport {
  width: min(100%, var(--tm-eb-preview-width, 760px));
  margin: 0 auto;
  flex: 0 0 auto;
}
.tm-ebPage {
  width: 100%;
  max-width: 100%;
  height: auto;
  min-height: 0;
  aspect-ratio: 1600 / 2560;
  margin: 0 auto;
}
.tm-ebMiniPages {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
  align-items: start;
}
.tm-ebMiniPages .tm-miniPage {
  min-width: 0;
}
.tm-pageItem {
  padding: 10px 12px;
}
.tm-pageItem__title {
  font-size: 15px;
}
.tm-pageItem__kind,
.tm-pageItem__num {
  font-size: 11px;
}

@media (max-width: 1400px) {
  .tm-ebShell {
    grid-template-columns: 280px minmax(0, 1fr);
  }
  .tm-ebRight {
    grid-column: 1 / -1;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1100px) {
  .tm-ebShell {
    grid-template-columns: 1fr;
  }
  .tm-ebSide,
  .tm-ebRight {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tm-ebPreviewWrap {
    padding-top: 0;
  }
}

@media (max-width: 768px) {
  .tm-ebShell {
    padding: 12px;
    gap: 12px;
  }
  .tm-ebSide,
  .tm-ebRight {
    grid-template-columns: 1fr;
  }
  .tm-ebMiniPages {
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  }
  .tm-ebPageWrapExport {
    width: 100%;
  }
  .tm-ebPage {
    border-radius: 18px;
  }
}

/* TM_EBOOK_WORDPAGE_CSS_V1 */
.tm-ebStage {
  gap: 18px;
}
.tm-ebPreviewWrap {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  overflow: auto;
  padding: 18px;
}
.tm-ebPageWrapExport {
  width: min(100%, 920px);
  margin: 0 auto;
}
.tm-ebPage {
  width: 100%;
  max-width: 920px;
  min-height: 1180px;
  height: auto;
  aspect-ratio: auto;
  margin: 0 auto;
  padding: 72px 72px 84px;
  border-radius: 8px;
  background: #fff;
  box-shadow:
    0 18px 50px rgba(0, 0, 0, 0.22),
    0 0 0 1px rgba(15, 23, 42, 0.06);
}
.tm-ebChapter,
.tm-ebIntro,
.tm-ebBlock {
  display: block;
  min-height: 100%;
}
.tm-ebChapterTitleInput,
.tm-ebChapterBodyInput,
.tm-ebIntroTitleInput,
.tm-ebIntroLeadInput,
.tm-ebCoverTitleInput,
.tm-ebCoverSubtitleInput {
  width: 100%;
  display: block;
  border: none;
  outline: none;
  background: transparent;
  box-shadow: none;
  resize: none;
  color: inherit;
}
.tm-ebChapterBodyInput {
  min-height: 720px;
  font-size: 18px;
  line-height: 1.9;
}
.tm-ebMiniPages {
  margin-top: 14px;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 10px;
}
.tm-pageItem {
  padding: 10px 12px;
}
.tm-pageItem__title {
  font-size: 15px;
}
.tm-pageItem__kind,
.tm-pageItem__num {
  font-size: 11px;
}

@media (max-width: 1400px) {
  .tm-ebShell {
    grid-template-columns: 250px minmax(0, 1fr);
  }
  .tm-ebRight {
    grid-column: 1 / -1;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tm-ebPage {
    max-width: 860px;
    padding: 56px 56px 72px;
  }
}

@media (max-width: 1100px) {
  .tm-ebShell {
    grid-template-columns: 1fr;
  }
  .tm-ebSide,
  .tm-ebRight {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tm-ebPage {
    max-width: 100%;
    min-height: 1000px;
  }
}

@media (max-width: 768px) {
  .tm-ebShell {
    padding: 12px;
    gap: 12px;
  }
  .tm-ebSide,
  .tm-ebRight {
    grid-template-columns: 1fr;
  }
  .tm-ebPreviewWrap {
    padding: 10px;
  }
  .tm-ebPage {
    min-height: 0;
    padding: 28px 20px 42px;
    border-radius: 6px;
  }
  .tm-ebChapterBodyInput {
    min-height: 420px;
  }
}

/* TM_EBOOK_WORD_SURFACE_V1 */
.tm-ebQuickFormat {
  position: static;
  top: auto;
  z-index: auto;
  width: 100%;
  margin: 0 0 14px;
}

.tm-ebQuickFormat__grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: end;
  width: 100%;
}

.tm-ebPreviewWrap {
  padding: 24px;
  overflow: auto;
  align-items: flex-start;
}

.tm-ebPageWrapExport {
  width: min(100%, var(--tm-eb-preview-width, 760px));
  margin: 0 auto;
}

.tm-ebPage {
  width: 100%;
  max-width: 100%;
  aspect-ratio: auto;
  min-height: max(980px, calc(var(--tm-eb-preview-width, 760px) * 1.32));
  padding: 72px 76px 88px;
  border-radius: 10px;
  box-shadow:
    0 18px 48px rgba(15, 23, 42, 0.18),
    0 0 0 1px rgba(15, 23, 42, 0.05);
}

.tm-ebWriterPage,
.tm-ebChapter,
.tm-ebIntro {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.tm-ebWriterSurface,
.tm-ebChapterBodyInput,
.tm-ebIntroBodyInput,
.tm-ebIntroLeadInput {
  width: 100%;
  flex: 1 1 auto;
  min-height: 58vh;
  border: 0 !important;
  outline: none !important;
  background: transparent !important;
  box-shadow: none !important;
  resize: none;
  padding: 0;
  margin: 0;
  color: var(--tm-eb-text);
  font-family: var(--tm-eb-body-font), Inter, system-ui, sans-serif;
  font-size: var(--tm-eb-body-size);
  line-height: var(--tm-eb-line-height);
  white-space: pre-wrap;
}

.tm-ebWriterSurface::placeholder,
.tm-ebChapterBodyInput::placeholder,
.tm-ebIntroBodyInput::placeholder,
.tm-ebIntroLeadInput::placeholder {
  color: rgba(15, 23, 42, 0.45);
}

.tm-ebChapterTitleInput,
.tm-ebIntroTitleInput,
.tm-ebCoverTitleInput,
.tm-ebCoverSubtitleInput {
  width: 100%;
  border: 0 !important;
  outline: none !important;
  background: transparent !important;
  box-shadow: none !important;
  resize: none;
  padding: 0;
}

.tm-ebChapterTitleInput,
.tm-ebIntroTitleInput {
  font-family: var(--tm-eb-heading-font), Inter, system-ui, sans-serif;
  font-size: var(--tm-eb-heading-size);
  line-height: 1.14;
}

.tm-ebText {
  white-space: pre-wrap;
  display: block;
  width: min(100%, var(--tm-eb-writer-max, 760px));
  max-width: var(--tm-eb-writer-max, 760px);
  margin: 0 auto var(--tm-eb-paragraph-spacing, 16px);
  text-indent: var(--tm-eb-paragraph-indent, 0px);
  line-height: var(--tm-eb-line-height);
  letter-spacing: var(--tm-eb-letter-spacing, 0px);
}

.tm-ebText:last-child {
  margin-bottom: 0;
}

/* TM_EBOOK_PHASE2_OVERFLOW_REAL_CSS_V1 */
.tm-ebOverflowBadge {
  width: fit-content;
  margin: 0 auto 12px;
  padding: 10px 14px;
  border-radius: 999px;
  border: 1px solid rgba(239, 68, 68, 0.28);
  background: rgba(239, 68, 68, 0.14);
  color: #b91c1c;
  font-size: 12px;
  font-weight: 800;
}

/* TM_EBOOK_PHASE1_CSS_CLEAN_V1 */

@media (max-width: 1100px) {
  .tm-ebQuickFormat__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tm-ebPage {
    padding: 48px 40px 72px;
    min-height: 860px;
  }
}
@media (max-width: 768px) {
  .tm-ebQuickFormat__grid {
    grid-template-columns: 1fr;
  }
  .tm-ebPreviewWrap {
    padding: 12px;
  }
  .tm-ebPage {
    padding: 28px 22px 54px;
    min-height: 720px;
    border-radius: 8px;
  }
  .tm-ebWriterSurface,
  .tm-ebChapterBodyInput,
  .tm-ebIntroBodyInput,
  .tm-ebIntroLeadInput {
    min-height: 50vh;
  }
}

/* TM_EBOOK_PARAGRAPHS_FINAL */
.tm-ebQuickFormat__actions {
  align-self: end;
}

.tm-ebWriterPage,
.tm-ebChapter,
.tm-ebIntro {
  width: min(100%, var(--tm-eb-writer-max, 760px));
  margin: 0 auto;
}

.tm-ebWriterSurface,
.tm-ebChapterBodyInput,
.tm-ebIntroBodyInput,
.tm-ebIntroLeadInput {
  max-width: var(--tm-eb-writer-max, 760px);
  margin: 0 auto;
  text-indent: var(--tm-eb-paragraph-indent, 0px);
  tab-size: 4;
}

@media (max-width: 1100px) {
  .tm-ebWriterPage,
  .tm-ebChapter,
  .tm-ebIntro,
  .tm-ebWriterSurface,
  .tm-ebChapterBodyInput,
  .tm-ebIntroBodyInput,
  .tm-ebIntroLeadInput {
    width: 100%;
    max-width: 100%;
  }
}

/* TM_EBOOK_COVER_V2_CSS */
.tm-ebCover.has-image {
  overflow: hidden;
}

.tm-ebCover__bg {
  position: absolute;
  inset: 0;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  z-index: 0;
  transform: scale(1.02);
}

.tm-ebCover__overlayLayer {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.22),
    rgba(15, 23, 42, 0.58)
  );
  z-index: 1;
  pointer-events: none;
}

.tm-ebCover__inner {
  position: relative;
  z-index: 2;
  display: grid;
  gap: 14px;
  width: 100%;
  min-height: 100%;
  align-content: end;
}

.tm-ebCover__spine {
  position: absolute;
  top: 20px;
  right: 12px;
  z-index: 2;
  writing-mode: vertical-rl;
  text-orientation: mixed;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  font-size: 11px;
  opacity: 0.74;
  max-height: 80%;
  overflow: hidden;
}

.tm-ebCover.is-layout-classic .tm-ebCover__inner {
  align-content: end;
}

.tm-ebCover.is-layout-split .tm-ebCover__inner {
  align-content: center;
  max-width: 72%;
}

.tm-ebCover.is-layout-centered .tm-ebCover__inner {
  align-content: center;
  justify-items: center;
  text-align: center;
}

.tm-ebCover.is-layout-premium .tm-ebCover__inner {
  align-content: end;
}

.tm-ebCover.is-layout-premium .tm-ebCover__badge {
  letter-spacing: 0.22em;
  text-transform: uppercase;
}

.tm-ebCover.is-layout-playful .tm-ebCover__inner {
  align-content: center;
  justify-items: center;
  text-align: center;
}

.tm-ebCover.is-layout-editorial .tm-ebCover__inner {
  align-content: start;
  padding-top: 28px;
}

.tm-ebCover.is-layout-editorial .tm-ebCoverTitleInput {
  max-width: 72%;
}

/* TM_EBOOK_COVER_LAYOUTS_V3_EXTENDED */
.tm-ebCover.is-layout-dark .tm-ebCover__inner {
  align-content: end;
}

.tm-ebCover.is-layout-dark .tm-ebCover__overlayLayer {
  background: linear-gradient(
    180deg,
    rgba(2, 6, 23, 0.26),
    rgba(2, 6, 23, 0.82)
  );
}

.tm-ebCover.is-layout-dark .tm-ebCover__badge {
  letter-spacing: 0.22em;
  text-transform: uppercase;
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(0, 0, 0, 0.28);
}

.tm-ebCover.is-layout-soft .tm-ebCover__inner {
  align-content: center;
  justify-items: center;
  text-align: center;
  gap: 16px;
}

.tm-ebCover.is-layout-soft .tm-ebCover__overlayLayer {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.08),
    rgba(244, 114, 182, 0.18)
  );
}

.tm-ebCover.is-layout-soft .tm-ebCover__badge {
  background: rgba(255, 255, 255, 0.52);
  border-color: rgba(255, 255, 255, 0.64);
}

.tm-ebCover.is-layout-bold .tm-ebCover__inner {
  align-content: end;
  gap: 12px;
}

.tm-ebCover.is-layout-bold .tm-ebCover__badge {
  letter-spacing: 0.24em;
  text-transform: uppercase;
  font-weight: 900;
  background: rgba(17, 24, 39, 0.72);
  border-color: rgba(255, 255, 255, 0.16);
}

.tm-ebCover.is-layout-bold .tm-ebCoverTitleInput {
  font-size: clamp(34px, 5vw, 56px);
  line-height: 0.98;
  letter-spacing: -0.03em;
  text-transform: uppercase;
}

.tm-ebCover.is-layout-modern .tm-ebCover__inner {
  align-content: center;
  max-width: 78%;
  padding-left: 8px;
}

.tm-ebCover.is-layout-modern .tm-ebCover__badge {
  letter-spacing: 0.18em;
  text-transform: uppercase;
  border-radius: 999px;
}

.tm-ebCover.is-layout-modern .tm-ebCoverTitleInput {
  font-size: clamp(30px, 4.4vw, 50px);
  line-height: 1.02;
}

.tm-ebCover.is-layout-clean .tm-ebCover__inner {
  align-content: start;
  gap: 10px;
  max-width: 72%;
  padding-top: 22px;
}

.tm-ebCover.is-layout-clean .tm-ebCover__badge {
  background: rgba(255, 255, 255, 0.76);
  border-color: rgba(148, 163, 184, 0.28);
  color: #0f172a;
}

.tm-ebCover.is-layout-clean .tm-ebCoverTitleInput,
.tm-ebCover.is-layout-clean .tm-ebCoverSubtitleInput,
.tm-ebCover.is-layout-clean .tm-ebCoverAuthorInput,
.tm-ebCover.is-layout-clean .tm-ebCover__spine {
  color: #0f172a !important;
}

.tm-ebCover.is-layout-clean .tm-ebCoverTitleInput::placeholder,
.tm-ebCover.is-layout-clean .tm-ebCoverSubtitleInput::placeholder,
.tm-ebCover.is-layout-clean .tm-ebCoverAuthorInput::placeholder {
  color: rgba(15, 23, 42, 0.52) !important;
}

.tm-ebCover.is-layout-clean .tm-ebCover__overlayLayer {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.1),
    rgba(148, 163, 184, 0.18)
  );
}

.tm-ebCover.is-layout-dark .tm-ebCover__backNote {
  background: rgba(0, 0, 0, 0.22);
  border-color: rgba(255, 255, 255, 0.14);
}

.tm-ebCover.is-layout-soft .tm-ebCover__backNote {
  left: 22px;
  right: 22px;
  background: rgba(255, 255, 255, 0.18);
}

.tm-ebCover.is-layout-bold .tm-ebCover__backNote {
  background: rgba(17, 24, 39, 0.18);
}

.tm-ebCover.is-layout-modern .tm-ebCover__backNote {
  right: 22px;
}

.tm-ebCover.is-layout-clean .tm-ebCover__backNote {
  background: rgba(255, 255, 255, 0.72);
  border-color: rgba(148, 163, 184, 0.24);
  color: #0f172a;
}

.tm-ebCover.is-layout-clean .tm-ebCover__backLabel,
.tm-ebCover.is-layout-clean .tm-ebCover__backText {
  color: #0f172a;
}

.tm-ebCover.has-image .tm-ebCoverTitleInput,
.tm-ebCover.has-image .tm-ebCoverSubtitleInput,
.tm-ebCover.has-image .tm-ebCoverAuthorInput,
.tm-ebCover.has-image .tm-ebCover__spine {
  color: #fff !important;
}

.tm-ebCover.has-image .tm-ebCoverTitleInput::placeholder,
.tm-ebCover.has-image .tm-ebCoverSubtitleInput::placeholder,
.tm-ebCover.has-image .tm-ebCoverAuthorInput::placeholder {
  color: rgba(255, 255, 255, 0.72) !important;
}

/* TM_EBOOK_BACKCOVER_PREVIEW_V2 */
.tm-ebCover__backNote {
  position: absolute;
  left: 18px;
  right: 36px;
  bottom: 18px;
  z-index: 2;
  border-radius: 16px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(8px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
  max-height: 34%;
  overflow: hidden;
}

.tm-ebCover__backLabel {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0.74;
  margin-bottom: 8px;
}

.tm-ebCover__backText {
  font-size: 13px;
  line-height: 1.45;
  white-space: pre-wrap;
  overflow: hidden;
  max-height: calc(1.45em * 6);
}

.tm-ebCover.is-layout-centered .tm-ebCover__backNote,
.tm-ebCover.is-layout-playful .tm-ebCover__backNote {
  left: 20px;
  right: 20px;
}

.tm-ebCover.no-image .tm-ebCover__backNote {
  background: rgba(0, 0, 0, 0.08);
  border-color: rgba(255, 255, 255, 0.28);
}

.tm-ebCover.has-image .tm-ebCover__backNote,
.tm-ebCover.has-image .tm-ebCover__backLabel,
.tm-ebCover.has-image .tm-ebCover__backText {
  color: #fff;
}

/* TM_EBOOK_PRODUCT_PREVIEW_V3_CSS */
.tm-ebProductPreview {
  display: grid;
  gap: 14px;
}

.tm-ebProductPreview__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.tm-ebMiniBook {
  position: relative;
  min-height: 260px;
  border-radius: 18px;
  overflow: hidden;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.18);
}

.tm-ebMiniBook__bg {
  position: absolute;
  inset: 0;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  transform: scale(1.02);
  z-index: 0;
}

.tm-ebMiniBook__overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.18),
    rgba(15, 23, 42, 0.58)
  );
  z-index: 1;
  pointer-events: none;
}

.tm-ebMiniBook__body {
  position: relative;
  z-index: 2;
  display: grid;
  align-content: end;
  gap: 10px;
  min-height: 100%;
}

.tm-ebMiniBook__body--back {
  align-content: start;
}

.tm-ebMiniBook__badge,
.tm-ebMiniBook__backLabel {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0.82;
}

.tm-ebMiniBook__title {
  font-size: 24px;
  line-height: 1.08;
  font-weight: 800;
}

.tm-ebMiniBook__subtitle {
  font-size: 13px;
  line-height: 1.45;
  opacity: 0.92;
}

.tm-ebMiniBook__author {
  font-size: 12px;
  font-weight: 700;
  opacity: 0.88;
}

.tm-ebMiniBook__backText {
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow: hidden;
  max-height: calc(1.5em * 10);
}

.tm-ebMiniBook__spine {
  position: absolute;
  top: 14px;
  right: 10px;
  z-index: 2;
  writing-mode: vertical-rl;
  text-orientation: mixed;
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.68;
  max-height: 80%;
  overflow: hidden;
}

.tm-ebMiniBook.has-image .tm-ebMiniBook__title,
.tm-ebMiniBook.has-image .tm-ebMiniBook__subtitle,
.tm-ebMiniBook.has-image .tm-ebMiniBook__author,
.tm-ebMiniBook.has-image .tm-ebMiniBook__badge,
.tm-ebMiniBook.has-image .tm-ebMiniBook__backLabel,
.tm-ebMiniBook.has-image .tm-ebMiniBook__backText,
.tm-ebMiniBook.has-image .tm-ebMiniBook__spine {
  color: #fff !important;
}

@media (max-width: 900px) {
  .tm-ebProductPreview__grid {
    grid-template-columns: 1fr;
  }

  .tm-ebMiniBook {
    min-height: 220px;
  }
}

.tm-ebOffer__input,
.tm-ebOffer__textarea {
  width: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: inherit;
  font: inherit;
  padding: 0;
  margin: 0;
  resize: none;
}

.tm-ebOffer__input::placeholder,
.tm-ebOffer__textarea::placeholder {
  color: inherit;
  opacity: 0.62;
}

.tm-ebOffer__input--badge {
  display: inline-block;
}

.tm-ebOffer__input--title {
  font-weight: inherit;
}

.tm-ebOffer__input--oldPrice,
.tm-ebOffer__input--price {
  min-width: 0;
}

.tm-ebOffer__benefitsEditor {
  display: block;
  line-height: 1.6;
  white-space: pre-wrap;
}

.tm-ebOffer__input--cta {
  cursor: text;
}

.tm-ebRecoveryBanner {
  margin: 0 0 16px;
  padding: 12px 14px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.72);
  color: #e2e8f0;
}

/* TM_EBOOK_MOBILE_REAL_LAYOUT_FIX_V2 */
@media (max-width: 1100px) {
  .tm-eb.is-tablet .tm-ebPage,
  .tm-eb.is-mobile .tm-ebPage {
    transform: none !important;
    margin: 0 auto !important;
  }

  .tm-ebShell {
    grid-template-columns: 1fr !important;
  }

  .tm-ebSide,
  .tm-ebRight {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }

  .tm-ebPreviewWrap {
    overflow: visible !important;
    padding: 12px !important;
  }

  .tm-ebPageWrapExport {
    width: 100% !important;
    max-width: 100% !important;
  }

  .tm-ebPage {
    width: 100% !important;
    max-width: 100% !important;
    min-height: 0 !important;
    height: auto !important;
    aspect-ratio: auto !important;
    padding: 40px 28px 56px !important;
  }

  .tm-ebMiniPages {
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)) !important;
  }
}

@media (max-width: 768px) {
  .tm-ebShell {
    padding: 10px !important;
    gap: 10px !important;
  }

  .tm-ebSide,
  .tm-ebRight {
    grid-template-columns: 1fr !important;
  }

  .tm-ebStage {
    gap: 12px !important;
  }

  .tm-ebPreviewWrap {
    padding: 8px !important;
    overflow: visible !important;
  }

  .tm-ebPage {
    padding: 24px 16px 36px !important;
    border-radius: 12px !important;
    min-height: 0 !important;
  }

  .tm-ebMiniPages {
    margin-top: 12px !important;
    grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)) !important;
    gap: 8px !important;
  }

  .tm-ebWriterSurface,
  .tm-ebChapterBodyInput,
  .tm-ebIntroBodyInput,
  .tm-ebIntroLeadInput {
    min-height: 42vh !important;
  }

  .tm-ebChapterTitleInput,
  .tm-ebIntroTitleInput,
  .tm-ebCoverTitleInput {
    font-size: clamp(28px, 7vw, 42px) !important;
    min-height: 0 !important;
  }

  .tm-ebCoverSubtitleInput,
  .tm-ebCoverAuthorInput,
  .tm-ebText,
  .tm-ebChapterBodyInput,
  .tm-ebIntroBodyInput,
  .tm-ebIntroLeadInput,
  .tm-ebWriterSurface {
    font-size: clamp(15px, 4.2vw, 18px) !important;
  }
}

/* TM_EBOOK_BOOKLIKE_DESKTOP_V1 */
@media (min-width: 1101px) {
  .tm-ebPreviewWrap {
    padding: 32px 28px !important;
    align-items: flex-start;
  }

  .tm-ebPageWrapExport {
    width: min(100%, 620px) !important;
    max-width: 620px !important;
    margin: 0 auto !important;
  }

  .tm-ebPage {
    max-width: 620px !important;
    width: 100% !important;
    min-height: 0 !important;
    padding: 52px 46px 58px !important;
    border-radius: 4px !important;
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.995),
      rgba(252, 252, 250, 0.995)
    ) !important;
    box-shadow:
      0 16px 34px rgba(15, 23, 42, 0.14),
      0 0 0 1px rgba(15, 23, 42, 0.05) !important;
  }

  .tm-ebWriterPage,
  .tm-ebChapter,
  .tm-ebIntro {
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 !important;
  }

  .tm-ebWriterSurface,
  .tm-ebChapterBodyInput,
  .tm-ebIntroBodyInput,
  .tm-ebIntroLeadInput,
  .tm-ebText {
    width: 100% !important;
    max-width: 100% !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
  }
}

/* TM_EBOOK_APPLE_STUDIO_SKIN_V1 */
.tm-eb {
  min-height: 100vh;
  color: #f8fafc;
  background:
    radial-gradient(circle at 20% -10%, rgba(96, 165, 250, 0.22), transparent 34%),
    radial-gradient(circle at 82% 6%, rgba(168, 85, 247, 0.18), transparent 30%),
    linear-gradient(180deg, #080d1a 0%, #0b1020 44%, #070b14 100%) !important;
}

.tm-ebTop {
  position: sticky;
  top: 0;
  z-index: 30;
  margin: 18px auto 0;
  width: min(calc(100% - 32px), 1520px);
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  border-radius: 28px;
  padding: 14px !important;
  background: rgba(10, 16, 32, 0.76) !important;
  backdrop-filter: blur(26px) saturate(1.25);
  -webkit-backdrop-filter: blur(26px) saturate(1.25);
  box-shadow:
    0 24px 80px rgba(0, 0, 0, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.tm-ebTop__left {
  min-width: 280px;
}

.tm-ebTop__right {
  flex: 1 1 auto;
  justify-content: flex-end;
  align-content: flex-start;
  max-height: 108px;
  overflow: auto;
  padding: 4px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.035);
  scrollbar-width: thin;
}

.tm-ebHead {
  gap: 10px !important;
}

.tm-ebBadge {
  background: rgba(255, 255, 255, 0.08) !important;
  color: rgba(226, 232, 240, 0.82);
}

.tm-ebTitle {
  min-width: 0 !important;
  width: min(100%, 360px);
  border-radius: 20px !important;
  border-color: rgba(255, 255, 255, 0.12) !important;
  background: rgba(255, 255, 255, 0.08) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.tm-btn,
.tm-pill {
  border-radius: 999px !important;
}

.tm-btn {
  min-height: 38px;
  border-color: rgba(255, 255, 255, 0.12) !important;
  background: rgba(255, 255, 255, 0.075) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.tm-btn:hover {
  background: rgba(255, 255, 255, 0.13) !important;
  transform: translateY(-1px);
}

.tm-btn--primary {
  background: linear-gradient(135deg, #6366f1, #8b5cf6) !important;
  border-color: rgba(255, 255, 255, 0.18) !important;
  box-shadow: 0 14px 34px rgba(99, 102, 241, 0.3) !important;
}

.tm-btn--danger {
  background: rgba(244, 63, 94, 0.18) !important;
  border-color: rgba(244, 63, 94, 0.28) !important;
}

.tm-ebStudioIntro {
  width: min(calc(100% - 32px), 1520px);
  margin: 16px auto 0 !important;
  border-radius: 32px !important;
  padding: 22px !important;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.055)),
    radial-gradient(circle at 12% 0%, rgba(96, 165, 250, 0.2), transparent 36%) !important;
  backdrop-filter: blur(24px) saturate(1.2);
  -webkit-backdrop-filter: blur(24px) saturate(1.2);
  box-shadow:
    0 24px 80px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.tm-ebStudioIntro h2 {
  max-width: 720px;
}

.tm-ebStudioTpl {
  border-radius: 24px !important;
  background: rgba(8, 13, 26, 0.55) !important;
  min-height: 132px !important;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease;
}

.tm-ebShell {
  width: min(calc(100% - 32px), 1520px);
  margin: 16px auto 42px;
  padding: 0 !important;
  grid-template-columns: minmax(260px, 320px) minmax(0, 1fr) minmax(280px, 340px) !important;
  gap: 18px !important;
  align-items: start;
}

.tm-ebSide,
.tm-ebRight {
  position: sticky;
  top: 158px;
  max-height: calc(100vh - 178px);
  overflow: auto;
  padding: 2px;
  scrollbar-width: thin;
}

.tm-card {
  border-radius: 26px !important;
  padding: 16px !important;
  border-color: rgba(255, 255, 255, 0.1) !important;
  background: rgba(255, 255, 255, 0.065) !important;
  backdrop-filter: blur(18px) saturate(1.18);
  -webkit-backdrop-filter: blur(18px) saturate(1.18);
  box-shadow:
    0 18px 54px rgba(0, 0, 0, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.07);
}

.tm-card__title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: rgba(248, 250, 252, 0.95);
  letter-spacing: -0.02em;
}

.tm-field input,
.tm-field textarea,
.tm-field select {
  border-radius: 18px !important;
  background: rgba(5, 10, 24, 0.42) !important;
  border-color: rgba(255, 255, 255, 0.1) !important;
}

.tm-ebStage {
  gap: 16px !important;
}

.tm-ebStage__toolbar {
  position: sticky;
  top: 158px;
  z-index: 15;
  padding: 10px;
  border-radius: 24px;
  background: rgba(10, 16, 32, 0.66);
  backdrop-filter: blur(18px) saturate(1.2);
  -webkit-backdrop-filter: blur(18px) saturate(1.2);
  box-shadow:
    0 14px 40px rgba(0, 0, 0, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.tm-ebPreviewWrap {
  border-radius: 34px;
  background:
    radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.14), transparent 34%),
    rgba(255, 255, 255, 0.055);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow:
    0 28px 90px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.07);
}

.tm-ebPage {
  border-radius: 26px !important;
}

.tm-pageItem,
.tm-sideCard {
  border-radius: 20px !important;
  background: rgba(8, 13, 26, 0.36) !important;
}

.tm-pageItem.is-active,
.tm-sideCard.is-active {
  background: rgba(99, 102, 241, 0.18) !important;
  border-color: rgba(129, 140, 248, 0.55) !important;
  box-shadow: 0 14px 34px rgba(79, 70, 229, 0.16);
}

@media (max-width: 1100px) {
  .tm-ebTop {
    width: min(calc(100% - 20px), 900px);
    border-radius: 24px;
  }

  .tm-ebTop__right {
    justify-content: flex-start;
    max-height: 160px;
  }

  .tm-ebStudioIntro,
  .tm-ebShell {
    width: min(calc(100% - 20px), 900px);
  }

  .tm-ebShell {
    grid-template-columns: 1fr !important;
  }

  .tm-ebSide,
  .tm-ebRight,
  .tm-ebStage__toolbar {
    position: static;
    max-height: none;
  }

  .tm-ebSide,
  .tm-ebRight {
    grid-template-columns: 1fr 1fr !important;
  }
}

@media (max-width: 720px) {
  .tm-ebTop {
    margin-top: 10px;
    padding: 12px !important;
    width: calc(100% - 16px);
  }

  .tm-ebTop__right {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    max-height: 216px;
  }

  .tm-ebTop__right .tm-btn {
    width: 100%;
    justify-content: center;
    padding: 9px 10px;
    font-size: 11px;
  }

  .tm-ebTitle {
    width: 100%;
    font-size: 18px !important;
  }

  .tm-ebStudioIntro,
  .tm-ebShell {
    width: calc(100% - 16px);
  }

  .tm-ebStudioIntro {
    border-radius: 24px !important;
  }

  .tm-ebStudioIntro__templates {
    grid-template-columns: 1fr !important;
  }

  .tm-ebSide,
  .tm-ebRight {
    grid-template-columns: 1fr !important;
  }

  .tm-card {
    border-radius: 22px !important;
  }

  .tm-ebPreviewWrap {
    border-radius: 24px;
  }
}


/* TM_EBOOK_ADD_BLOCK_PICKER_APPLE_V1 */
.tm-ebAddPagePanel {
  margin-top: 14px;
  padding: 14px;
  border-radius: 24px;
  border: 1px solid rgba(255,255,255,.10);
  background:
    radial-gradient(circle at 0% 0%, rgba(96,165,250,.16), transparent 35%),
    rgba(255,255,255,.055);
}

.tm-ebAddPagePanel__title {
  font-size: 12px !important;
  font-weight: 950 !important;
  letter-spacing: .12em;
  text-transform: uppercase;
  color: rgba(226,232,240,.76) !important;
  margin-bottom: 12px !important;
}

.tm-ebAddPageGrid {
  display: grid !important;
  grid-template-columns: 1fr !important;
  gap: 8px !important;
  max-height: 360px;
  overflow: auto;
  padding-right: 4px;
}

.tm-ebAddPageCard {
  border-radius: 18px !important;
  padding: 12px 13px !important;
  background: rgba(8,13,26,.42) !important;
  border-color: rgba(255,255,255,.09) !important;
  display: grid;
  gap: 4px;
}

.tm-ebAddPageCard:hover {
  background: rgba(99,102,241,.16) !important;
  border-color: rgba(129,140,248,.45) !important;
}

.tm-ebAddPageCard strong {
  font-size: 13px !important;
  letter-spacing: -.01em;
}

.tm-ebAddPageCard span {
  font-size: 11px !important;
  color: rgba(226,232,240,.66);
}

.tm-inlineActions {
  display: grid !important;
  grid-template-columns: 1fr 1fr;
}

.tm-inlineActions .tm-btn {
  min-width: 0;
  padding-left: 10px !important;
  padding-right: 10px !important;
}

@media (max-width: 1100px) {
  .tm-ebAddPageGrid {
    max-height: 280px;
  }
}

@media (max-width: 720px) {
  .tm-inlineActions {
    grid-template-columns: 1fr !important;
  }

  .tm-ebAddPageGrid {
    max-height: none;
  }
}


/* TM_EBOOK_MOBILE_TABLET_STUDIO_FIX_V1 */
@media (max-width: 1100px) {
  .tm-ebTop {
    position: static !important;
    display: grid !important;
    gap: 12px !important;
    width: min(calc(100% - 20px), 900px) !important;
    margin: 10px auto 0 !important;
    padding: 12px !important;
    border-radius: 24px !important;
  }

  .tm-ebTop__left {
    min-width: 0 !important;
    width: 100% !important;
  }

  .tm-ebHead {
    width: 100% !important;
  }

  .tm-ebTitle {
    min-width: 0 !important;
    max-width: none !important;
    width: 100% !important;
    font-size: 18px !important;
    border-radius: 18px !important;
  }

  .tm-ebMeta {
    display: flex !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    padding-bottom: 2px !important;
  }

  .tm-ebTop__right--compact {
    display: flex !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    justify-content: flex-start !important;
    max-height: none !important;
    padding-bottom: 4px !important;
    gap: 8px !important;
  }

  .tm-ebTop__right--compact .tm-btn {
    flex: 0 0 auto !important;
    white-space: nowrap !important;
    min-height: 38px !important;
    padding: 9px 12px !important;
    font-size: 12px !important;
    border-radius: 999px !important;
  }

  .tm-ebAutosave {
    width: 100% !important;
    text-align: left !important;
    font-size: 11px !important;
    opacity: .72 !important;
  }

  .tm-ebStudioIntro {
    width: min(calc(100% - 20px), 900px) !important;
    margin: 10px auto 0 !important;
    padding: 14px !important;
    border-radius: 24px !important;
  }

  .tm-ebStudioIntro__templates {
    display: flex !important;
    grid-template-columns: none !important;
    overflow-x: auto !important;
    gap: 10px !important;
    padding-bottom: 4px !important;
  }

  .tm-ebStudioTpl {
    flex: 0 0 min(280px, 82vw) !important;
  }

  .tm-ebShell {
    width: min(calc(100% - 20px), 900px) !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 12px !important;
    margin: 12px auto 28px !important;
  }

  .tm-ebStage {
    order: 1 !important;
    width: 100% !important;
  }

  .tm-ebSide {
    order: 2 !important;
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 12px !important;
    position: static !important;
    max-height: none !important;
    overflow: visible !important;
  }

  .tm-ebRight {
    order: 3 !important;
    display: grid !important;
    grid-template-columns: 1fr !important;
    gap: 12px !important;
    position: static !important;
    max-height: none !important;
    overflow: visible !important;
  }

  .tm-ebStage__toolbar {
    position: static !important;
    overflow-x: auto !important;
    flex-wrap: nowrap !important;
  }

  .tm-ebPreviewWrap {
    padding: 10px !important;
    overflow: visible !important;
    border-radius: 24px !important;
  }

  .tm-ebPageWrapExport {
    width: 100% !important;
    max-width: 100% !important;
  }

  .tm-ebPage {
    width: 100% !important;
    max-width: 100% !important;
    min-height: 0 !important;
    padding: 34px 28px 46px !important;
    border-radius: 22px !important;
  }
}

@media (max-width: 720px) {
  .tm-ebTop,
  .tm-ebStudioIntro,
  .tm-ebShell {
    width: calc(100% - 14px) !important;
  }

  .tm-ebTop__right--compact {
    display: flex !important;
    grid-template-columns: none !important;
  }

  .tm-ebTop__right--compact .tm-btn {
    width: auto !important;
    font-size: 11px !important;
    padding: 8px 10px !important;
  }

  .tm-ebStudioIntro h2 {
    font-size: 22px !important;
  }

  .tm-ebStudioIntro p {
    font-size: 13px !important;
  }

  .tm-ebSide {
    grid-template-columns: 1fr !important;
  }

  .tm-ebPage {
    padding: 26px 18px 38px !important;
    border-radius: 18px !important;
  }

  .tm-card {
    border-radius: 20px !important;
    padding: 12px !important;
  }
}


/* TM_EBOOK_MOBILE_COMMAND_MENU_V1_CSS */
.tm-ebMobileCommand {
  display: none;
}

@media (max-width: 1100px) {
  .tm-ebMobileCommand {
    position: sticky;
    top: 8px;
    z-index: 40;
    width: min(calc(100% - 20px), 900px);
    margin: 10px auto 0;
    padding: 8px;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    border-radius: 24px;
    border: 1px solid rgba(255,255,255,.12);
    background: rgba(8,13,26,.76);
    backdrop-filter: blur(24px) saturate(160%);
    -webkit-backdrop-filter: blur(24px) saturate(160%);
    box-shadow: 0 18px 54px rgba(0,0,0,.32), inset 0 1px 0 rgba(255,255,255,.08);
  }

  .tm-ebMobileCommand__btn {
    min-width: 0;
    border: 1px solid rgba(255,255,255,.08);
    border-radius: 18px;
    padding: 10px 8px;
    display: grid;
    justify-items: center;
    gap: 4px;
    background: rgba(255,255,255,.045);
    color: rgba(248,250,252,.74);
    font: inherit;
    cursor: pointer;
  }

  .tm-ebMobileCommand__btn span {
    font-size: 17px;
    line-height: 1;
  }

  .tm-ebMobileCommand__btn strong {
    font-size: 11px;
    line-height: 1.1;
    font-weight: 950;
  }

  .tm-ebMobileCommand__btn.is-active {
    color: #fff;
    border-color: rgba(129,140,248,.46);
    background: radial-gradient(circle at 50% 0%, rgba(129,140,248,.30), transparent 70%), rgba(99,102,241,.18);
    box-shadow: 0 10px 26px rgba(79,70,229,.18);
  }

  .tm-eb.is-mobile .tm-ebMobileSection,
  .tm-eb.is-tablet .tm-ebMobileSection {
    display: none !important;
  }

  .tm-eb.is-mobile-preview .tm-ebMobileSection--preview,
  .tm-eb.is-mobile-setup .tm-ebMobileSection--setup,
  .tm-eb.is-mobile-templates .tm-ebMobileSection--templates,
  .tm-eb.is-mobile-page .tm-ebMobileSection--page {
    display: grid !important;
  }

  .tm-eb.is-mobile .tm-ebShell,
  .tm-eb.is-tablet .tm-ebShell {
    display: block !important;
  }

  .tm-eb.is-mobile .tm-ebTop,
  .tm-eb.is-tablet .tm-ebTop {
    position: static !important;
  }

  .tm-eb.is-mobile .tm-ebSide,
  .tm-eb.is-mobile .tm-ebRight,
  .tm-eb.is-tablet .tm-ebSide,
  .tm-eb.is-tablet .tm-ebRight {
    grid-template-columns: 1fr !important;
  }
}

@media (max-width: 720px) {
  .tm-ebMobileCommand {
    width: calc(100% - 16px);
    gap: 6px;
    padding: 7px;
    border-radius: 22px;
  }

  .tm-ebMobileCommand__btn {
    border-radius: 16px;
    padding: 9px 5px;
  }

  .tm-ebMobileCommand__btn strong {
    font-size: 10px;
  }

  .tm-ebStudioIntro__copy p {
    display: none;
  }
}


/* TM_EBOOK_MOBILE_BOOK_ACCORDION_V2 */
@media (max-width: 1100px) {
  .tm-eb.is-mobile-setup .tm-ebSide,
  .tm-eb.is-tablet.is-mobile-setup .tm-ebSide {
    display: grid !important;
    grid-template-columns: 1fr !important;
    gap: 10px !important;
  }

  .tm-eb.is-mobile-setup .tm-ebSide > .tm-card,
  .tm-eb.is-tablet.is-mobile-setup .tm-ebSide > .tm-card {
    max-height: 58px !important;
    overflow: hidden !important;
    padding: 14px 14px 12px !important;
    border-radius: 22px !important;
    transition: max-height .22s ease, background .18s ease, border-color .18s ease, box-shadow .18s ease !important;
  }

  .tm-eb.is-mobile-setup .tm-ebSide > .tm-card:focus-within,
  .tm-eb.is-tablet.is-mobile-setup .tm-ebSide > .tm-card:focus-within {
    max-height: 1200px !important;
    overflow: visible !important;
    border-color: rgba(129,140,248,.48) !important;
    background: rgba(15,23,42,.76) !important;
    box-shadow: 0 18px 54px rgba(0,0,0,.28) !important;
  }

  .tm-eb.is-mobile-setup .tm-ebSide > .tm-card > .tm-card__title,
  .tm-eb.is-tablet.is-mobile-setup .tm-ebSide > .tm-card > .tm-card__title {
    min-height: 30px !important;
    margin-bottom: 18px !important;
    cursor: pointer !important;
  }

  .tm-eb.is-mobile-setup .tm-ebSide > .tm-card > .tm-card__title::after,
  .tm-eb.is-tablet.is-mobile-setup .tm-ebSide > .tm-card > .tm-card__title::after {
    content: "Otevřít";
    font-size: 11px;
    font-weight: 950;
    letter-spacing: .04em;
    text-transform: uppercase;
    color: rgba(199,210,254,.92);
    border: 1px solid rgba(129,140,248,.28);
    background: rgba(99,102,241,.14);
    border-radius: 999px;
    padding: 6px 9px;
  }

  .tm-eb.is-mobile-setup .tm-ebSide > .tm-card:focus-within > .tm-card__title::after,
  .tm-eb.is-tablet.is-mobile-setup .tm-ebSide > .tm-card:focus-within > .tm-card__title::after {
    content: "Aktivní";
    color: #fff;
    background: rgba(99,102,241,.28);
  }

  .tm-eb.is-mobile-setup .tm-ebSide > .tm-card:first-child,
  .tm-eb.is-tablet.is-mobile-setup .tm-ebSide > .tm-card:first-child {
    max-height: 520px !important;
  }
}

@media (max-width: 720px) {
  .tm-eb.is-mobile-setup .tm-ebSide > .tm-card,
  .tm-eb.is-tablet.is-mobile-setup .tm-ebSide > .tm-card {
    max-height: 54px !important;
    padding: 12px !important;
  }

  .tm-eb.is-mobile-setup .tm-ebSide > .tm-card:first-child,
  .tm-eb.is-tablet.is-mobile-setup .tm-ebSide > .tm-card:first-child {
    max-height: 520px !important;
  }
}



/* TM_EBOOK_FREE_EBOOK_SOURCES_V1_CSS */
.tm-ebFreeSources {
  width: min(calc(100% - 32px), 1520px);
  margin: 16px auto 0;
  padding: 18px;
  border-radius: 30px;
  border: 1px solid rgba(255,255,255,.10);
  background:
    radial-gradient(circle at 10% 0%, rgba(34,197,94,.16), transparent 32%),
    radial-gradient(circle at 92% 18%, rgba(99,102,241,.18), transparent 36%),
    rgba(255,255,255,.055);
  box-shadow: 0 22px 70px rgba(0,0,0,.24), inset 0 1px 0 rgba(255,255,255,.08);
  display: grid;
  grid-template-columns: minmax(260px, 420px) minmax(0, 1fr);
  gap: 16px;
  align-items: stretch;
}

.tm-ebFreeSources__copy {
  display: grid;
  gap: 8px;
  align-content: center;
}

.tm-ebFreeSources__badge {
  width: fit-content;
  border-radius: 999px;
  padding: 7px 11px;
  background: rgba(34,197,94,.14);
  border: 1px solid rgba(34,197,94,.24);
  color: #bbf7d0;
  font-size: 11px;
  font-weight: 950;
  letter-spacing: .12em;
  text-transform: uppercase;
}

.tm-ebFreeSources h2 {
  margin: 0;
  max-width: 620px;
  font-size: clamp(22px, 2.4vw, 32px);
  line-height: 1.04;
  letter-spacing: -.04em;
}

.tm-ebFreeSources p {
  margin: 0;
  max-width: 640px;
  color: rgba(226,232,240,.78);
  line-height: 1.58;
}

.tm-ebFreeSources__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.tm-ebFreeSourceCard {
  min-height: 118px;
  display: grid;
  align-content: start;
  gap: 7px;
  padding: 14px;
  border-radius: 22px;
  text-decoration: none;
  color: #f8fafc;
  border: 1px solid rgba(255,255,255,.10);
  background: rgba(8,13,26,.42);
  transition: transform .16s ease, border-color .16s ease, background .16s ease;
}

.tm-ebFreeSourceCard:hover {
  transform: translateY(-2px);
  border-color: rgba(129,140,248,.46);
  background: rgba(99,102,241,.15);
}

.tm-ebFreeSourceCard span {
  font-size: 22px;
}

.tm-ebFreeSourceCard strong {
  font-size: 14px;
  line-height: 1.15;
}

.tm-ebFreeSourceCard small {
  color: rgba(226,232,240,.68);
  line-height: 1.35;
}

@media (max-width: 1100px) {
  .tm-ebFreeSources {
    width: min(calc(100% - 20px), 900px);
    grid-template-columns: 1fr;
    padding: 14px;
    border-radius: 24px;
  }

  .tm-ebFreeSources__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .tm-ebFreeSources {
    width: calc(100% - 14px);
    margin-top: 10px;
    padding: 12px;
  }

  .tm-ebFreeSources p {
    display: none;
  }

  .tm-ebFreeSources__grid {
    grid-template-columns: 1fr;
  }

  .tm-ebFreeSourceCard {
    min-height: 86px;
    border-radius: 18px;
  }
}


/* TM_EBOOK_STAGE_VISIBLE_UPLOAD_V1_CSS */
.tm-ebStageUploadBtn {
  flex: 0 0 auto !important;
  min-height: 38px !important;
  padding-inline: 14px !important;
  box-shadow: 0 12px 28px rgba(79,70,229,.22);
}

@media (max-width: 1100px) {
  .tm-ebStageUploadBtn {
    order: -1 !important;
    width: 100% !important;
    justify-content: center !important;
    min-height: 46px !important;
    border-radius: 18px !important;
    font-size: 13px !important;
  }
}

/* TM_EBOOK_FILE_IMPORT_UI_V2_CSS */
.tm-btn--import {
  box-shadow: 0 14px 34px rgba(79, 70, 229, 0.22) !important;
}

@media (max-width: 1100px) {
  .tm-btn--import {
    flex: 0 0 auto !important;
    white-space: nowrap !important;
  }
}

</style>
