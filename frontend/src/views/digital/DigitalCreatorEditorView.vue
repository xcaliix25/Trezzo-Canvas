<!-- ~/Desktop/trezzo_marketplace/frontend/src/views/digital/DigitalCreatorEditorView.vue -->
<template>
  <div class="tm-page tm-creator-editor">
    <div class="tm-bg-orbit" aria-hidden="true"></div>
    <div class="tm-bg-grid" aria-hidden="true"></div>

    <!-- TOP BAR -->
    <header class="tm-topbar">
      <div class="tm-topbar__left">
        <!-- MINI logo + Domů -->
        <div class="tm-topbar__brand">
          <button
            type="button"
            class="tm-logoBtn"
            @click="goHome"
            aria-label="Trezzo – Domů"
          >
            <img
              src="/assets/trezzo_logo.png"
              alt="Trezzo"
              class="tm-logo-sm"
            />
          </button>

          <button
            type="button"
            class="tm-btn tm-btn--ghost tm-btn--tiny tm-homeBtn"
            @click="goHome"
          >
            <span aria-hidden="true">🏠</span>
            <span>Domů</span>
          </button>
        </div>

        <!-- HLAVNÍ TITULEK EDITORU -->
        <div class="tm-title">
          <div class="tm-title__badge">CE</div>
          <div class="tm-title__text">
            <div class="tm-title__h">🎛️ Trezzo Creator Editor</div>
            <div class="tm-title__s">
              Profesionální studio pro tvorbu digitálních produktů
              <span class="tm-dot">•</span>
              <span class="tm-pill tm-pill--plan">
                {{ accountTypeLabel }}
              </span>
              <span v-if="isEditMode" class="tm-pill tm-pill--ghost">
                ✏️ Úprava produktu
              </span>
              <span v-else class="tm-pill tm-pill--ghost">
                ⭐ Nový produkt
              </span>
            </div>
          </div>
        </div>

        <!-- TYPE TABS – typ produktu -->
        <div
          class="tm-tabs tm-tabs--types"
          role="tablist"
          aria-label="Typ digitálního produktu"
        >
          <button
            v-for="t in typeOptions"
            :key="t.value"
            class="tm-tab tm-tab--type"
            :class="{ 'is-active': form.type === t.value }"
            type="button"
            @click="selectType(t.value)"
          >
            <span class="tm-tab__label">{{ t.label }}</span>
            <span class="tm-tab__sub">{{ t.desc }}</span>
          </button>
        </div>
      </div>

      <div class="tm-topbar__right">
        <div class="tm-topbar__meta">
          <span class="tm-metaItem">
            <span class="tm-metaItem__label">Stav produktu</span>
            <span class="tm-metaItem__value">
              {{ currentStatusLabel }}
            </span>
          </span>
          <span class="tm-metaItem">
            <span class="tm-metaItem__label">Režim editoru</span>
            <span class="tm-metaItem__value">
              {{ editorModeLabel }}
            </span>
          </span>
          <span v-if="dirty" class="tm-pill tm-pill--warn">
            💾 Neuložené změny
          </span>
        </div>

        <div class="tm-topbar__actions">
          <button
            class="tm-btn tm-btn--ghost tm-btn--tiny"
            type="button"
            @click="goBackToStudio"
          >
            ← Zpět do studia
          </button>
          <button
            class="tm-btn tm-btn--ghost"
            type="button"
            @click="reloadFromServer"
            :disabled="busyAny"
          >
            ↻ Obnovit
          </button>
          <button
            class="tm-btn tm-btn--primary"
            type="button"
            @click="saveDraft"
            :disabled="busySave || !canSave"
          >
            <span v-if="busySave">Ukládám…</span>
            <span v-else>Uložit koncept</span>
          </button>
          <button
            class="tm-btn tm-btn--primary tm-btn--accent"
            type="button"
            @click="saveAndPublish"
            :disabled="busyPublish || !canSave"
          >
            <span v-if="busyPublish">Publikuji…</span>
            <span v-else>Uložit &amp; zveřejnit</span>
          </button>
          <button
            class="tm-btn tm-btn--success"
            type="button"
            @click="goToFinalize"
          >
            🚀 Dokončit projekt
          </button>
        </div>
      </div>
    </header>

    <!-- INFO BAR PRO FREE ÚČET -->
    <div v-if="accountType === 'FREE'" class="tm-alert tm-alert--info">
      <div>
        <div class="tm-alert__title">
          Free účet – plnohodnotná tvorba, omezený prodej
        </div>
        <div class="tm-alert__text">
          Můžeš vytvořit kompletní ebook, kurz, šablonu nebo tabulku. U free
          účtu je omezený počet publikací a prodejů. Pro neomezený prodej a
          rozšířené funkce přejdi na
          <b>PLUS</b> nebo <b>BIZ</b> účet.
        </div>
      </div>
    </div>

    <!-- SHELL -->
    <main class="tm-shell tm-shell--editor">
      <!-- LEFT: NAV / DIAGNOSTIKA / DEBUG -->
      <section class="tm-editorNav">
        <div class="tm-editorNav__title">Diagnostika produktu</div>

        <!-- MINI DIAGNOSTIKA – cockpit -->
        <div class="tm-diagnostic">
          <div class="tm-diagnostic__row">
            <span class="tm-muted">🧩 Základ</span>
            <span
              class="tm-pill tm-pill--tiny"
              :class="
                form.title && form.description
                  ? 'tm-pill--good'
                  : 'tm-pill--ghost'
              "
            >
              {{
                form.title && form.description ? "Připraveno" : "Chybí doplnit"
              }}
            </span>
          </div>
          <div class="tm-diagnostic__row">
            <span class="tm-muted">📚 Obsah</span>
            <span
              class="tm-pill tm-pill--tiny"
              :class="
                chapters.length ||
                blocks.length ||
                lessons.length ||
                table.rows.length
                  ? 'tm-pill--good'
                  : 'tm-pill--ghost'
              "
            >
              {{
                chapters.length ||
                blocks.length ||
                lessons.length ||
                table.rows.length
                  ? "Obsah připraven"
                  : "Zatím prázdné"
              }}
            </span>
          </div>
          <div class="tm-diagnostic__row">
            <span class="tm-muted">📦 Soubor</span>
            <span
              class="tm-pill tm-pill--tiny"
              :class="fileMetaUrl ? 'tm-pill--good' : 'tm-pill--ghost'"
            >
              {{ fileMetaUrl ? "Soubor nastaven" : "Chybí soubor" }}
            </span>
          </div>
          <div class="tm-diagnostic__row">
            <span class="tm-muted">💸 Cena</span>
            <span
              class="tm-pill tm-pill--tiny"
              :class="formAmount >= 0 ? 'tm-pill--good' : 'tm-pill--ghost'"
            >
              {{ getFreeOrPaidLabel }}
            </span>
          </div>
        </div>

        <!-- STEPS – režimy práce -->
        <div class="tm-editorNav__subtitle">Režimy práce</div>
        <ol class="tm-steps">
          <li
            v-for="s in steps"
            :key="s.id"
            class="tm-step"
            :class="{
              'is-active': activeStep === s.id,
              'is-done': stepIndex(s.id) < stepIndex(activeStep),
            }"
          >
            <button type="button" class="tm-step__btn" @click="goToStep(s.id)">
              <span class="tm-step__index">{{ stepIndex(s.id) + 1 }}</span>
              <span class="tm-step__body">
                <span class="tm-step__title">{{ s.title }}</span>
                <span class="tm-step__desc">{{ s.desc }}</span>
              </span>
            </button>
          </li>
        </ol>

        <div class="tm-editorNav__meta">
          <div class="tm-editorMetaRow">
            <span class="tm-muted">ID produktu</span>
            <span class="tm-code tm-code--small">
              {{ productId || "nový" }}
            </span>
          </div>
          <div class="tm-editorMetaRow">
            <span class="tm-muted">Poslední uložení</span>
            <span class="tm-muted">
              {{ lastSyncLabel }}
            </span>
          </div>
        </div>

        <div class="tm-editorNav__debugToggle">
          <label class="tm-toggle">
            <input type="checkbox" v-model="showDebug" />
            <span class="tm-toggle__track">
              <span class="tm-toggle__thumb"></span>
            </span>
            <span class="tm-toggle__label">Rozšířený náhled dat</span>
          </label>
        </div>
      </section>

      <!-- RIGHT: HLAVNÍ “PROGRAM” – PRACOVNÍ PLOCHA -->
      <section class="tm-editorMain">
        <!-- ERRORS -->
        <div v-if="uiError" class="tm-alert tm-alert--error">
          <div>
            <div class="tm-alert__title">Něco se nepovedlo</div>
            <div class="tm-alert__text">
              {{ uiError }}
            </div>
          </div>
          <button class="tm-alert__btn" type="button" @click="uiError = ''">
            Zavřít
          </button>
        </div>

        <!-- HLAVIČKA PRODUKTU – shrinknutý přehled -->
        <section class="tm-card tm-panel tm-panel--summary">
          <div class="tm-panel__body">
            <div class="tm-summary__main">
              <div class="tm-summary__label">Aktuální produkt</div>
              <div class="tm-summary__title">
                {{ form.title || "Bez názvu – začni vyplněním názvu" }}
              </div>
              <div class="tm-summary__sub">
                {{
                  form.subtitle ||
                  "Doplň krátký podtitulek, který produkt prodá na první pohled."
                }}
              </div>
              <div class="tm-summary__chips">
                <span class="tm-pill tm-pill--ghost">
                  {{ typeLabelFor(form.type) }}
                </span>
                <span class="tm-pill tm-pill--ghost">
                  {{ formatMoney(formAmount, formCurrency) }}
                </span>
                <span class="tm-pill tm-pill--ghost">
                  {{ currentStatusLabel }}
                </span>
                <span class="tm-pill tm-pill--ghost">
                  {{ editorModeLabel }}
                </span>
              </div>
            </div>
            <div class="tm-summary__side">
              <div class="tm-summary__hint">
                <div class="tm-summary__hintTitle">Doporučený postup</div>
                <ol>
                  <li>
                    Vyplň <b>Základní informace</b> (název, popis, cílovka).
                  </li>
                  <li>
                    V režimu <b>Obsah</b> postav strukturu (kapitoly, bloky,
                    tabulky nebo lekce).
                  </li>
                  <li>Přidej <b>soubor</b>, který zákazník získá.</li>
                  <li>
                    Nastav <b>cenu a stav</b> a produkt ulož &amp; zveřejni.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        <!-- STEP 0: LAUNCHER – způsob tvorby -->
        <section
          v-if="activeStep === 'launcher'"
          class="tm-card tm-panel tm-panel--step"
        >
          <div class="tm-panel__header">
            <div class="tm-panel__title">0️⃣ Způsob tvorby produktu</div>
            <div class="tm-panel__sub">
              Vyber, <b>jakým stylem chceš produkt stavět</b>. Podle toho ti
              editor připraví vhodné rozložení obsahu.
            </div>
          </div>

          <div class="tm-panel__body">
            <div class="tm-launcherGrid">
              <!-- E-book / PDF studio -->
              <button
                type="button"
                class="tm-launchTile"
                @click="
                  selectType('ebook');
                  form.editorMode = 'DOC';
                  goToStep('basic');
                "
              >
                <div class="tm-launchTile__icon">📘</div>
                <div class="tm-launchTile__body">
                  <div class="tm-launchTile__title">E-book / PDF studio</div>
                  <div class="tm-launchTile__sub">
                    Kapitoly, texty, workbooky. Ideální pro průvodce, návody a
                    PDF sety.
                  </div>
                  <div class="tm-launchTile__meta">
                    <span class="tm-pill tm-pill--ghost">Režim: Dokument</span>
                    <span class="tm-pill tm-pill--ghost"
                      >Struktura kapitol</span
                    >
                  </div>
                </div>
              </button>

              <!-- Systém / Notion workspace -->
              <button
                type="button"
                class="tm-launchTile"
                @click="
                  selectType('system');
                  form.editorMode = 'BLOCKS';
                  goToStep('basic');
                "
              >
                <div class="tm-launchTile__icon">🧠</div>
                <div class="tm-launchTile__body">
                  <div class="tm-launchTile__title">
                    Systém / Notion workspace
                  </div>
                  <div class="tm-launchTile__sub">
                    Bloky, checklisty, kanban boardy. Pro šablony, CRM, procesy
                    a organizéry.
                  </div>
                  <div class="tm-launchTile__meta">
                    <span class="tm-pill tm-pill--ghost">Režim: Bloky</span>
                    <span class="tm-pill tm-pill--ghost"
                      >Checklisty &amp; boardy</span
                    >
                  </div>
                </div>
              </button>

              <!-- Video kurz / lekce -->
              <button
                type="button"
                class="tm-launchTile"
                @click="
                  selectType('video');
                  form.editorMode = 'VIDEO';
                  goToStep('basic');
                "
              >
                <div class="tm-launchTile__icon">🎥</div>
                <div class="tm-launchTile__body">
                  <div class="tm-launchTile__title">Video kurz / lekce</div>
                  <div class="tm-launchTile__sub">
                    Moduly, lekce, URL videí a úkoly. Ideální pro online kurzy a
                    programy.
                  </div>
                  <div class="tm-launchTile__meta">
                    <span class="tm-pill tm-pill--ghost">Režim: Video</span>
                    <span class="tm-pill tm-pill--ghost"
                      >Strukturované lekce</span
                    >
                  </div>
                </div>
              </button>
            </div>
          </div>
        </section>

        <!-- STEP 1: BASIC – CREATOR TABLET WORKSPACE -->
        <section
          v-if="activeStep === 'basic'"
          class="tm-card tm-panel tm-panel--step tm-panel--tablet"
        >
          <div class="tm-panel__header">
            <div class="tm-panel__title">
              1️⃣ Creator tablet – základ produktu
            </div>
            <div class="tm-panel__sub">
              Ne jen formulář, ale plnohodnotný workspace – vlevo nástroje,
              uprostřed náhled, vpravo panel vlastností. Všechno, co nastavíš,
              se propsíše do reálného produktu.
            </div>
          </div>

          <div class="tm-panel__body tm-panel__body--tablet">
            <div class="tm-tabletFrame">
              <div class="tm-tabletBezel">
                <!-- Status bar jako reálný tablet -->
                <div class="tm-tabletStatusBar">
                  <div class="tm-tabletStatusLeft">
                    <span class="tm-dot tm-dot--green"></span>
                    <span class="tm-status-text">Trezzo Creator OS</span>
                  </div>
                  <div class="tm-tabletStatusCenter">
                    <span class="tm-status-text">
                      {{ form.title || "Nový digitální produkt" }}
                    </span>
                  </div>
                  <div class="tm-tabletStatusRight">
                    <span class="tm-status-text tm-status-time">
                      {{
                        new Date().toLocaleTimeString("cs-CZ", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      }}
                    </span>
                    <span class="tm-battery">
                      <span class="tm-battery-body">
                        <span class="tm-battery-fill"></span>
                      </span>
                      <span class="tm-battery-tip"></span>
                    </span>
                  </div>
                </div>

                <!-- Vnitřek tabletu = 3 sloupce -->
                <div class="tm-tabletInner">
                  <!-- LEVÝ DOCK – nástroje -->
                  <aside class="tm-tabletNav">
                    <button
                      type="button"
                      class="tm-navItem"
                      :class="{ 'is-active': basicTabletTab === 'overview' }"
                      @click="basicTabletTab = 'overview'"
                    >
                      <span class="tm-navIcon">🧩</span>
                      <span class="tm-navText">
                        <span class="tm-navTitle">Přehled</span>
                        <span class="tm-navSub">Název, typ, status</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      class="tm-navItem"
                      :class="{ 'is-active': basicTabletTab === 'audience' }"
                      @click="basicTabletTab = 'audience'"
                    >
                      <span class="tm-navIcon">🎯</span>
                      <span class="tm-navText">
                        <span class="tm-navTitle">Cílovka</span>
                        <span class="tm-navSub">Pro koho a jak dlouho</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      class="tm-navItem"
                      :class="{ 'is-active': basicTabletTab === 'meta' }"
                      @click="basicTabletTab = 'meta'"
                    >
                      <span class="tm-navIcon">🏷</span>
                      <span class="tm-navText">
                        <span class="tm-navTitle">Meta / Tagy</span>
                        <span class="tm-navSub"
                          >Kategorie, tagy, interní poznámky</span
                        >
                      </span>
                    </button>
                  </aside>

                  <!-- CANVAS – živý náhled produktu -->
                  <section class="tm-tabletCanvas">
                    <div class="tm-canvasChrome">
                      <div class="tm-canvasTabs">
                        <button class="tm-canvasTab is-active" type="button">
                          Náhled karty
                        </button>
                        <button class="tm-canvasTab" type="button">
                          Detail produktu
                        </button>
                      </div>
                      <div class="tm-canvasToolbar">
                        <span class="tm-pill tm-pill--tiny">
                          {{ typeLabelFor(form.type) }}
                        </span>
                        <span class="tm-pill tm-pill--tiny">
                          {{ formatMoney(formAmount, formCurrency) }}
                        </span>
                        <span class="tm-pill tm-pill--tiny">
                          {{ currentStatusLabel }}
                        </span>
                      </div>
                    </div>

                    <div class="tm-canvasBody">
                      <div class="tm-canvasCard">
                        <div class="tm-canvasBadge">
                          {{
                            form.language === "cs"
                              ? "CZ"
                              : form.language?.toUpperCase() || "LANG"
                          }}
                        </div>
                        <div class="tm-canvasTitle">
                          {{
                            form.title || "Bez názvu – pojmenuj svůj produkt"
                          }}
                        </div>
                        <div class="tm-canvasSubtitle">
                          {{
                            form.subtitle ||
                            "Doplň podtitulek, který prodá na první pohled."
                          }}
                        </div>
                        <div class="tm-canvasMeta">
                          <span class="tm-pill tm-pill--ghost">
                            {{ getFreeOrPaidLabel }}
                          </span>
                          <span class="tm-pill tm-pill--ghost">
                            {{
                              form.visibility === "public"
                                ? "Veřejný"
                                : form.visibility === "private"
                                  ? "Soukromý"
                                  : "Na odkaz"
                            }}
                          </span>
                          <span class="tm-pill tm-pill--ghost">
                            {{ accountTypeLabel }}
                          </span>
                        </div>
                        <div class="tm-canvasDesc">
                          {{
                            form.description ||
                            "Zatím žádný popis – napiš, jak produkt pomůže a co přesně doručí."
                          }}
                        </div>
                        <div class="tm-canvasTags">
                          <span
                            v-for="tag in normalizedTags"
                            :key="tag"
                            class="tm-pill tm-pill--tag"
                          >
                            #{{ tag }}
                          </span>
                          <span
                            v-if="normalizedTags.length === 0"
                            class="tm-muted"
                          >
                            Žádné tagy – doplň je v sekci Meta / Tagy.
                          </span>
                        </div>
                      </div>
                    </div>
                  </section>

                  <!-- INSPECTOR – reálné ovládání -->
                  <aside class="tm-tabletInspector">
                    <!-- PANEL: Přehled -->
                    <div
                      v-if="basicTabletTab === 'overview'"
                      class="tm-inspectorPanel"
                    >
                      <div class="tm-inspectorTitle">Základ produktu</div>
                      <div class="tm-inspectorGrid">
                        <div class="tm-field">
                          <label class="tm-label">Název produktu</label>
                          <input
                            v-model="form.title"
                            class="tm-input"
                            type="text"
                            placeholder="Např. Kompletní průvodce digitálními produkty"
                            @input="markDirty"
                          />
                        </div>

                        <div class="tm-field">
                          <label class="tm-label">Krátký podtitulek</label>
                          <input
                            v-model="form.subtitle"
                            class="tm-input"
                            type="text"
                            placeholder="Jednoduchý systém, jak tvořit a prodávat digitální produkty"
                            @input="markDirty"
                          />
                        </div>

                        <div class="tm-field">
                          <label class="tm-label"
                            >Adresa (slug, volitelné)</label
                          >
                          <input
                            v-model="form.slug"
                            class="tm-input"
                            type="text"
                            placeholder="např. kompletni-pruvodce-digitalnimi-produkty"
                            @input="markDirty"
                          />
                          <div class="tm-hint">
                            Když necháš prázdné, adresa se může vytvořit
                            automaticky podle názvu.
                          </div>
                        </div>

                        <div class="tm-field">
                          <label class="tm-label">Jazyk produktu</label>
                          <select
                            v-model="form.language"
                            class="tm-select"
                            @change="markDirty"
                          >
                            <option value="cs">Čeština</option>
                            <option value="sk">Slovenština</option>
                            <option value="en">Angličtina</option>
                            <option value="de">Němčina</option>
                            <option value="other">Jiný</option>
                          </select>
                        </div>

                        <div class="tm-field tm-field--full">
                          <label class="tm-label">Popis</label>
                          <textarea
                            v-model="form.description"
                            class="tm-textarea"
                            rows="4"
                            placeholder="Stručně popiš, co uživatel získá, jak mu produkt pomůže a pro koho je určený."
                            @input="markDirty"
                          ></textarea>
                        </div>

                        <div class="tm-field">
                          <label class="tm-label">Viditelnost</label>
                          <select
                            v-model="form.visibility"
                            class="tm-select"
                            @change="markDirty"
                          >
                            <option value="public">Veřejný</option>
                            <option value="unlisted">Na odkaz</option>
                            <option value="private">Soukromý</option>
                          </select>
                          <div class="tm-hint">
                            Veřejný – katalog, Na odkaz – jen URL, Soukromý –
                            jen pro tebe / klienty.
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- PANEL: Cílovka -->
                    <div
                      v-else-if="basicTabletTab === 'audience'"
                      class="tm-inspectorPanel"
                    >
                      <div class="tm-inspectorTitle">
                        Cílová skupina &amp; obtížnost
                      </div>
                      <div class="tm-inspectorGrid">
                        <div class="tm-field tm-field--full">
                          <label class="tm-label">Cílová skupina</label>
                          <input
                            v-model="form.targetAudience"
                            class="tm-input"
                            type="text"
                            placeholder="začínající podnikatelé, freelance, trenéři..."
                            @input="markDirty"
                          />
                        </div>

                        <div class="tm-field">
                          <label class="tm-label">Úroveň</label>
                          <select
                            v-model="form.difficulty"
                            class="tm-select"
                            @change="markDirty"
                          >
                            <option value="beginner">Začátečník</option>
                            <option value="intermediate">
                              Středně pokročilý
                            </option>
                            <option value="advanced">Pokročilý</option>
                            <option value="all">Pro všechny úrovně</option>
                          </select>
                        </div>

                        <div class="tm-field">
                          <label class="tm-label">Odhadovaná délka</label>
                          <input
                            v-model="form.estimatedTime"
                            class="tm-input"
                            type="text"
                            placeholder="např. 90 min videí / 14 dní programu"
                            @input="markDirty"
                          />
                        </div>
                      </div>
                    </div>

                    <!-- PANEL: Meta / Tagy -->
                    <div
                      v-else-if="basicTabletTab === 'meta'"
                      class="tm-inspectorPanel"
                    >
                      <div class="tm-inspectorTitle">Meta informace</div>
                      <div class="tm-inspectorGrid">
                        <div class="tm-field tm-field--full">
                          <label class="tm-label">Kategorie</label>
                          <input
                            v-model="categoriesText"
                            class="tm-input"
                            type="text"
                            placeholder="např. business, finance, šablony, produktivita"
                            @input="markDirty"
                          />
                          <div class="tm-hint">
                            Kategorie odděluj čárkou. Pomůžou s tříděním na
                            marketplace.
                          </div>
                        </div>

                        <div class="tm-field tm-field--full">
                          <label class="tm-label">Tagy</label>
                          <input
                            v-model="tagsText"
                            class="tm-input"
                            type="text"
                            placeholder="ebook, premium, 2025, začátečníci..."
                            @input="markDirty"
                          />
                          <div class="tm-hint">
                            Tagy usnadňují vyhledávání a doporučování podobných
                            produktů.
                          </div>
                        </div>

                        <div class="tm-field tm-field--full">
                          <label class="tm-label"
                            >Interní poznámka (jen pro tebe)</label
                          >
                          <textarea
                            v-model="form.internalNote"
                            class="tm-textarea"
                            rows="3"
                            placeholder="Např. verze 1.0, funnel, A/B varianta..."
                            @input="markDirty"
                          ></textarea>
                        </div>
                      </div>
                    </div>
                  </aside>
                </div>
              </div>

              <!-- home button tabletu -->
              <div class="tm-tabletHomeBtn"></div>
            </div>
          </div>
        </section>

        <!-- STEP 2: CONTENT -->
        <section
          v-if="activeStep === 'content'"
          class="tm-card tm-panel tm-panel--step"
        >
          <div class="tm-panel__header">
            <div class="tm-panel__title">2️⃣ Obsah produktu</div>
            <div class="tm-panel__sub">
              Tady stavíš strukturu a logiku produktu – kapitoly, bloky, tabulky
              nebo video lekce.
            </div>
          </div>

          <div class="tm-panel__body tm-panel__body--content">
            <!-- MODE SWITCH SUMMARY -->
            <div class="tm-modeSummary">
              <div class="tm-modeSummary__left">
                <div class="tm-label">Aktuální režim editoru</div>
                <div class="tm-modeSummary__title">
                  {{ editorModeLabel }}
                </div>
                <div class="tm-modeSummary__desc">
                  {{ editorModeDescription }}
                </div>
              </div>
              <div class="tm-modeSummary__right">
                <label class="tm-label">Režim obsahu</label>
                <select
                  v-model="form.editorMode"
                  class="tm-select"
                  @change="onEditorModeChange"
                >
                  <option value="DOC">Dokument (kapitoly)</option>
                  <option value="BLOCKS">Bloky / Notion styl</option>
                  <option value="TABLE">Tabulka / kalkulačka</option>
                  <option value="SLIDES">Slidy / prezentace</option>
                  <option value="VIDEO">Video / lekce</option>
                </select>
              </div>
            </div>

            <!-- DOC / SLIDES: CHAPTERS -->
            <div
              v-if="form.editorMode === 'DOC' || form.editorMode === 'SLIDES'"
              class="tm-card tm-subpanel"
            >
              <div class="tm-subpanel__header">
                <div>
                  <div class="tm-subpanel__title">📖 Kapitoly / slidy</div>
                  <div class="tm-subpanel__sub">
                    Přehledná struktura pro ebooky, workbooky, prezentace nebo
                    manuály.
                  </div>
                </div>
                <button
                  class="tm-btn tm-btn--tiny tm-btn--primary"
                  type="button"
                  @click="addChapter"
                >
                  + Přidat kapitolu
                </button>
              </div>

              <div v-if="chapters.length === 0" class="tm-empty">
                Začni první kapitolou a postupně doplň obsah.
              </div>

              <div v-for="(ch, idx) in chapters" :key="ch.id" class="tm-block">
                <div class="tm-block__header">
                  <div class="tm-block__title">
                    {{ idx + 1 }}. {{ ch.title || "Bez názvu" }}
                  </div>
                  <div class="tm-block__tags">
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--ghost"
                      type="button"
                      @click="moveChapter(idx, -1)"
                      :disabled="idx === 0"
                    >
                      ↑
                    </button>
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--ghost"
                      type="button"
                      @click="moveChapter(idx, 1)"
                      :disabled="idx === chapters.length - 1"
                    >
                      ↓
                    </button>
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--danger"
                      type="button"
                      @click="removeChapter(idx)"
                    >
                      Smazat
                    </button>
                  </div>
                </div>

                <div class="tm-grid2">
                  <div class="tm-field">
                    <label class="tm-label">Název kapitoly</label>
                    <input
                      v-model="ch.title"
                      class="tm-input"
                      type="text"
                      placeholder="Např. Úvod, Mindset, První kroky…"
                      @input="onChaptersChanged"
                    />
                  </div>
                  <div class="tm-field">
                    <label class="tm-label">Odhadovaná délka</label>
                    <input
                      v-model="ch.estimatedTime"
                      class="tm-input"
                      type="text"
                      placeholder="např. 10 minut čtení"
                      @input="onChaptersChanged"
                    />
                  </div>
                </div>

                <div class="tm-field">
                  <label class="tm-label">Obsah</label>
                  <textarea
                    v-model="ch.body"
                    class="tm-textarea"
                    rows="6"
                    placeholder="Text kapitoly – postup, příklady, shrnutí..."
                    @input="onChaptersChanged"
                  ></textarea>
                </div>
              </div>
            </div>

            <!-- BLOCKS / NOTION STYLE -->
            <div
              v-if="form.editorMode === 'BLOCKS'"
              class="tm-card tm-subpanel"
            >
              <div class="tm-subpanel__header">
                <div>
                  <div class="tm-subpanel__title">🧱 Bloky / systémy</div>
                  <div class="tm-subpanel__sub">
                    Checklisty, boardy, procesy a zvýrazněné bloky – pro
                    šablony, systémy a organizéry.
                  </div>
                </div>
                <div class="tm-subpanel__actions">
                  <select
                    v-model="newBlockType"
                    class="tm-select tm-select--sm"
                  >
                    <option value="text">Text</option>
                    <option value="checklist">Checklist</option>
                    <option value="kanban">Kanban</option>
                    <option value="callout">Callout</option>
                  </select>
                  <button
                    class="tm-btn tm-btn--tiny tm-btn--primary"
                    type="button"
                    @click="addBlock"
                  >
                    + Přidat blok
                  </button>
                </div>
              </div>

              <div v-if="blocks.length === 0" class="tm-empty">
                Zatím nemáš žádné bloky. Vyber typ bloku a přidej první.
              </div>

              <div v-for="(b, idx) in blocks" :key="b.id" class="tm-block">
                <div class="tm-block__header">
                  <div class="tm-block__title">
                    {{ idx + 1 }}. {{ blockLabel(b.type) }}
                  </div>
                  <div class="tm-block__tags">
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--ghost"
                      type="button"
                      @click="moveBlock(idx, -1)"
                      :disabled="idx === 0"
                    >
                      ↑
                    </button>
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--ghost"
                      type="button"
                      @click="moveBlock(idx, 1)"
                      :disabled="idx === blocks.length - 1"
                    >
                      ↓
                    </button>
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--danger"
                      type="button"
                      @click="removeBlock(idx)"
                    >
                      Smazat
                    </button>
                  </div>
                </div>

                <!-- Text block -->
                <template v-if="b.type === 'text'">
                  <div class="tm-field">
                    <label class="tm-label">Nadpis</label>
                    <input
                      v-model="b.title"
                      class="tm-input"
                      type="text"
                      placeholder="Sekce: Úvod, Strategie, Akční kroky…"
                      @input="onBlocksChanged"
                    />
                  </div>
                  <div class="tm-field">
                    <label class="tm-label">Obsah</label>
                    <textarea
                      v-model="b.body"
                      class="tm-textarea"
                      rows="5"
                      placeholder="Textový blok – vysvětlení, postup, příběh nebo tipy."
                      @input="onBlocksChanged"
                    ></textarea>
                  </div>
                </template>

                <!-- Checklist block -->
                <template v-else-if="b.type === 'checklist'">
                  <div class="tm-field">
                    <label class="tm-label">Nadpis checklistu</label>
                    <input
                      v-model="b.title"
                      class="tm-input"
                      type="text"
                      placeholder="např. Checklist před publikací"
                      @input="onBlocksChanged"
                    />
                  </div>

                  <div class="tm-checklist">
                    <div
                      v-for="(item, i2) in b.items"
                      :key="item.id"
                      class="tm-checklist__row"
                    >
                      <input
                        v-model="item.text"
                        class="tm-input"
                        type="text"
                        placeholder="Úkol / krok"
                        @input="onBlocksChanged"
                      />
                      <button
                        class="tm-btn tm-btn--tiny tm-btn--ghost"
                        type="button"
                        @click="removeChecklistItem(b, i2)"
                      >
                        ✕
                      </button>
                    </div>
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--ghost"
                      type="button"
                      @click="addChecklistItem(b)"
                    >
                      + Přidat položku
                    </button>
                  </div>
                </template>

                <!-- Kanban block -->
                <template v-else-if="b.type === 'kanban'">
                  <div class="tm-field">
                    <label class="tm-label">Název boardu</label>
                    <input
                      v-model="b.title"
                      class="tm-input"
                      type="text"
                      placeholder="např. Workflow tvorby produktu"
                      @input="onBlocksChanged"
                    />
                  </div>

                  <div class="tm-kanban">
                    <div
                      v-for="col in b.columns"
                      :key="col.id"
                      class="tm-kanban__col"
                    >
                      <div class="tm-kanban__colHeader">
                        <input
                          v-model="col.title"
                          class="tm-input tm-input--sm"
                          type="text"
                          placeholder="např. To do, V procesu, Hotovo"
                          @input="onBlocksChanged"
                        />
                      </div>
                      <div class="tm-kanban__cards">
                        <div
                          v-for="card in col.cards"
                          :key="card.id"
                          class="tm-kanban__card"
                        >
                          <input
                            v-model="card.text"
                            class="tm-input tm-input--sm"
                            type="text"
                            placeholder="např. Vytvořit obálku, nahrát PDF…"
                            @input="onBlocksChanged"
                          />
                        </div>
                      </div>
                      <button
                        class="tm-btn tm-btn--tiny tm-btn--ghost"
                        type="button"
                        @click="addKanbanCard(col)"
                      >
                        + Karta
                      </button>
                    </div>
                  </div>
                </template>

                <!-- Callout block -->
                <template v-else-if="b.type === 'callout'">
                  <div class="tm-field">
                    <label class="tm-label">Nadpis zvýraznění</label>
                    <input
                      v-model="b.title"
                      class="tm-input"
                      type="text"
                      placeholder="Důležité upozornění, tip, shrnutí..."
                      @input="onBlocksChanged"
                    />
                  </div>
                  <div class="tm-field">
                    <label class="tm-label">Text</label>
                    <textarea
                      v-model="b.body"
                      class="tm-textarea"
                      rows="4"
                      placeholder="Zvýrazni to, co nechceš, aby uživatel přehlédl."
                      @input="onBlocksChanged"
                    ></textarea>
                  </div>
                </template>
              </div>
            </div>

            <!-- TABLE / SHEET -->
            <div v-if="form.editorMode === 'TABLE'" class="tm-card tm-subpanel">
              <div class="tm-subpanel__header">
                <div>
                  <div class="tm-subpanel__title">📊 Tabulka / kalkulačka</div>
                  <div class="tm-subpanel__sub">
                    Ideální pro finanční kalkulačky, plánovače, tréninkové a
                    nutriční tabulky nebo reporty.
                  </div>
                </div>
                <div class="tm-subpanel__actions">
                  <button
                    class="tm-btn tm-btn--tiny tm-btn--ghost"
                    type="button"
                    @click="addTableColumn"
                  >
                    + Sloupec
                  </button>
                  <button
                    class="tm-btn tm-btn--tiny tm-btn--ghost"
                    type="button"
                    @click="addTableRow"
                  >
                    + Řádek
                  </button>
                </div>
              </div>

              <div class="tm-field tm-field--full">
                <label class="tm-label">Název tabulky</label>
                <input
                  v-model="table.title"
                  class="tm-input"
                  type="text"
                  placeholder="např. Plánovač příjmů na 12 měsíců"
                  @input="onTableChanged"
                />
              </div>

              <div class="tm-tablewrap tm-tablewrap--editor">
                <table class="tm-table tm-table--sheet">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th v-for="(col, ci) in table.columns" :key="col.id">
                        <div class="tm-tableHeadCell">
                          <input
                            v-model="col.title"
                            class="tm-input tm-input--sm"
                            type="text"
                            placeholder="Název sloupce"
                            @input="onTableChanged"
                          />
                          <button
                            class="tm-btn tm-btn--tiny tm-btn--ghost"
                            type="button"
                            @click="removeTableColumn(ci)"
                          >
                            ✕
                          </button>
                        </div>
                      </th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, ri) in table.rows" :key="row.id">
                      <td class="tm-tableIndex">{{ ri + 1 }}</td>
                      <td v-for="col in table.columns" :key="col.id">
                        <input
                          v-model="row.values[col.id]"
                          class="tm-input tm-input--sm"
                          type="text"
                          @input="onTableChanged"
                        />
                      </td>
                      <td>
                        <button
                          class="tm-btn tm-btn--tiny tm-btn--ghost"
                          type="button"
                          @click="removeTableRow(ri)"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- VIDEO / LESSONS -->
            <div v-if="form.editorMode === 'VIDEO'" class="tm-card tm-subpanel">
              <div class="tm-subpanel__header">
                <div>
                  <div class="tm-subpanel__title">🎥 Video lekce</div>
                  <div class="tm-subpanel__sub">
                    Postav video kurz – lekce, délka, URL videa a úkoly pro
                    studenta.
                  </div>
                </div>
                <button
                  class="tm-btn tm-btn--tiny tm-btn--primary"
                  type="button"
                  @click="addLesson"
                >
                  + Přidat lekci
                </button>
              </div>

              <div v-if="lessons.length === 0" class="tm-empty">
                Zatím nemáš žádné lekce. Přidej první modul / lekci.
              </div>

              <div v-for="(ls, idx) in lessons" :key="ls.id" class="tm-block">
                <div class="tm-block__header">
                  <div class="tm-block__title">
                    {{ idx + 1 }}. {{ ls.title || "Bez názvu" }}
                  </div>
                  <div class="tm-block__tags">
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--ghost"
                      type="button"
                      @click="moveLesson(idx, -1)"
                      :disabled="idx === 0"
                    >
                      ↑
                    </button>
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--ghost"
                      type="button"
                      @click="moveLesson(idx, 1)"
                      :disabled="idx === lessons.length - 1"
                    >
                      ↓
                    </button>
                    <button
                      class="tm-btn tm-btn--tiny tm-btn--danger"
                      type="button"
                      @click="removeLesson(idx)"
                    >
                      Smazat
                    </button>
                  </div>
                </div>

                <div class="tm-grid2">
                  <div class="tm-field">
                    <label class="tm-label">Název lekce</label>
                    <input
                      v-model="ls.title"
                      class="tm-input"
                      type="text"
                      placeholder="např. Úvod do tvorby produktu"
                      @input="onLessonsChanged"
                    />
                  </div>
                  <div class="tm-field">
                    <label class="tm-label">Délka (minuty)</label>
                    <input
                      v-model.number="ls.durationMinutes"
                      class="tm-input"
                      type="number"
                      min="0"
                      step="1"
                      @input="onLessonsChanged"
                    />
                  </div>
                </div>

                <div class="tm-field">
                  <label class="tm-label">URL videa</label>
                  <input
                    v-model="ls.videoUrl"
                    class="tm-input"
                    type="text"
                    placeholder="https://..."
                    @input="onLessonsChanged"
                  />
                </div>

                <div class="tm-field">
                  <label class="tm-label">Shrnutí / úkoly</label>
                  <textarea
                    v-model="ls.summary"
                    class="tm-textarea"
                    rows="4"
                    placeholder="Co se v této lekci naučí a co má udělat?"
                    @input="onLessonsChanged"
                  ></textarea>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- STEP 3: FILE & META -->
        <section
          v-if="activeStep === 'file'"
          class="tm-card tm-panel tm-panel--step"
        >
          <div class="tm-panel__header">
            <div class="tm-panel__title">3️⃣ Soubor &amp; doručení</div>
            <div class="tm-panel__sub">
              Nastav soubor, který zákazník po nákupu získá – ebook, balíček
              šablon, video soubor nebo jiný digitální obsah.
            </div>
          </div>

          <div class="tm-panel__body">
            <div class="tm-fileBox">
              <div class="tm-fileBox__top">
                <div class="tm-fileBox__title">Soubor produktu</div>
                <div class="tm-fileBox__sub">
                  Tady definuješ parametry finálního souboru. Nahrání a doručení
                  souboru se řídí nastavením účtu a pravidly doručení.
                </div>
              </div>

              <div class="tm-grid2">
                <div class="tm-field">
                  <label class="tm-label">URL souboru</label>
                  <input
                    v-model="fileMetaUrl"
                    class="tm-input"
                    type="text"
                    placeholder="https://cdn.../soubor.pdf"
                    @input="markDirty"
                  />
                </div>
                <div class="tm-field">
                  <label class="tm-label">Název souboru</label>
                  <input
                    v-model="fileMetaOriginalName"
                    class="tm-input"
                    type="text"
                    placeholder="ebook-strategie.pdf"
                    @input="markDirty"
                  />
                </div>

                <div class="tm-field">
                  <label class="tm-label">Typ souboru</label>
                  <input
                    v-model="fileMetaMimeType"
                    class="tm-input"
                    type="text"
                    placeholder="application/pdf, video/mp4..."
                    @input="markDirty"
                  />
                </div>
                <div class="tm-field">
                  <label class="tm-label">Velikost (bytes)</label>
                  <input
                    v-model.number="fileMetaSizeBytes"
                    class="tm-input"
                    type="number"
                    min="0"
                    step="1"
                    @input="markDirty"
                  />
                </div>

                <div class="tm-field">
                  <label class="tm-label">Úložiště (interní)</label>
                  <input
                    v-model="fileMetaStorage"
                    class="tm-input"
                    type="text"
                    placeholder="např. s3, local..."
                    @input="markDirty"
                  />
                </div>
                <div class="tm-field">
                  <label class="tm-label">Cesta (interní)</label>
                  <input
                    v-model="fileMetaPath"
                    class="tm-input"
                    type="text"
                    placeholder="/uploads/digital/..."
                    @input="markDirty"
                  />
                </div>
              </div>

              <div class="tm-fileBox__hint">
                Aktuálně uložený soubor:
                <code class="tm-code">
                  {{ detail?.fileMeta?.url || "zatím neuloženo" }}
                </code>
              </div>
            </div>
          </div>
        </section>

        <!-- STEP 4: PRICING & PUBLISH -->
        <section
          v-if="activeStep === 'pricing'"
          class="tm-card tm-panel tm-panel--step"
        >
          <div class="tm-panel__header">
            <div class="tm-panel__title">4️⃣ Cena &amp; zveřejnění</div>
            <div class="tm-panel__sub">
              Nastav cenu, měnu a stav – tady z produktu děláš skutečný prodejní
              kanál.
            </div>
          </div>

          <div class="tm-panel__body tm-grid2">
            <div class="tm-field">
              <label class="tm-label">Cena</label>
              <div class="tm-inline">
                <input
                  v-model.number="formAmount"
                  class="tm-input"
                  type="number"
                  min="0"
                  step="1"
                  @input="markDirty"
                />
                <select
                  v-model="formCurrency"
                  class="tm-select tm-select--sm"
                  @change="markDirty"
                >
                  <option value="CZK">CZK</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div class="tm-hint">
                Hodnota <b>0</b> znamená, že produkt je zdarma (FREE).
              </div>
            </div>

            <div class="tm-field">
              <label class="tm-label">Zobrazení ceny</label>
              <div class="tm-displayPrice">
                <div class="tm-displayPrice__value">
                  {{ formatMoney(formAmount, formCurrency) }}
                </div>
                <div class="tm-displayPrice__sub">
                  {{ getFreeOrPaidLabel }}
                </div>
              </div>
            </div>

            <div class="tm-field">
              <label class="tm-label">Stav produktu</label>
              <select
                v-model="form.status"
                class="tm-select"
                @change="markDirty"
              >
                <option value="draft">Koncept (draft)</option>
                <option value="active">Aktivní (zobrazený)</option>
                <option value="paused">Pozastavený</option>
                <option value="archived">Archivovaný</option>
              </select>
              <div class="tm-hint">
                Tlačítko “Uložit &amp; zveřejnit” produkt připraví a nastaví
                jako aktivní podle pravidel tvého účtu.
              </div>
            </div>

            <div class="tm-field">
              <label class="tm-label">Veřejně aktivní</label>
              <div>
                <span
                  class="tm-pill"
                  :class="
                    form.isPublicActive ? 'tm-pill--good' : 'tm-pill--ghost'
                  "
                >
                  {{
                    form.isPublicActive
                      ? "Ano – produkt je veřejně aktivní"
                      : "Ne – zatím pouze připravený"
                  }}
                </span>
              </div>
            </div>

            <div class="tm-field tm-field--full">
              <label class="tm-label">Interní poznámka (jen pro tebe)</label>
              <textarea
                v-model="form.internalNote"
                class="tm-textarea"
                rows="4"
                placeholder="Např. verze 1.0, pro který segment, jaký funnel, A/B varianta..."
                @input="markDirty"
              ></textarea>
            </div>
          </div>
        </section>

        <!-- STEP 5: PREVIEW -->
        <section
          v-if="activeStep === 'preview'"
          class="tm-card tm-panel tm-panel--step"
        >
          <div class="tm-panel__header">
            <div class="tm-panel__title">5️⃣ Náhled produktu</div>
            <div class="tm-panel__sub">
              Přehled karty a detailu – ideální pro finální doladění názvu, ceny
              a popisu.
            </div>
          </div>

          <div class="tm-panel__body tm-previewGrid">
            <div class="tm-previewCard tm-card">
              <div class="tm-previewCard__badge">
                {{ typeLabelFor(form.type) }}
              </div>
              <div class="tm-previewCard__title">
                {{ form.title || "(Bez názvu produktu)" }}
              </div>
              <div class="tm-previewCard__subtitle">
                {{
                  form.subtitle ||
                  "Doplň krátký podtitulek, aby produkt zaujal."
                }}
              </div>
              <div class="tm-previewCard__meta">
                <span class="tm-pill tm-pill--ghost">
                  {{ formatMoney(formAmount, formCurrency) }}
                </span>
                <span class="tm-pill tm-pill--ghost">
                  {{ editorModeLabel }}
                </span>
                <span class="tm-pill tm-pill--ghost">
                  {{ form.visibility }}
                </span>
              </div>
              <div class="tm-previewCard__desc">
                {{ form.description || "Popis zatím není vyplněný." }}
              </div>
              <div class="tm-previewCard__tags">
                <span
                  v-for="tag in normalizedTags"
                  :key="tag"
                  class="tm-pill tm-pill--tag"
                >
                  #{{ tag }}
                </span>
                <span v-if="normalizedTags.length === 0" class="tm-muted">
                  Žádné tagy – doplň je v základních informacích.
                </span>
              </div>
            </div>

            <div class="tm-previewDetails tm-card">
              <div class="tm-previewDetails__section">
                <div class="tm-previewDetails__title">Struktura obsahu</div>
                <div class="tm-previewDetails__body">
                  <template
                    v-if="
                      form.editorMode === 'DOC' || form.editorMode === 'SLIDES'
                    "
                  >
                    <div v-if="chapters.length === 0" class="tm-muted">
                      Zatím nemáš žádné kapitoly.
                    </div>
                    <ul v-else class="tm-list">
                      <li
                        v-for="(ch, idx) in chapters"
                        :key="ch.id"
                        class="tm-list__item"
                      >
                        <div class="tm-list__title">
                          {{ idx + 1 }}. {{ ch.title || "Bez názvu" }}
                        </div>
                        <div class="tm-list__sub">
                          {{ ch.estimatedTime || "délka neuvedena" }}
                        </div>
                      </li>
                    </ul>
                  </template>

                  <template v-else-if="form.editorMode === 'BLOCKS'">
                    <div v-if="blocks.length === 0" class="tm-muted">
                      Zatím nemáš žádné bloky.
                    </div>
                    <ul v-else class="tm-list">
                      <li
                        v-for="(b, idx) in blocks"
                        :key="b.id"
                        class="tm-list__item"
                      >
                        <div class="tm-list__title">
                          {{ idx + 1 }}. {{ blockLabel(b.type) }}
                        </div>
                        <div class="tm-list__sub">
                          {{ b.title || "(bez názvu bloku)" }}
                        </div>
                      </li>
                    </ul>
                  </template>

                  <template v-else-if="form.editorMode === 'TABLE'">
                    <div class="tm-muted">
                      Tabulka:
                      <b>{{ table.title || "(bez názvu)" }}</b
                      >, sloupců: {{ table.columns.length }}, řádků:
                      {{ table.rows.length }}.
                    </div>
                  </template>

                  <template v-else-if="form.editorMode === 'VIDEO'">
                    <div v-if="lessons.length === 0" class="tm-muted">
                      Zatím nemáš žádné lekce.
                    </div>
                    <ul v-else class="tm-list">
                      <li
                        v-for="(ls, idx) in lessons"
                        :key="ls.id"
                        class="tm-list__item"
                      >
                        <div class="tm-list__title">
                          {{ idx + 1 }}. {{ ls.title || "Bez názvu" }}
                        </div>
                        <div class="tm-list__sub">
                          {{ ls.durationMinutes || "?" }} min •
                          {{
                            ls.videoUrl ? "URL nastaveno" : "chybí URL videa"
                          }}
                        </div>
                      </li>
                    </ul>
                  </template>
                </div>
              </div>

              <div class="tm-previewDetails__section">
                <div class="tm-previewDetails__title">Publikační info</div>
                <div class="tm-previewDetails__body">
                  <div class="tm-miniMeta">
                    <div class="tm-miniMeta__row">
                      <span class="tm-muted">Stav</span>
                      <span class="tm-strong">
                        {{ currentStatusLabel }}
                      </span>
                    </div>
                    <div class="tm-miniMeta__row">
                      <span class="tm-muted">Viditelnost</span>
                      <span class="tm-strong">{{ form.visibility }}</span>
                    </div>
                    <div class="tm-miniMeta__row">
                      <span class="tm-muted">Jazyk</span>
                      <span class="tm-strong">{{ form.language }}</span>
                    </div>
                    <div class="tm-miniMeta__row">
                      <span class="tm-muted">Odhadovaný čas</span>
                      <span class="tm-strong">
                        {{ form.estimatedTime || "neuvedeno" }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- DEBUG JSON -->
        <section v-if="showDebug" class="tm-card tm-panel tm-panel--debug">
          <div class="tm-panel__header">
            <div class="tm-panel__title">Rozšířený náhled dat produktu</div>
            <div class="tm-panel__sub">
              Kompletní datová reprezentace produktu pro detailní kontrolu.
            </div>
          </div>
          <div class="tm-panel__body tm-debugBody">
            <pre class="tm-debugPre">{{ debugPayload }}</pre>
          </div>
        </section>
      </section>
      <!-- .tm-editorMain -->
    </main>

    <!-- GLOBAL BUSY OVERLAY -->
    <div
      v-if="busyAny && showBusyOverlay"
      class="tm-busyOverlay"
      aria-hidden="true"
    >
      <div class="tm-busyBox">
        <div class="tm-busySpinner"></div>
        <div class="tm-busyText">Probíhá uložení…</div>
      </div>
    </div>

    <!-- TOASTS -->
    <div class="tm-toasts" aria-live="polite" aria-atomic="true">
      <div
        v-for="t in toasts"
        :key="t.id"
        class="tm-toast"
        :class="toastClass(t.type)"
      >
        <div class="tm-toast__title">{{ t.title }}</div>
        <div class="tm-toast__text">{{ t.text }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from "vue";
import { useRoute, useRouter } from "vue-router";
import digitalApi from "@/api/digitalApi.js";

// ------------------------------------------------------
// Router & mode
// ------------------------------------------------------
const route = useRoute();
const router = useRouter();
const basicTabletTab = ref("overview"); // "overview" | "audience" | "meta"

const productId = computed(() =>
  route.params.id ? String(route.params.id) : "",
);

const mode = ref(
  route.query.mode
    ? String(route.query.mode)
    : productId.value
      ? "edit"
      : "new",
);

const isEditMode = computed(() => mode.value === "edit");

// ------------------------------------------------------
// Account type (centrální editor pro všechny účty)
// ------------------------------------------------------
const accountType = computed(() => {
  try {
    return (
      window.__TREZZO_APP__?.currentUser?.accountType ||
      window.__TREZZO_APP__?.currentUser?.role ||
      "FREE"
    );
  } catch {
    return "FREE";
  }
});

const accountTypeLabel = computed(() => {
  const t = String(accountType.value || "").toUpperCase();
  if (t === "PLUS") return "PLUS účet";
  if (t === "BIZ") return "BIZ účet";
  if (t === "ADMIN") return "ADMIN";
  return "FREE účet";
});

// ------------------------------------------------------
// Busy flags
// ------------------------------------------------------
const busyLoad = ref(false);
const busySave = ref(false);
const busyPublish = ref(false);
const showBusyOverlay = ref(false);

const busyAny = computed(
  () => busyLoad.value || busySave.value || busyPublish.value,
);

// ------------------------------------------------------
// Error & toasts
// ------------------------------------------------------
const uiError = ref("");

const toasts = ref([]);
function cryptoRandomId() {
  try {
    const a = new Uint8Array(8);
    crypto.getRandomValues(a);
    return Array.from(a)
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return String(Math.random()).slice(2);
  }
}
function toast(type, title, text, ttl = 3500) {
  const id = cryptoRandomId();
  toasts.value.push({ id, type, title, text });
  window.setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }, ttl);
}
function toastClass(type) {
  return {
    "tm-toast--good": type === "success",
    "tm-toast--warn": type === "warn",
    "tm-toast--bad": type === "error",
  };
}

// ------------------------------------------------------
// Helpers – timeout & friendlyError
// ------------------------------------------------------
const DEFAULT_TIMEOUT_MS = 20000;

async function withTimeout(promise, ms = DEFAULT_TIMEOUT_MS) {
  let t = null;
  const timeout = new Promise((_, rej) => {
    t = window.setTimeout(() => {
      rej(new Error("timeout"));
    }, ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (t) window.clearTimeout(t);
  }
}

function friendlyError(e, fallback = "unknown_error") {
  const msg = e?.message || e?.error || e?.code || "";
  if (String(msg).toLowerCase() === "timeout")
    return "Request timeout (server nereaguje).";
  return String(msg || fallback);
}

function isOkResponse(res) {
  if (!res) return false;
  if (typeof res.success === "boolean") return !!res.success;
  return true;
}

function extractDetailPayload(res) {
  if (res?.data && typeof res.data === "object") return res.data;
  if (res?.item && typeof res.item === "object") return res.item;
  return res;
}

// ------------------------------------------------------
// Form – canonical struktura
// ------------------------------------------------------
const form = reactive({
  title: "",
  slug: "",
  subtitle: "",
  description: "",
  type: "ebook", // canonical type
  editorMode: "DOC", // DOC | BLOCKS | TABLE | SLIDES | VIDEO
  visibility: "public",
  status: "draft",
  isPublicActive: false,
  language: "cs",
  targetAudience: "",
  difficulty: "all",
  estimatedTime: "",
  internalNote: "",
  pricing: {
    amount: 0,
    currency: "CZK",
  },
  categories: [],
  tags: [],
  fileMeta: {
    url: "",
    mimeType: "",
    sizeBytes: 0,
    originalName: "",
    storage: "",
    path: "",
  },
  content: {
    chapters: [],
    blocks: [],
    table: { title: "", columns: [], rows: [] },
    lessons: [],
  },
});

const detail = ref(null);
const dirty = ref(false);
const lastSyncAt = ref(null);

const categoriesText = ref("");
const tagsText = ref("");

// pricing proxies
const formAmount = computed({
  get: () => Number(form.pricing?.amount ?? 0),
  set: (v) => {
    if (!form.pricing) form.pricing = { amount: 0, currency: "CZK" };
    form.pricing.amount = Number(v ?? 0);
  },
});

const formCurrency = computed({
  get: () => String(form.pricing?.currency ?? "CZK").toUpperCase(),
  set: (v) => {
    if (!form.pricing) form.pricing = { amount: 0, currency: "CZK" };
    form.pricing.currency = String(v || "CZK").toUpperCase();
  },
});

// fileMeta proxies
const fileMetaUrl = computed({
  get: () => String(form.fileMeta?.url ?? ""),
  set: (v) => {
    if (!form.fileMeta) form.fileMeta = {};
    form.fileMeta.url = String(v ?? "");
  },
});
const fileMetaMimeType = computed({
  get: () => String(form.fileMeta?.mimeType ?? ""),
  set: (v) => {
    if (!form.fileMeta) form.fileMeta = {};
    form.fileMeta.mimeType = String(v ?? "");
  },
});
const fileMetaOriginalName = computed({
  get: () => String(form.fileMeta?.originalName ?? ""),
  set: (v) => {
    if (!form.fileMeta) form.fileMeta = {};
    form.fileMeta.originalName = String(v ?? "");
  },
});
const fileMetaSizeBytes = computed({
  get: () => Number(form.fileMeta?.sizeBytes ?? 0),
  set: (v) => {
    if (!form.fileMeta) form.fileMeta = {};
    form.fileMeta.sizeBytes = Number(v ?? 0);
  },
});
const fileMetaStorage = computed({
  get: () => String(form.fileMeta?.storage ?? ""),
  set: (v) => {
    if (!form.fileMeta) form.fileMeta = {};
    form.fileMeta.storage = String(v ?? "");
  },
});
const fileMetaPath = computed({
  get: () => String(form.fileMeta?.path ?? ""),
  set: (v) => {
    if (!form.fileMeta) form.fileMeta = {};
    form.fileMeta.path = String(v ?? "");
  },
});

function goToFinalize() {
  router
    .push({
      path: "/creator-studio/finalize",
      query: {
        editor: "digital-creator-editor",
        productId: String(productId.value || ""),
        sourceProjectId: String(productId.value || ""),
        title: String(form.title || ""),
      },
    })
    .catch(() => {});
}
// ------------------------------------------------------
// Content structures (chapters, blocks, table, lessons)
// ------------------------------------------------------
const chapters = ref([]);
const blocks = ref([]);
const table = reactive({
  title: "",
  columns: [],
  rows: [],
});
const lessons = ref([]);

function normalizeCsvToArray(s) {
  return String(s || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 100);
}

// sync form.content <-> helpers
function syncFromFormContent() {
  try {
    chapters.value = Array.isArray(form.content?.chapters)
      ? form.content.chapters.map((ch) => ({
          id: ch.id || cryptoRandomId(),
          title: String(ch.title || ""),
          body: String(ch.body || ""),
          estimatedTime: String(ch.estimatedTime || ""),
        }))
      : [];

    blocks.value = Array.isArray(form.content?.blocks)
      ? form.content.blocks.map((b) => ({
          id: b.id || cryptoRandomId(),
          type: b.type || "text",
          title: String(b.title || ""),
          body: String(b.body || ""),
          // checklist
          items: Array.isArray(b.items)
            ? b.items.map((it) => ({
                id: it.id || cryptoRandomId(),
                text: String(it.text || ""),
                done: !!it.done,
              }))
            : [],
          // kanban
          columns: Array.isArray(b.columns)
            ? b.columns.map((col) => ({
                id: col.id || cryptoRandomId(),
                title: String(col.title || ""),
                cards: Array.isArray(col.cards)
                  ? col.cards.map((card) => ({
                      id: card.id || cryptoRandomId(),
                      text: String(card.text || ""),
                    }))
                  : [],
              }))
            : [],
        }))
      : [];

    const contentTable = form.content?.table || {};
    table.title = String(contentTable.title || "");
    table.columns = Array.isArray(contentTable.columns)
      ? contentTable.columns.map((col) => ({
          id: col.id || cryptoRandomId(),
          title: String(col.title || ""),
        }))
      : [];
    table.rows = Array.isArray(contentTable.rows)
      ? contentTable.rows.map((row) => ({
          id: row.id || cryptoRandomId(),
          values: { ...(row.values || {}) },
        }))
      : [];

    lessons.value = Array.isArray(form.content?.lessons)
      ? form.content.lessons.map((ls) => ({
          id: ls.id || cryptoRandomId(),
          title: String(ls.title || ""),
          videoUrl: String(ls.videoUrl || ""),
          summary: String(ls.summary || ""),
          durationMinutes: Number(ls.durationMinutes || 0),
        }))
      : [];
  } catch {
    // tolerujeme chyby
  }
}

function syncToFormContent() {
  form.content = {
    chapters: chapters.value.map((ch) => ({
      id: ch.id,
      title: ch.title,
      body: ch.body,
      estimatedTime: ch.estimatedTime,
    })),
    blocks: blocks.value.map((b) => ({
      id: b.id,
      type: b.type,
      title: b.title,
      body: b.body,
      items:
        b.type === "checklist"
          ? (b.items || []).map((it) => ({
              id: it.id,
              text: it.text,
              done: !!it.done,
            }))
          : [],
      columns:
        b.type === "kanban"
          ? (b.columns || []).map((col) => ({
              id: col.id,
              title: col.title,
              cards: (col.cards || []).map((card) => ({
                id: card.id,
                text: card.text,
              })),
            }))
          : [],
    })),
    table: {
      title: table.title,
      columns: table.columns.map((col) => ({
        id: col.id,
        title: col.title,
      })),
      rows: table.rows.map((row) => ({
        id: row.id,
        values: { ...row.values },
      })),
    },
    lessons: lessons.value.map((ls) => ({
      id: ls.id,
      title: ls.title,
      videoUrl: ls.videoUrl,
      summary: ls.summary,
      durationMinutes: ls.durationMinutes,
    })),
  };
}

// chapters actions
function addChapter() {
  chapters.value.push({
    id: cryptoRandomId(),
    title: "",
    body: "",
    estimatedTime: "",
  });
  onChaptersChanged();
}
function moveChapter(idx, delta) {
  const next = idx + delta;
  if (next < 0 || next >= chapters.value.length) return;
  const arr = [...chapters.value];
  const tmp = arr[idx];
  arr[idx] = arr[next];
  arr[next] = tmp;
  chapters.value = arr;
  onChaptersChanged();
}
function removeChapter(idx) {
  chapters.value.splice(idx, 1);
  onChaptersChanged();
}
function onChaptersChanged() {
  syncToFormContent();
  markDirty();
}

// blocks actions
const newBlockType = ref("text");
function addBlock() {
  blocks.value.push({
    id: cryptoRandomId(),
    type: newBlockType.value,
    title: "",
    body: "",
    items: [],
    columns:
      newBlockType.value === "kanban"
        ? [
            {
              id: cryptoRandomId(),
              title: "TODO",
              cards: [],
            },
            {
              id: cryptoRandomId(),
              title: "V procesu",
              cards: [],
            },
            {
              id: cryptoRandomId(),
              title: "Hotovo",
              cards: [],
            },
          ]
        : [],
  });
  onBlocksChanged();
}
function moveBlock(idx, delta) {
  const next = idx + delta;
  if (next < 0 || next >= blocks.value.length) return;
  const arr = [...blocks.value];
  const tmp = arr[idx];
  arr[idx] = arr[next];
  arr[next] = tmp;
  blocks.value = arr;
  onBlocksChanged();
}
function removeBlock(idx) {
  blocks.value.splice(idx, 1);
  onBlocksChanged();
}
function blockLabel(type) {
  if (type === "text") return "Textový blok";
  if (type === "checklist") return "Checklist";
  if (type === "kanban") return "Kanban board";
  if (type === "callout") return "Zvýrazněný blok";
  return type;
}
function addChecklistItem(block) {
  if (!block.items) block.items = [];
  block.items.push({
    id: cryptoRandomId(),
    text: "",
    done: false,
  });
  onBlocksChanged();
}
function removeChecklistItem(block, idx) {
  if (!Array.isArray(block.items)) return;
  block.items.splice(idx, 1);
  onBlocksChanged();
}
function addKanbanCard(col) {
  if (!col.cards) col.cards = [];
  col.cards.push({
    id: cryptoRandomId(),
    text: "",
  });
  onBlocksChanged();
}
function onBlocksChanged() {
  syncToFormContent();
  markDirty();
}

// table actions
function addTableColumn() {
  table.columns.push({
    id: cryptoRandomId(),
    title: "",
  });
  // doplnit hodnoty pro existující řádky
  for (const row of table.rows) {
    if (!row.values) row.values = {};
    row.values[table.columns[table.columns.length - 1].id] = "";
  }
  onTableChanged();
}
function removeTableColumn(idx) {
  const col = table.columns[idx];
  table.columns.splice(idx, 1);
  if (col) {
    const colId = col.id;
    for (const row of table.rows) {
      if (row.values && colId in row.values) {
        delete row.values[colId];
      }
    }
  }
  onTableChanged();
}
function addTableRow() {
  const values = {};
  for (const col of table.columns) {
    values[col.id] = "";
  }
  table.rows.push({
    id: cryptoRandomId(),
    values,
  });
  onTableChanged();
}
function removeTableRow(idx) {
  table.rows.splice(idx, 1);
  onTableChanged();
}
function onTableChanged() {
  syncToFormContent();
  markDirty();
}

// video lessons actions
function addLesson() {
  lessons.value.push({
    id: cryptoRandomId(),
    title: "",
    videoUrl: "",
    summary: "",
    durationMinutes: 0,
  });
  onLessonsChanged();
}
function moveLesson(idx, delta) {
  const next = idx + delta;
  if (next < 0 || next >= lessons.value.length) return;
  const arr = [...lessons.value];
  const tmp = arr[idx];
  arr[idx] = arr[next];
  arr[next] = tmp;
  lessons.value = arr;
  onLessonsChanged();
}
function removeLesson(idx) {
  lessons.value.splice(idx, 1);
  onLessonsChanged();
}
function onLessonsChanged() {
  syncToFormContent();
  markDirty();
}

// ------------------------------------------------------
// Type options & editor mode
// ------------------------------------------------------
const typeOptions = [
  {
    value: "ebook",
    label: "E-book / PDF set",
    desc: "Kapitoly, PDF export, workbook sety.",
    defaultMode: "DOC",
  },
  {
    value: "template",
    label: "Šablony",
    desc: "Canva / Word / Pages / Notion šablony.",
    defaultMode: "BLOCKS",
  },
  {
    value: "system",
    label: "Systém / Notion",
    desc: "Organizéry, CRM, systémy ve stylu Notion.",
    defaultMode: "BLOCKS",
  },
  {
    value: "sheet",
    label: "Tabulky",
    desc: "Google Sheets / Excel – kalkulačky, plánovače.",
    defaultMode: "TABLE",
  },
  {
    value: "slides",
    label: "Slides / prezentace",
    desc: "PowerPoint / Keynote styl e-booku.",
    defaultMode: "SLIDES",
  },
  {
    value: "video",
    label: "Video kurz",
    desc: "Lekce, moduly, video URL.",
    defaultMode: "VIDEO",
  },
  {
    value: "other",
    label: "Ostatní",
    desc: "Jiné digitální produkty.",
    defaultMode: "DOC",
  },
];

function typeLabelFor(t) {
  const found = typeOptions.find((x) => x.value === t);
  return found?.label || t;
}

function selectType(v) {
  if (form.type === v) return;
  form.type = v;
  const found = typeOptions.find((x) => x.value === v);
  if (found?.defaultMode && !isEditMode.value) {
    form.editorMode = found.defaultMode;
  }
  markDirty();
}

const editorModeLabel = computed(() => {
  const m = form.editorMode;
  if (m === "DOC") return "Dokument (kapitoly / e-book)";
  if (m === "BLOCKS") return "Bloky / Notion styl";
  if (m === "TABLE") return "Tabulka / kalkulačka";
  if (m === "SLIDES") return "Slides / prezentace";
  if (m === "VIDEO") return "Video / lekce";
  return String(m || "");
});

const editorModeDescription = computed(() => {
  const m = form.editorMode;
  if (m === "DOC")
    return "Ideální pro e-booky, PDF workbooky, textové návody a postupy.";
  if (m === "BLOCKS")
    return "Flexibilní blokový systém pro systémy, procesy, checklisty a šablony.";
  if (m === "TABLE")
    return "Tabulkový layout pro finanční kalkulačky, plánovače, tréninkové a nutriční plány.";
  if (m === "SLIDES")
    return "Slidy ve stylu prezentace, kde každá kapitola funguje jako slide.";
  if (m === "VIDEO")
    return "Strukturovaný video kurz s lekcemi, délkou a URL videí.";
  return "";
});

function onEditorModeChange() {
  markDirty();
}

// ------------------------------------------------------
// Steps / navigation
// ------------------------------------------------------
const steps = [
  {
    id: "basic",
    title: "Základní informace",
    desc: "Název, typ, popis, cílovka",
  },
  {
    id: "content",
    title: "Obsah",
    desc: "Kapitoly, bloky, tabulky, lekce",
  },
  {
    id: "file",
    title: "Soubor & metadata",
    desc: "Soubor pro reálné doručení",
  },
  {
    id: "pricing",
    title: "Cena & publikace",
    desc: "Kolik stojí a kdy je vidět",
  },
  {
    id: "preview",
    title: "Náhled",
    desc: "Jak produkt působí",
  },
];

// 🔥 důležité – ať se vždy něco zobrazí
const activeStep = ref("basic");

function stepIndex(id) {
  return steps.findIndex((s) => s.id === id);
}
function goToStep(id) {
  if (!steps.find((s) => s.id === id)) return;
  activeStep.value = id;
}

// ------------------------------------------------------
// Status & preview helpers
// ------------------------------------------------------
const currentStatusLabel = computed(() => {
  const s = String(form.status || "draft").toLowerCase();
  if (s === "active") return "Aktivní";
  if (s === "paused") return "Pozastavený";
  if (s === "archived") return "Archivovaný";
  return "Koncept (draft)";
});

const lastSyncLabel = computed(() => {
  if (!lastSyncAt.value) return "zatím neuloženo";
  try {
    const d = new Date(lastSyncAt.value);
    return d.toLocaleString("cs-CZ");
  } catch {
    return String(lastSyncAt.value);
  }
});

const normalizedTags = computed(() => normalizeCsvToArray(tagsText.value));

const getFreeOrPaidLabel = computed(() =>
  formAmount.value === 0 ? "FREE produkt" : "Placený produkt",
);

function formatMoney(amount, currency = "CZK") {
  const n = Number(amount || 0);
  const cur = String(currency || "CZK").toUpperCase();
  try {
    return new Intl.NumberFormat("cs-CZ", {
      style: "currency",
      currency: cur,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${Math.round(n)} ${cur}`;
  }
}

// ------------------------------------------------------
// Dirty state & unload guard
// ------------------------------------------------------
function markDirty() {
  dirty.value = true;
}

function beforeUnload(e) {
  if (!dirty.value) return;
  e.preventDefault();
  e.returnValue = "";
  return "";
}

// ------------------------------------------------------
// LOAD / HYDRATE
// ------------------------------------------------------
function hydrateFromDetail(d) {
  detail.value = d || null;

  form.title = String(d?.title || "");
  form.slug = String(d?.slug || "");
  form.subtitle = String(d?.subtitle || "");
  form.description = String(d?.description || "");
  form.type = String(d?.type || form.type || "ebook");
  form.visibility = String(d?.visibility || "public");
  form.status = String(d?.status || "draft");
  form.isPublicActive = !!d?.isPublicActive;
  form.language = String(d?.language || "cs");
  form.targetAudience = String(d?.targetAudience || "");
  form.difficulty = String(d?.difficulty || "all");
  form.estimatedTime = String(d?.estimatedTime || "");
  form.internalNote = String(d?.internalNote || "");

  // editor mode – pokud existuje, jinak podle typu
  if (d?.editorMode) {
    form.editorMode = String(d.editorMode);
  } else {
    const found = typeOptions.find((x) => x.value === form.type);
    form.editorMode = found?.defaultMode || "DOC";
  }

  // pricing
  const amt = d?.pricing?.amount;
  const cur = d?.pricing?.currency;
  form.pricing = {
    amount: Number.isFinite(Number(amt))
      ? Number(amt)
      : Number(d?.priceCzk || d?.price || 0),
    currency: String(cur || d?.currency || "CZK").toUpperCase(),
  };

  form.categories = Array.isArray(d?.categories) ? d.categories : [];
  form.tags = Array.isArray(d?.tags) ? d.tags : [];

  categoriesText.value = form.categories.join(", ");
  tagsText.value = form.tags.join(", ");

  const fm = d?.fileMeta && typeof d.fileMeta === "object" ? d.fileMeta : {};
  form.fileMeta = {
    url: String(fm.url || ""),
    mimeType: String(fm.mimeType || ""),
    sizeBytes: Number(fm.sizeBytes || 0),
    originalName: String(fm.originalName || ""),
    storage: String(fm.storage || ""),
    path: String(fm.path || ""),
  };

  // content structures
  form.content = d?.content && typeof d.content === "object" ? d.content : {};
  syncFromFormContent();

  dirty.value = false;
  lastSyncAt.value = new Date().toISOString();
}

async function loadDetailIfNeeded() {
  if (!isEditMode.value || !productId.value) return;
  busyLoad.value = true;
  uiError.value = "";
  try {
    const res = await withTimeout(
      digitalApi.getStudioProductDetail(productId.value, {}),
    );
    if (!isOkResponse(res)) {
      throw new Error(res?.message || res?.code || "detail_failed");
    }
    const d = extractDetailPayload(res);
    hydrateFromDetail(d);
  } catch (e) {
    uiError.value = `Načtení produktu: ${friendlyError(e)}`;
    toast("error", "Chyba", uiError.value);
  } finally {
    busyLoad.value = false;
  }
}

async function reloadFromServer() {
  if (!productId.value) {
    toast("warn", "Info", "Produkt ještě není uložen – nejprve ulož koncept.");
    return;
  }
  const ok = window.confirm(
    "Opravdu chceš zahodit lokální změny a načíst produkt znovu?",
  );
  if (!ok) return;
  await loadDetailIfNeeded();
}

// ------------------------------------------------------
// SAVE / PUBLISH – logika uložení a publikace
// ------------------------------------------------------
function buildPayload() {
  syncToFormContent();
  return {
    title: String(form.title || ""),
    slug: String(form.slug || ""),
    subtitle: String(form.subtitle || ""),
    description: String(form.description || ""),
    type: String(form.type || "ebook"),
    editorMode: String(form.editorMode || "DOC"),
    visibility: String(form.visibility || "public"),
    status: String(form.status || "draft"),
    language: String(form.language || "cs"),
    targetAudience: String(form.targetAudience || ""),
    difficulty: String(form.difficulty || "all"),
    estimatedTime: String(form.estimatedTime || ""),
    internalNote: String(form.internalNote || ""),
    categories: normalizeCsvToArray(categoriesText.value),
    tags: normalizeCsvToArray(tagsText.value),
    pricing: {
        amount: Number(form.pricing?.amount ?? 0),
        currency: String(form.pricing?.currency ?? "CZK").toUpperCase(),
      },

    fileMeta: {
      url:
        String(form.fileMeta?.url ?? "").trim() ||
        String(form?.content?.lessons?.[0]?.videoUrl ?? "").trim(),
      mimeType:
        String(form.fileMeta?.mimeType ?? "").trim() ||
        (String(form?.content?.lessons?.[0]?.videoUrl ?? "").trim() ? "video/mp4" : ""),
      sizeBytes: Number(form.fileMeta?.sizeBytes ?? 0),
      originalName: String(form.fileMeta?.originalName ?? ""),
      storage: String(form.fileMeta?.storage ?? ""),
      path: String(form.fileMeta?.path ?? ""),
      fileUrl:
        String(form.fileMeta?.url ?? "").trim() ||
        String(form?.content?.lessons?.[0]?.videoUrl ?? "").trim(),
      coverUrl:
        String(form.coverUrl || "").trim() ||
        "",
    },
    content: form.content || {},
  };
}

const canSave = computed(() => {
  // minimální pravidlo: musí být title
  return String(form.title || "").trim().length > 0;
});

async function saveDraft() {
  await doSave(false);
}

async function saveAndPublish() {
  await doSave(true);
}

async function doSave(wantPublish) {
  if (!canSave.value) {
    toast("warn", "Chybí název", "Vyplň název produktu, než ho uložíš.");
    return;
  }

  busySave.value = !wantPublish;
  busyPublish.value = !!wantPublish;
  showBusyOverlay.value = true;
  uiError.value = "";

  try {
    const payload = buildPayload();

    let res;
    if (isEditMode.value && productId.value) {
      // update existujícího produktu
      res = await withTimeout(
        digitalApi.updateStudioProduct(productId.value, payload, {}),
      );
    } else {
      // vytvoření nového produktu (DRAFT)
      res = await withTimeout(digitalApi.createStudioProduct(payload, {}));
    }

    if (!isOkResponse(res)) {
      throw new Error(res?.message || res?.code || "save_failed");
    }

    let d = extractDetailPayload(res);

    // pro nový produkt doplníme ID do routeru a přepneme do edit
    let effectiveId =
      d?._id || d?.id || productId.value || detail.value?._id || null;

    if (!isEditMode.value && effectiveId) {
      mode.value = "edit";
      await router.replace({
        name: route.name,
        params: { id: effectiveId },
        query: { ...route.query, mode: "edit" },
      });
    }

    // případná publikace
    if (wantPublish && effectiveId) {
      const pubRes = await withTimeout(
        digitalApi.publishStudioProduct(effectiveId, {}),
      );
      if (!isOkResponse(pubRes)) {
        throw new Error(pubRes?.message || pubRes?.code || "publish_failed");
      }
      const pubData = extractDetailPayload(pubRes);
      if (pubData && typeof pubData === "object") {
        d = pubData;
      }
    }

    if (d && typeof d === "object") {
      hydrateFromDetail(d);
    }

    toast(
      "success",
      wantPublish ? "Uloženo & publikováno" : "Uloženo",
      wantPublish
        ? "Produkt byl uložen a publikován podle aktuálních pravidel."
        : "Koncept produktu byl uložen.",
    );
  } catch (e) {
    const msg = friendlyError(e);
    uiError.value = `Uložení produktu: ${msg}`;
    toast("error", "Chyba", uiError.value);
  } finally {
    busySave.value = false;
    busyPublish.value = false;
    showBusyOverlay.value = false;
  }
}

// ------------------------------------------------------
// Navigation: Domů + zpět do Creator Studia
// ------------------------------------------------------
function goBackToStudio() {
  if (dirty.value) {
    const ok = window.confirm(
      "Máš neuložené změny. Opravdu chceš odejít z editoru?",
    );
    if (!ok) return;
  }
  router.push({ name: "PlusDigitalStudio" }).catch(() => {});
}

function goHome() {
  if (dirty.value) {
    const ok = window.confirm(
      "Máš neuložené změny. Opravdu chceš odejít na domovskou stránku?",
    );
    if (!ok) return;
  }
  router.push({ path: "/" }).catch(() => {});
}

// ------------------------------------------------------
// Debug payload (read-only)
// ------------------------------------------------------
const showDebug = ref(false);
const debugPayload = computed(() => {
  try {
    const payload = buildPayload();
    return JSON.stringify(payload, null, 2);
  } catch (e) {
    return `DEBUG ERROR: ${String(e?.message || e)}`;
  }
});

// ------------------------------------------------------
// Lifecycle
// ------------------------------------------------------
onMounted(async () => {
  try {
    window.addEventListener("beforeunload", beforeUnload);
  } catch {}

  if (productId.value) {
    await loadDetailIfNeeded();
  } else {
    // nový produkt – nastavení podle typu
    const t = form.type;
    const found = typeOptions.find((x) => x.value === t);
    if (found?.defaultMode) {
      form.editorMode = found.defaultMode;
    }
  }
});

onBeforeUnmount(() => {
  try {
    window.removeEventListener("beforeunload", beforeUnload);
  } catch {}
});

// pokud se změní route param (např. ruční přepsání ID)
watch(
  () => route.params.id,
  async () => {
    const newId = route.params.id ? String(route.params.id) : "";
    if (!newId) return;
    mode.value = "edit";
    await loadDetailIfNeeded();
  },
);
</script>

<style scoped>
/* =========================================================
           Trezzo Digital Creator Editor – LUX PRO v5.2
           - produkční vzhled pro DigitalCreatorEditorView
           - žádná změna HTML / scriptu
        ========================================================= */

/* ---------------------------------------------------------
           Základní stránka + pozadí
        --------------------------------------------------------- */

.tm-page {
  position: relative;
  min-height: 100vh;
  padding: 28px 40px 40px;
  color: #e5e7eb;
  font-size: 15px;
  line-height: 1.6;
  background: linear-gradient(
    180deg,
    #020617 0%,
    #020617 12%,
    #0b1120 26%,
    #111827 48%,
    #020617 100%
  );
  background-attachment: fixed;
}

/* pozadí – jemná textura */

.tm-bg-orbit,
.tm-bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}

.tm-bg-orbit {
  background:
    radial-gradient(
      650px 400px at 15% 0%,
      rgba(79, 70, 229, 0.32),
      transparent 60%
    ),
    radial-gradient(
      650px 420px at 85% 10%,
      rgba(56, 189, 248, 0.28),
      transparent 60%
    );
  mix-blend-mode: screen;
}

.tm-bg-grid {
  background-image:
    linear-gradient(to right, rgba(15, 23, 42, 0.6) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(15, 23, 42, 0.6) 1px, transparent 1px);
  background-size: 48px 48px;
  opacity: 0.25;
  mask-image: radial-gradient(
    900px 600px at 50% 18%,
    black 40%,
    transparent 70%
  );
}

/* kontejnery – nic není full width */

.tm-topbar,
.tm-shell--editor,
.tm-alert {
  margin-left: auto;
  margin-right: auto;
  max-width: 1180px;
}

/* ---------------------------------------------------------
           Doplňky – logo, diagnostika, summary pod topbarem
        --------------------------------------------------------- */

.tm-logoBtn {
  padding: 0;
  margin: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
}

/* home pill */

.tm-homeBtn {
  border-radius: 999px;
  padding: 7px 11px;
  border: 1px solid rgba(55, 65, 81, 0.9);
  background: rgba(15, 23, 42, 0.98);
  color: #e5e7eb;
  font-weight: 600;
  font-size: 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    transform 0.08s ease,
    box-shadow 0.12s ease,
    opacity 0.12s ease;
}

.tm-homeBtn:hover {
  transform: translateY(-1px);
  border-color: #a5b4fc;
  background: rgba(15, 23, 42, 1);
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.9);
}

.tm-homeBtn span[aria-hidden="true"] {
  font-size: 13px;
}

.tm-pill--tiny {
  padding: 3px 8px;
  font-size: 10px;
  border-radius: 999px;
}

.tm-diagnostic {
  margin-top: 6px;
  padding: 9px 10px;
  border-radius: 14px;
  background:
    radial-gradient(
      circle at top left,
      rgba(37, 99, 235, 0.28),
      transparent 55%
    ),
    rgba(2, 6, 23, 0.96);
  border: 1px solid rgba(55, 65, 81, 0.95);
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.9);
  display: grid;
  gap: 6px;
}

.tm-diagnostic__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}

.tm-editorNav__subtitle {
  margin-top: 10px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  opacity: 0.7;
}

/* summary panel pod topbarem (dashboard feeling) */

.tm-panel--summary .tm-panel__header {
  display: none;
}

.tm-panel--summary .tm-panel__body {
  padding: 14px 18px 16px;
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 16px;
  align-items: flex-start;
  background:
    radial-gradient(
      circle at top left,
      rgba(59, 130, 246, 0.22),
      transparent 55%
    ),
    radial-gradient(
      circle at bottom right,
      rgba(124, 58, 237, 0.22),
      transparent 60%
    ),
    rgba(2, 6, 23, 0.98);
}

.tm-summary__main {
  display: grid;
  gap: 6px;
}

.tm-summary__label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  opacity: 0.7;
}

.tm-summary__title {
  font-size: 18px;
  font-weight: 800;
}

.tm-summary__sub {
  font-size: 13px;
  opacity: 0.9;
}

.tm-summary__chips {
  margin-top: 4px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tm-summary__side {
  justify-self: flex-end;
  max-width: 260px;
}

.tm-summary__hint {
  padding: 10px 11px;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.96);
  border: 1px solid rgba(55, 65, 81, 0.9);
  font-size: 12px;
  line-height: 1.5;
}

.tm-summary__hintTitle {
  font-weight: 700;
  font-size: 12px;
  margin-bottom: 4px;
}

.tm-summary__hint ol {
  margin: 0;
  padding-left: 16px;
}

.tm-summary__hint li + li {
  margin-top: 2px;
}

/* jemný hover pro hlavní panely */

.tm-panel.tm-panel--step:hover {
  box-shadow:
    0 26px 58px rgba(15, 23, 42, 0.98),
    0 0 0 1px rgba(148, 163, 184, 0.4);
}

/* ---------------------------------------------------------
           TOPBAR – hlavička editoru
        --------------------------------------------------------- */

.tm-topbar {
  position: relative;
  z-index: 2;
  display: flex;
  gap: 24px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 18px 20px;
  border-radius: 22px;
  background:
    radial-gradient(
      circle at top left,
      rgba(37, 99, 235, 0.45),
      transparent 55%
    ),
    rgba(15, 23, 42, 0.96);
  border: 1px solid rgba(129, 140, 248, 0.6);
  box-shadow:
    0 24px 60px rgba(15, 23, 42, 0.95),
    0 0 0 1px rgba(15, 23, 42, 0.9);
  backdrop-filter: blur(16px);
}

.tm-topbar__left {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 720px;
}

.tm-topbar__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 14px;
}

/* logo + domů */

.tm-topbar__brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.tm-logo-sm {
  height: 86px;
  width: auto;
  max-width: 300px;
  opacity: 0.96;
  display: block;
}

/* titul + badge */

.tm-title {
  display: flex;
  align-items: center;
  gap: 14px;
}

.tm-title__badge {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: radial-gradient(circle at 30% 0, #4f46e5, #111827 60%);
  border: 1px solid rgba(129, 140, 248, 0.9);
  font-weight: 800;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #e5e7eb;
  box-shadow: 0 12px 28px rgba(79, 70, 229, 0.7);
}

.tm-title__text {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.tm-title__h {
  font-size: 20px;
  font-weight: 900;
  letter-spacing: 0.02em;
}

.tm-title__s {
  font-size: 13px;
  opacity: 0.85;
  margin-top: 2px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

/* tabs pro typy */

.tm-tabs--types {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.tm-tab {
  border-radius: 14px;
  padding: 9px 12px;
  border: 1px solid rgba(55, 65, 81, 0.9);
  background: rgba(2, 6, 23, 0.96);
  color: #e5e7eb;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition:
    border-color 0.15s ease,
    background 0.15s ease,
    transform 0.08s ease,
    box-shadow 0.15s ease;
}

.tm-tab--type {
  min-width: 170px;
}

.tm-tab__label {
  font-size: 13px;
  font-weight: 700;
}

.tm-tab__sub {
  font-size: 12px;
  opacity: 0.78;
}

.tm-tab.is-active {
  background: radial-gradient(
    circle at top left,
    rgba(79, 70, 229, 0.65),
    #020617 70%
  );
  border-color: rgba(129, 140, 248, 0.95);
  box-shadow: 0 14px 32px rgba(55, 65, 81, 0.9);
  transform: translateY(-1px);
}

.tm-tab:hover:not(.is-active) {
  border-color: rgba(148, 163, 184, 0.95);
  background: rgba(15, 23, 42, 0.98);
}

/* meta + akce v topbaru */

.tm-topbar__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
}

.tm-metaItem {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.tm-metaItem__label {
  font-size: 11px;
  opacity: 0.72;
}

.tm-metaItem__value {
  font-size: 13px;
  font-weight: 700;
}

.tm-topbar__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
}

/* ---------------------------------------------------------
           Tlačítka
        --------------------------------------------------------- */

.tm-btn {
  border-radius: 999px;
  padding: 9px 14px;
  border: 1px solid rgba(55, 65, 81, 0.9);
  background: rgba(2, 6, 23, 0.96);
  color: #e5e7eb;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    transform 0.08s ease,
    opacity 0.12s ease,
    box-shadow 0.12s ease;
}

.tm-btn--tiny {
  padding: 7px 11px;
  font-size: 12px;
}

.tm-btn--ghost {
  background: rgba(2, 6, 23, 0.9);
}

.tm-btn--primary {
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  border-color: #818cf8;
  color: #ffffff;
  box-shadow: 0 12px 30px rgba(79, 70, 229, 0.8);
}

.tm-btn--accent {
  background: linear-gradient(135deg, #10b981, #22c55e);
  border-color: #34d399;
  color: #022c22;
}

.tm-btn--danger {
  background: linear-gradient(135deg, #b91c1c, #ef4444);
  border-color: #f97373;
  color: #fee2e2;
}

.tm-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: #a5b4fc;
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.9);
}

.tm-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  box-shadow: none;
}

/* ---------------------------------------------------------
           Layout editoru – levý sticky panel + pravý obsah
        --------------------------------------------------------- */

.tm-shell--editor {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: 270px minmax(0, 1fr);
  gap: 22px;
  margin-top: 22px;
}

/* levý panel – kroky */

.tm-editorNav {
  position: sticky;
  top: 26px;
  align-self: flex-start;
  border-radius: 18px;
  background: rgba(2, 6, 23, 0.96);
  border: 1px solid rgba(55, 65, 81, 0.9);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.95);
  padding: 14px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: calc(100vh - 60px);
  backdrop-filter: blur(14px);
}

.tm-editorNav__title {
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  opacity: 0.9;
}

.tm-steps {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
  display: grid;
  gap: 8px;
  overflow-y: auto;
  padding-right: 4px;
}

.tm-steps::-webkit-scrollbar {
  width: 4px;
}

.tm-steps::-webkit-scrollbar-thumb {
  background: rgba(75, 85, 99, 0.9);
  border-radius: 999px;
}

.tm-step {
  border-radius: 14px;
}

.tm-step__btn {
  width: 100%;
  border: none;
  background: transparent;
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 9px 10px;
  border-radius: 14px;
  cursor: pointer;
  text-align: left;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    transform 0.08s ease,
    box-shadow 0.12s ease;
}

.tm-step__index {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: #111827;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
}

.tm-step__body {
  flex: 1;
}

.tm-step__title {
  font-size: 13px;
  font-weight: 700;
}

.tm-step__desc {
  font-size: 12px;
  opacity: 0.78;
}

.tm-step.is-active .tm-step__btn {
  background: rgba(15, 23, 42, 0.98);
  border: 1px solid #6366f1;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.9);
  transform: translateY(-1px);
}

.tm-step.is-done .tm-step__btn {
  background: rgba(22, 163, 74, 0.14);
  border: 1px solid #10b981;
}

.tm-editorNav__meta {
  margin-top: 8px;
  padding-top: 10px;
  border-top: 1px solid rgba(31, 41, 55, 0.9);
  display: grid;
  gap: 7px;
}

.tm-editorMetaRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}

.tm-code--small {
  font-size: 11px;
}

.tm-editorNav__debugToggle {
  margin-top: 4px;
}

/* toggle */

.tm-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 12px;
}

.tm-toggle__track {
  width: 34px;
  height: 19px;
  border-radius: 999px;
  background: #0b1120;
  border: 1px solid #4b5563;
  position: relative;
}

.tm-toggle__thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.8);
  transition: transform 0.15s ease;
}

.tm-toggle input {
  display: none;
}

.tm-toggle input:checked + .tm-toggle__track .tm-toggle__thumb {
  transform: translateX(13px);
}

.tm-toggle__label {
  opacity: 0.9;
}

/* pravý hlavní sloupec */

.tm-editorMain {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ---------------------------------------------------------
           Karty / panely / formuláře
        --------------------------------------------------------- */

.tm-card {
  border-radius: 20px;
  background:
    radial-gradient(
      circle at top left,
      rgba(37, 99, 235, 0.22),
      transparent 55%
    ),
    radial-gradient(
      circle at bottom right,
      rgba(124, 58, 237, 0.18),
      transparent 55%
    ),
    rgba(2, 6, 23, 0.96);
  border: 1px solid rgba(129, 140, 248, 0.6);
  box-shadow:
    0 22px 50px rgba(15, 23, 42, 0.95),
    0 0 0 1px rgba(15, 23, 42, 0.9);
  backdrop-filter: blur(16px);
}

.tm-panel {
  padding: 0;
  overflow: hidden;
}

.tm-panel__header {
  padding: 14px 18px 12px;
  border-bottom: 1px solid rgba(31, 41, 55, 0.9);
  background: rgba(2, 6, 23, 0.96);
}

.tm-panel__title {
  font-weight: 700;
  font-size: 15px;
}

.tm-panel__sub {
  font-size: 13px;
  opacity: 0.85;
  margin-top: 4px;
}

.tm-panel__body {
  padding: 16px 18px 18px;
  display: grid;
  gap: 14px;
}

.tm-panel__body--content {
  display: grid;
  gap: 16px;
}

.tm-grid2 {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 14px;
}

.tm-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.tm-field--full {
  grid-column: 1 / -1;
}

.tm-label {
  font-size: 12px;
  opacity: 0.85;
  font-weight: 600;
}

.tm-input,
.tm-select,
.tm-textarea {
  background: rgba(2, 6, 23, 0.96);
  border: 1px solid rgba(31, 41, 55, 0.9);
  color: #e5e7eb;
  border-radius: 12px;
  padding: 9px 11px;
  outline: none;
  font-size: 13px;
}

.tm-input:focus,
.tm-select:focus,
.tm-textarea:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 1px rgba(79, 70, 229, 0.7);
}

.tm-input--sm,
.tm-select--sm {
  padding: 7px 9px;
  font-size: 12px;
}

.tm-textarea {
  resize: vertical;
  min-height: 96px;
}

.tm-hint {
  font-size: 12px;
  opacity: 0.78;
  margin-top: 2px;
}

/* alerty */

.tm-alert {
  position: relative;
  margin-top: 14px;
  margin-bottom: 12px;
  padding: 12px 16px;
  border-radius: 16px;
  border: 1px solid rgba(59, 130, 246, 0.7);
  background: rgba(2, 6, 23, 0.96);
  display: flex;
  justify-content: space-between;
  gap: 12px;
  box-shadow: 0 14px 30px rgba(15, 23, 42, 0.85);
}

.tm-alert__title {
  font-weight: 700;
  font-size: 13px;
}

.tm-alert__text {
  font-size: 13px;
  opacity: 0.92;
}

.tm-alert__btn {
  border-radius: 999px;
  padding: 8px 11px;
  font-size: 12px;
  border: 1px solid rgba(55, 65, 81, 0.9);
  background: rgba(2, 6, 23, 0.96);
  color: #e5e7eb;
  cursor: pointer;
}

.tm-alert--error {
  border-color: rgba(239, 68, 68, 0.9);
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

/* chips + code */

.tm-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  border: 1px solid rgba(55, 65, 81, 0.9);
  background: rgba(2, 6, 23, 0.96);
}

.tm-pill--good {
  border-color: #10b981;
  color: #bbf7d0;
}

.tm-pill--warn {
  border-color: #f59e0b;
  color: #fed7aa;
}

.tm-pill--ghost {
  opacity: 0.9;
}

.tm-pill--tag {
  border-color: #6366f1;
  color: #c7d2fe;
}

.tm-pill--plan {
  border-color: #38bdf8;
  color: #e0f2fe;
}

.tm-code {
  background: rgba(2, 6, 23, 0.96);
  border: 1px solid rgba(31, 41, 55, 0.9);
  padding: 3px 7px;
  border-radius: 9px;
  font-size: 12px;
  font-family:
    ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono",
    "Courier New", monospace;
}

.tm-dot {
  opacity: 0.6;
}

/* mode summary */

.tm-modeSummary {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: 11px 13px;
  border-radius: 13px;
  border: 1px dashed rgba(55, 65, 81, 0.9);
  background: rgba(2, 6, 23, 0.96);
}

.tm-modeSummary__left {
  max-width: 520px;
}

.tm-modeSummary__title {
  font-weight: 700;
  font-size: 14px;
}

.tm-modeSummary__desc {
  font-size: 13px;
  opacity: 0.88;
  margin-top: 2px;
}

.tm-modeSummary__right {
  display: flex;
  flex-direction: column;
  gap: 7px;
  align-items: flex-end;
}

/* subpanely */

.tm-subpanel {
  padding: 0 0 13px 0;
}

.tm-subpanel__header {
  padding: 11px 15px 9px;
  border-bottom: 1px solid rgba(31, 41, 55, 0.9);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.tm-subpanel__title {
  font-weight: 700;
  font-size: 14px;
}

.tm-subpanel__sub {
  font-size: 13px;
  opacity: 0.85;
  margin-top: 2px;
}

.tm-subpanel__actions {
  display: flex;
  gap: 6px;
  align-items: center;
}

.tm-subpanel__footer {
  padding: 9px 15px 0;
}

/* bloky */

.tm-block {
  padding: 11px 15px 13px;
  border-bottom: 1px solid rgba(31, 41, 55, 0.9);
}

.tm-block:last-child {
  border-bottom: none;
}

.tm-block__header {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
  margin-bottom: 8px;
}

.tm-block__title {
  font-size: 14px;
  font-weight: 700;
}

.tm-block__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tm-block__footer {
  margin-top: 6px;
  font-size: 12px;
  opacity: 0.8;
}

/* checklist */

.tm-checklist {
  display: grid;
  gap: 7px;
}

.tm-checklist__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 6px;
}

/* kanban */

.tm-kanban {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
  margin-top: 4px;
}

.tm-kanban__col {
  border-radius: 13px;
  background: rgba(2, 6, 23, 0.96);
  border: 1px solid rgba(31, 41, 55, 0.9);
  padding: 9px 9px 10px;
}

.tm-kanban__colHeader {
  margin-bottom: 7px;
}

.tm-kanban__cards {
  display: grid;
  gap: 5px;
  margin-bottom: 6px;
}

.tm-kanban__card {
  border-radius: 9px;
  background: #030712;
  padding: 5px 6px;
  font-size: 12px;
}

/* tabulky */

.tm-tablewrap--editor {
  margin-top: 11px;
}

.tm-table--sheet {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.tm-table--sheet th,
.tm-table--sheet td {
  padding: 7px 9px;
  border-bottom: 1px solid rgba(31, 41, 55, 0.9);
}

.tm-tableIndex {
  opacity: 0.7;
}

.tm-tableHeadCell {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px;
  align-items: center;
}

/* preview */

.tm-previewGrid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 14px;
}

.tm-previewCard {
  padding: 16px;
  display: grid;
  gap: 9px;
}

.tm-previewCard__badge {
  font-size: 12px;
  font-weight: 700;
  opacity: 0.88;
}

.tm-previewCard__title {
  font-size: 17px;
  font-weight: 800;
}

.tm-previewCard__subtitle {
  font-size: 13px;
  opacity: 0.86;
}

.tm-previewCard__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.tm-previewCard__desc {
  font-size: 13px;
  opacity: 0.92;
}

.tm-previewCard__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}

.tm-previewDetails {
  padding: 11px 13px 13px;
  display: grid;
  gap: 11px;
}

.tm-previewDetails__section {
  border-radius: 13px;
  background: rgba(2, 6, 23, 0.96);
  border: 1px solid rgba(31, 41, 55, 0.9);
  padding: 9px 10px 10px;
}

.tm-previewDetails__title {
  font-weight: 700;
  font-size: 13px;
}

.tm-previewDetails__body {
  margin-top: 4px;
  font-size: 13px;
}

.tm-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 6px;
}

.tm-list__item {
  padding: 7px 8px;
  border-radius: 9px;
  background: rgba(2, 6, 23, 0.96);
  border: 1px solid rgba(31, 41, 55, 0.9);
}

.tm-list__title {
  font-weight: 700;
  font-size: 13px;
}

.tm-list__sub {
  font-size: 12px;
  opacity: 0.82;
  margin-top: 2px;
}

/* cena */

.tm-displayPrice {
  padding: 9px 10px;
  border-radius: 13px;
  background: rgba(2, 6, 23, 0.96);
  border: 1px solid rgba(31, 41, 55, 0.9);
}

.tm-displayPrice__value {
  font-weight: 800;
  font-size: 16px;
}

.tm-displayPrice__sub {
  font-size: 12px;
  opacity: 0.85;
  margin-top: 2px;
}

/* empty states */

.tm-empty {
  padding: 11px 13px;
  font-size: 13px;
  opacity: 0.85;
}

/* mini meta */

.tm-miniMeta {
  display: grid;
  gap: 7px;
  font-size: 13px;
}

.tm-miniMeta__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.tm-muted {
  opacity: 0.78;
}

.tm-strong {
  font-weight: 700;
}

.tm-good {
  color: #4ade80;
  font-weight: 700;
}

/* debug panel */

.tm-panel--debug {
  font-size: 12px;
}

.tm-debugBody {
  padding: 9px 11px;
  max-height: 420px;
  overflow-y: auto;
  background: rgba(2, 6, 23, 0.96);
  border-radius: 13px;
  border: 1px solid rgba(31, 41, 55, 0.9);
}

.tm-debugPre {
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
  opacity: 0.96;
}

/* ---------------------------------------------------------
           LAUNCHER – luxusní startovní dlaždice (step "launcher")
        --------------------------------------------------------- */

.tm-launcherGrid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.tm-launchTile {
  position: relative;
  border-radius: 18px;
  padding: 16px 15px 14px;
  border: 1px solid rgba(55, 65, 81, 0.9);
  background:
    radial-gradient(
      circle at top left,
      rgba(59, 130, 246, 0.38),
      transparent 58%
    ),
    radial-gradient(
      circle at bottom right,
      rgba(16, 185, 129, 0.25),
      transparent 60%
    ),
    #020617;
  color: #e5e7eb;
  cursor: pointer;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 12px;
  align-items: flex-start;
  text-align: left;
  overflow: hidden;
  box-shadow:
    0 18px 40px rgba(15, 23, 42, 0.9),
    0 0 0 1px rgba(15, 23, 42, 0.9);
  transition:
    transform 0.16s ease,
    box-shadow 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease;
}

.tm-launchTile::after {
  content: "";
  position: absolute;
  inset: -20%;
  background: radial-gradient(
    circle at 0 0,
    rgba(249, 250, 251, 0.18),
    transparent 55%
  );
  opacity: 0;
  transition: opacity 0.16s ease;
}

.tm-launchTile:hover {
  transform: translateY(-3px) scale(1.01);
  border-color: #a5b4fc;
  box-shadow:
    0 26px 60px rgba(15, 23, 42, 0.98),
    0 0 0 1px rgba(129, 140, 248, 0.9);
}

.tm-launchTile:hover::after {
  opacity: 1;
}

.tm-launchTile__icon {
  width: 46px;
  height: 46px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  font-size: 24px;
  background: radial-gradient(
    circle at 30% 0,
    rgba(248, 250, 252, 0.15),
    transparent 60%
  );
  border: 1px solid rgba(148, 163, 184, 0.7);
  box-shadow: 0 12px 26px rgba(15, 23, 42, 0.95);
}

.tm-launchTile__body {
  display: grid;
  gap: 6px;
}

.tm-launchTile__title {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.01em;
}

.tm-launchTile__sub {
  font-size: 13px;
  opacity: 0.88;
}

.tm-launchTile__meta {
  margin-top: 4px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* ---------------------------------------------------------
           Busy overlay + toasty
        --------------------------------------------------------- */

.tm-busyOverlay {
  position: fixed;
  inset: 0;
  z-index: 999;
  background: rgba(15, 23, 42, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(8px);
}

.tm-busyBox {
  background: rgba(2, 6, 23, 0.98);
  border-radius: 18px;
  padding: 22px 28px;
  text-align: center;
  border: 1px solid #6366f1;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.95);
}

.tm-busySpinner {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 3px solid rgba(55, 65, 81, 0.9);
  border-top-color: #e5e7eb;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 9px;
}

.tm-busyText {
  font-size: 13px;
  opacity: 0.92;
}

.tm-toasts {
  position: fixed;
  bottom: 22px;
  right: 22px;
  z-index: 1200;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.tm-toast {
  padding: 11px 15px;
  border-radius: 13px;
  font-size: 13px;
  font-weight: 600;
  backdrop-filter: blur(12px);
  min-width: 220px;
  max-width: 360px;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.95);
}

.tm-toast--good {
  background: rgba(16, 185, 129, 0.22);
  border: 1px solid #22c55e;
}

.tm-toast--warn {
  background: rgba(245, 158, 11, 0.22);
  border: 1px solid #fbbf24;
}

.tm-toast--bad {
  background: rgba(239, 68, 68, 0.22);
  border: 1px solid #f97373;
}

/* animace */

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* ---------------------------------------------------------
           Responsive
        --------------------------------------------------------- */

@media (max-width: 1100px) {
  .tm-shell--editor {
    grid-template-columns: minmax(0, 1fr);
  }

  .tm-editorNav {
    position: static;
    max-height: none;
    order: -1;
    margin-bottom: 10px;
  }

  .tm-editorMain {
    order: 0;
  }

  .tm-panel--summary .tm-panel__body {
    grid-template-columns: minmax(0, 1fr);
  }

  .tm-summary__side {
    justify-self: stretch;
    max-width: none;
  }

  .tm-launcherGrid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .tm-page {
    padding: 18px 16px 26px;
    font-size: 14px;
  }

  .tm-topbar {
    flex-direction: column;
    align-items: flex-start;
    padding: 14px 15px;
    gap: 14px;
  }

  .tm-topbar__brand {
    width: 100%;
    justify-content: flex-start;
    flex-wrap: wrap;
    row-gap: 8px;
  }

  .tm-logo-sm {
    height: 56px;
  }

  .tm-topbar__left {
    width: 100%;
  }

  .tm-topbar__right {
    align-items: flex-start;
    width: 100%;
  }

  .tm-topbar__actions {
    width: 100%;
    justify-content: flex-start;
    flex-wrap: wrap;
  }

  .tm-grid2 {
    grid-template-columns: minmax(0, 1fr);
  }

  .tm-previewGrid {
    grid-template-columns: minmax(0, 1fr);
  }

  .tm-modeSummary {
    flex-direction: column;
    align-items: flex-start;
  }

  .tm-modeSummary__right {
    width: 100%;
    align-items: flex-start;
  }

  .tm-launcherGrid {
    grid-template-columns: minmax(0, 1fr);
  }

  .tm-toasts {
    right: 10px;
    left: 10px;
    align-items: stretch;
  }

  .tm-toast {
    width: 100%;
    max-width: none;
  }
}
</style>
