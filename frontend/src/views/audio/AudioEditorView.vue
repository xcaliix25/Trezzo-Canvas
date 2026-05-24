<template>
  <div class="tm-audio">
    <audio
      ref="audioEl"
      preload="metadata"
      class="tm-audio__native"
      @loadedmetadata="onAudioLoadedMetadata"
      @play="onAudioPlayWrapped"
      @pause="onAudioPauseWrapped"
      @ended="onAudioEndedWrapped"
    ></audio>

    <header class="tm-audio__topbar">
      <div class="tm-audio__topbarLeft">
        <button class="tm-btn tm-btn--ghost" type="button" @click="goBack">
          ← Zpět
        </button>

        <div class="tm-audio__brand">
          <div class="tm-audio__logo">🎧</div>
          <div class="tm-audio__brandText">
            <div class="tm-audio__eyebrow">TREZZO STUDIO</div>
            <input
              v-model="projectTitle"
              class="tm-audio__titleInput"
              type="text"
              placeholder="Bez názvu projektu"
            />
          </div>
        </div>
      </div>

      <div class="tm-audio__topbarCenter">
        <div class="tm-audio__stats">
          <span class="tm-pill">{{ projectType.value }}</span>
          <span class="tm-pill">{{ tracks.length }} stop</span>
          <span class="tm-pill">{{ totalClips }} klipů</span>
          <span class="tm-pill">{{ projectDurationLabel }}</span>
          <span class="tm-pill" v-if="backendBusy">Sync…</span>
          <span class="tm-pill" v-else-if="backendProjectLoaded"
            >Backend načten</span
          >
        </div>
      </div>

      <div class="tm-audio__topbarRight">
        <button
          class="tm-btn tm-btn--ghost"
          type="button"
          @click="toggleMeters"
        >
          {{ showMeters ? "Skrýt metry" : "Zobrazit metry" }}
        </button>
        <button class="tm-btn tm-btn--ghost" type="button" @click="saveProject">
          Uložit
        </button>
        <button
          class="tm-btn tm-btn--success"
          type="button"
          @click="goToFinalize"
        >
          🚀 Dokončit projekt
        </button>
        <button
          class="tm-btn tm-btn--primary"
          type="button"
          @click="exportProject"
        >
          Export
        </button>
      </div>
    </header>

    <div class="tm-audio__transport">
      <div class="tm-audio__transportLeft">
        <button class="tm-iconBtn" type="button" @click="toStart">⏮</button>
        <button
          class="tm-iconBtn tm-iconBtn--play"
          type="button"
          @click="togglePlayback"
        >
          {{ isPlaying ? "⏸" : "▶" }}
        </button>
        <button class="tm-iconBtn" type="button" @click="stopPlayback">
          ⏹
        </button>
        <button class="tm-iconBtn" type="button" @click="stepBackward">
          ↶
        </button>
        <button class="tm-iconBtn" type="button" @click="stepForward">↷</button>

        <div class="tm-audio__timebox">
          <div class="tm-audio__timeMain">{{ playheadLabel }}</div>
          <div class="tm-audio__timeSub">Přehrávací hlava</div>
        </div>
      </div>

      <div class="tm-audio__transportCenter">
        <label class="tm-audio__zoom">
          <span>Zoom</span>
          <input v-model="zoom" type="range" min="50" max="200" step="10" />
          <strong>{{ zoom }}%</strong>
        </label>

        <label class="tm-audio__master">
          <span>Hlavní výstup</span>
          <input
            v-model="masterVolume"
            type="range"
            min="0"
            max="100"
            step="1"
            @input="applyMasterEqToGraph"
          />
          <strong>{{ masterVolume }}%</strong>
        </label>
      </div>

      <div class="tm-audio__transportRight">
        <div class="tm-audio__transportMeta">
          <span class="tm-pill">Vzorkování: 48 kHz</span>
          <span class="tm-pill">Bitová hloubka: 24-bit</span>
          <span class="tm-pill">Formát: WAV / MP3</span>
        </div>
      </div>
    </div>

    <div class="tm-audio__workspace">
      <aside class="tm-audio__sidebar">
        <div class="tm-panel">
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">Knihovna</div>
              <h3>Soubory</h3>
            </div>

            <div class="tm-panel__actions">
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="openFilePicker"
              >
                + Import
              </button>

              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="importFromUrl"
              >
                URL
              </button>
            </div>

            <input
              ref="fileInput"
              type="file"
              accept="audio/*"
              multiple
              style="display: none"
              @change="handleFiles"
            />
          </div>

          <div class="tm-search">
            <input
              v-model="assetSearch"
              class="tm-search__input"
              type="text"
              placeholder="Hledat audio, mluvené slovo, hudbu..."
            />
          </div>

          <div class="tm-assets" @dragover.prevent @drop.prevent="handleDrop">
            <button
              v-for="asset in filteredAssets"
              :key="asset.id"
              class="tm-asset"
              :class="{ 'is-active': selectedAsset?.id === asset.id }"
              type="button"
              @click="selectAsset(asset)"
            >
              <div class="tm-asset__icon">{{ asset.icon }}</div>
              <div class="tm-asset__body">
                <div class="tm-asset__name">{{ asset.name }}</div>
                <div class="tm-asset__meta">
                  {{ asset.kind }} • {{ asset.duration }} •
                  {{ asset.bpm || "—" }}
                </div>
              </div>
              <span class="tm-asset__actions">
                <button
                  class="tm-asset__delete"
                  type="button"
                  title="Smazat soubor"
                  aria-label="Smazat soubor"
                  @click.stop="removeAsset(asset)"
                >
                  🗑
                </button>
              </span>
            </button>

            <div v-if="!filteredAssets.length" class="tm-empty">
              Žádné assety neodpovídají filtru.
            </div>
          </div>
        </div>

        <div class="tm-panel tm-panel--preview">
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">Preview</div>
              <h3>Náhled souboru</h3>
            </div>
          </div>

          <template v-if="selectedAsset">
            <div class="tm-audioPreview">
              <div class="tm-audioPreview__head">
                <div>
                  <div class="tm-audioPreview__name">
                    {{ selectedAsset.name }}
                  </div>
                  <div class="tm-audioPreview__meta">
                    {{ selectedAsset.kind }} •
                    {{ selectedAsset.duration || "—" }}
                  </div>
                </div>

                <button
                  class="tm-btn tm-btn--ghost tm-btn--sm"
                  type="button"
                  @click="togglePlayback"
                >
                  {{ isPlaying ? "Pauza" : "Přehrát" }}
                </button>
              </div>

              <div class="tm-waveform">
                <span
                  v-for="(bar, index) in waveformBars"
                  :key="`${selectedAsset.id}-${index}`"
                  class="tm-waveform__bar"
                  :style="{ height: `${Math.max(8, Math.round(bar * 100))}%` }"
                ></span>
              </div>

              <div class="tm-audioPreview__footer">
                <span class="tm-pill">Pozice: {{ playheadLabel }}</span>
                <span class="tm-pill"
                  >Zdroj: {{ selectedAsset.sourceLabel || "—" }}</span
                >
              </div>

              <div v-if="previewError" class="tm-empty">
                {{ previewError }}
              </div>
            </div>
          </template>

          <div v-else class="tm-empty">
            Vyber soubor v knihovně a zobrazí se waveform náhled.
          </div>
        </div>

        <div class="tm-panel">
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">Rychlé nástroje</div>
              <h3>Akce</h3>
            </div>
          </div>

          <div class="tm-quickGrid">
            <button
              class="tm-quickCard"
              type="button"
              @click="openSpeechImportMenu()"
            >
              🎙 Import mluveného slova
            </button>
            <button
              class="tm-quickCard"
              type="button"
              @click="loadStudioPresetWithDemo('podcast')"
            >
              🎧 Podcast intro
            </button>
            <button
              class="tm-quickCard"
              type="button"
              @click="loadStudioPresetWithDemo('audiobook')"
            >
              📚 Audiokniha kapitola
            </button>
            <button
              class="tm-quickCard"
              type="button"
              @click="openExternalAudioSource('gutenberg')"
            >
              📖 Texty zdarma pro audioknihy
            </button>
            <button
              class="tm-quickCard"
              type="button"
              @click="loadStudioPresetWithDemo('beat')"
            >
              🥁 Beat / loop
            </button>
            <button
              class="tm-quickCard"
              type="button"
              @click="splitClipAtPlayhead"
            >
              ✂ Rozdělit klip
            </button>
            <button
              class="tm-quickCard"
              type="button"
              @click="applyStudioMasterPreset('voice')"
            >
              🎚 Voice master
            </button>
            <button
              class="tm-quickCard"
              type="button"
              @click="openExternalAudioSource('pixabay')"
            >
              🎵 Pixabay Music
            </button>
            <button
              class="tm-quickCard"
              type="button"
              @click="openExternalAudioSource('mixkit')"
            >
              🎛 Mixkit Audio
            </button>
            <button
              class="tm-quickCard"
              type="button"
              @click="openExternalAudioSource('freesound')"
            >
              🔊 Freesound
            </button>
          </div>
        </div>
      </aside>
      <main class="tm-audio__main">
        <AudiobookWorkspace
          v-if="String(projectType || '').toLowerCase() === 'audiobook'"
          :project-title="projectTitle"
          :project-duration-label="projectDurationLabel"
          :tracks="tracks"
          :total-tracks="tracks.length"
          :total-clips="totalClips"
          :chapters="audiobookChapters"
          :active-chapter="activeAudiobookChapter"
          :book-meta="audiobookBookMeta"
          @activate-mode="loadStudioPresetWithDemo('audiobook')"
          @load-audiobook-preset="loadStudioPresetWithDemo('audiobook')"
          @apply-chapter-to-project="applyActiveChapterToProject"
          @add-chapter="addAudiobookChapter"
          @remove-active-chapter="removeActiveAudiobookChapter"
          @select-chapter="selectAudiobookChapter"
          @update-book-meta="updateAudiobookBookMeta"
          @update-active-chapter="updateActiveAudiobookChapter"
        />
        <AudioCanvas
          v-else
          :tracks="tracks"
          :selectedTrackId="selectedTrackId"
          :selectedClip="selectedClip"
          :showMeters="showMeters"
          :playheadStyle="playheadStyle"
          :rulerTicks="rulerTicks"
          :projectDuration="projectDuration"
          :projectDurationLabel="projectDurationLabel"
          :zoom="zoom"
          :dropTrackId="dropTrackId"
          :clipStyle="clipStyle"
          :formatSeconds="formatSeconds"
          :masterVolume="masterVolume"
          :masterMeterLevel="masterMeterLevel"
          :masterPeakLevel="masterPeakLevel"
          :masterRmsLevel="masterRmsLevel"
          :masterLow="masterLow"
          :masterMid="masterMid"
          :masterHigh="masterHigh"
          :masterFx="masterFx"
          @select-track="selectTrack"
          @select-clip="selectClip"
          @track-drag-enter="handleTrackDragEnter"
          @track-drag-leave="handleTrackDragLeave"
          @track-drop="handleTrackDrop"
          @clip-drag-start="handleClipDragStart"
          @clip-trim-start="handleClipTrimStart"
          @track-arm="toggleTrackArm"
          @track-solo="toggleTrackSolo"
          @track-mute="toggleTrackMute"
          @track-level="setTrackLevel"
          @track-pan="setTrackPan"
          @track-eq="setTrackEq"
          @track-output="setTrackOutput"
          @track-fx-open="openTrackFx"
          @master-volume="setMasterVolumeValue"
          @master-eq="setMasterEq"
          @master-fx-open="openMasterFx"
        />
        <!-- TM_AUDIOCANVAS_WIRE_V4 -->

        <!-- TM_AUDIO_DRUM_PADS_V1 -->
        <section v-if="false" class="tm-audio__bottom tm-audio__bottom--drums">
          <div class="tm-panel tm-panel--bottom tm-drumPanel">
            <div class="tm-panel__head">
              <div>
                <div class="tm-panel__eyebrow">Beat tools</div>
                <h3>Drum pads</h3>
              </div>
              <div class="tm-drumPanel__meta">
                <span class="tm-pill">WebAudio</span>
                <span class="tm-pill">Kick / Snare / Hat / Clap</span>
              </div>
            </div>

            <div class="tm-drumPanel__grid">
              <button
                v-for="pad in drumPads"
                :key="pad.id"
                class="tm-drumPad"
                :class="{ 'is-active': activeDrumPads.includes(pad.id) }"
                type="button"
                @click="triggerDrumPad(pad.id)"
              >
                <span class="tm-drumPad__emoji">{{ pad.emoji }}</span>
                <span class="tm-drumPad__name">{{ pad.label }}</span>
                <span class="tm-drumPad__meta">{{ pad.keyHint }}</span>
              </button>
            </div>
          </div>
        </section>

        <section v-if="false" class="tm-audio__bottom tm-audio__bottom--piano">
          <div class="tm-panel tm-panel--bottom tm-pianoPanel">
            <div class="tm-panel__head">
              <div>
                <div class="tm-panel__eyebrow">Instrument</div>
                <h3>Piano klaviatura</h3>
              </div>
              <div class="tm-pianoPanel__meta">
                <span class="tm-pill">WebAudio synth</span>
                <span class="tm-pill">QWERTY klávesy</span>
              </div>
            </div>

            <div class="tm-pianoPanel__keys">
              <button
                v-for="key in pianoKeys"
                :key="key.note"
                class="tm-pianoKey"
                :class="{
                  'is-black': key.isSharp,
                  'is-active': activePianoNotes.includes(key.note),
                }"
                type="button"
                @mousedown.prevent="playPianoNote(key.note)"
                @mouseup.prevent="stopPianoNote(key.note)"
                @mouseleave="stopPianoNote(key.note)"
              >
                <span class="tm-pianoKey__bind">{{ key.bind }}</span>
                <span class="tm-pianoKey__note">{{ key.note }}</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <aside class="tm-audio__inspector">
        <!-- TM_AUDIOEDITOR_INSPECTOR_TABS_V1 -->
        <div class="tm-panel tm-panel--inspectorTabs">
          <div
            class="tm-inspectorTabs"
            role="tablist"
            aria-label="Inspector menu"
          >
            <button
              class="tm-inspectorTabs__btn"
              :class="{
                'is-active':
                  activeInspectorTab === 'clip' ||
                  activeInspectorTab === 'track' ||
                  activeInspectorTab === 'fx',
              }"
              type="button"
              @click="activeInspectorTab = 'clip'"
            >
              Inspector
            </button>

            <button
              class="tm-inspectorTabs__btn"
              :class="{ 'is-active': activeInspectorTab === 'ai' }"
              type="button"
              @click="activeInspectorTab = 'ai'"
            >
              AI
            </button>
            <button
              class="tm-inspectorTabs__btn"
              :class="{ 'is-active': activeInspectorTab === 'project' }"
              type="button"
              @click="activeInspectorTab = 'project'"
            >
              Projekt
            </button>
          </div>
        </div>

        <div
          v-show="
            activeInspectorTab === 'clip' ||
            activeInspectorTab === 'track' ||
            activeInspectorTab === 'fx'
          "
          class="tm-panel"
        >
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">Inspektor</div>
              <h3>Nastavení klipu</h3>
            </div>
          </div>

          <template v-if="selectedClip">
            <div class="tm-form">
              <label class="tm-field">
                <span>Název klipu</span>
                <input v-model="selectedClip.name" type="text" />
              </label>

              <label class="tm-field">
                <span>Start</span>
                <input
                  v-model.number="selectedClip.start"
                  type="number"
                  min="0"
                  step="0.1"
                />
              </label>

              <label class="tm-field">
                <span>Konec</span>
                <input
                  v-model.number="selectedClip.end"
                  type="number"
                  min="0"
                  step="0.1"
                />
              </label>

              <label class="tm-field">
                <span>Zesílení</span>
                <input
                  v-model.number="selectedClip.gain"
                  type="range"
                  min="-24"
                  max="12"
                  step="1"
                />
                <strong>{{ selectedClip.gain }} dB</strong>
              </label>

              <label class="tm-field">
                <span>Nájezd</span>
                <input
                  v-model.number="selectedClip.fadeIn"
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                />
                <strong>{{ selectedClip.fadeIn.toFixed(1) }} s</strong>
              </label>

              <label class="tm-field">
                <span>Dojezd</span>
                <input
                  v-model.number="selectedClip.fadeOut"
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                />
                <strong>{{ selectedClip.fadeOut.toFixed(1) }} s</strong>
              </label>
            </div>
          </template>

          <div v-else class="tm-empty">
            Vyber klip v timeline a zobrazí se jeho nastavení.
          </div>

          <div
            v-if="selectedTrack"
            class="tm-panel__head"
            style="margin-top: 8px"
          >
            <div>
              <div class="tm-panel__eyebrow">Stopa</div>
              <h3>Vybraná stopa</h3>
            </div>
          </div>

          <template v-if="selectedTrack">
            <div class="tm-inspectorList">
              <div class="tm-inspectorRow">
                <span>Název</span>
                <strong>{{ selectedTrack.name }}</strong>
              </div>
              <div class="tm-inspectorRow">
                <span>Typ</span>
                <strong>{{ selectedTrack.type }}</strong>
              </div>
              <div class="tm-inspectorRow">
                <span>Úroveň</span>
                <strong>{{ selectedTrack.level }}%</strong>
              </div>
              <div class="tm-inspectorRow">
                <span>Klipů</span>
                <strong>{{ selectedTrack.clips.length }}</strong>
              </div>
            </div>
          </template>

          <div
            v-if="activeInspectorTab === 'fx'"
            class="tm-panel tm-panel--fxInline"
            style="margin-top: 8px"
          >
            <AudioFxInspector
              :open="activeInspectorTab === 'fx'"
              :target-type="fxInspectorTargetType"
              :track-name="fxInspectorTrackName"
              :slot-index="fxInspectorSlotIndex"
              :fx="fxInspectorCurrentFx"
              @close="closeFxInspector"
              @remove="removeFxFromInspector"
              @update:fx="updateFxFromInspector"
            />
          </div>
        </div>

        <div v-show="false" class="tm-panel">
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">Stopa</div>
              <h3>Stopa</h3>
            </div>
          </div>

          <template v-if="selectedTrack">
            <div class="tm-inspectorList">
              <div class="tm-inspectorRow">
                <span>Název</span>
                <strong>{{ selectedTrack.name }}</strong>
              </div>
              <div class="tm-inspectorRow">
                <span>Typ</span>
                <strong>{{ selectedTrack.type }}</strong>
              </div>
              <div class="tm-inspectorRow">
                <span>Úroveň</span>
                <strong>{{ selectedTrack.level }}%</strong>
              </div>
              <div class="tm-inspectorRow">
                <span>Klipů</span>
                <strong>{{ selectedTrack.clips.length }}</strong>
              </div>
            </div>
          </template>
        </div>

        <div v-show="false" class="tm-panel tm-panel--fxHidden">
          <AudioFxInspector
            :open="activeInspectorTab === 'fx'"
            :target-type="fxInspectorTargetType"
            :track-name="fxInspectorTrackName"
            :slot-index="fxInspectorSlotIndex"
            :fx="fxInspectorCurrentFx"
            @close="closeFxInspector"
            @remove="removeFxFromInspector"
            @update:fx="updateFxFromInspector"
          />
        </div>

        <div v-show="activeInspectorTab === 'project'" class="tm-panel">
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">Backend projekt</div>
              <h3>Projekt</h3>
            </div>

            <div class="tm-panel__actions">
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="loadBackendProjectCurrent"
              >
                Obnovit
              </button>
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="saveProject"
              >
                Uložit
              </button>
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="exportProject"
              >
                Render
              </button>
            </div>
          </div>

          <div class="tm-inspectorList">
            <div class="tm-inspectorRow">
              <span>Project ID</span>
              <strong>{{
                backendProjectId || String(route?.query?.projectId || "—")
              }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Název projektu</span>
              <strong>{{
                backendProjectMeta?.title ||
                backendCurrentMeta?.doc?.bookMeta?.title ||
                projectTitle ||
                "—"
              }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Typ projektu</span>
              <strong>{{
                backendProjectMeta?.kind || projectType || "—"
              }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Document ID</span>
              <strong>{{ backendProjectMeta?.documentId || "—" }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Current verze</span>
              <strong>{{
                backendProjectMeta?.currentVersion ??
                backendCurrentMeta?.version ??
                0
              }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Visibility</span>
              <strong>{{
                backendCurrentMeta?.doc?.publishMeta?.visibility ||
                backendProjectMeta?.doc?.publishMeta?.visibility ||
                "private"
              }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Poslední formát</span>
              <strong>{{
                backendCurrentMeta?.doc?.output?.lastFormat ||
                backendProjectMeta?.doc?.output?.lastFormat ||
                "—"
              }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Naposled exportováno</span>
              <strong>{{
                backendCurrentMeta?.doc?.output?.lastExportedAt
                  ? String(backendCurrentMeta.doc.output.lastExportedAt)
                      .replace("T", " ")
                      .slice(0, 19)
                  : backendProjectMeta?.doc?.output?.lastExportedAt
                    ? String(backendProjectMeta.doc.output.lastExportedAt)
                        .replace("T", " ")
                        .slice(0, 19)
                    : "—"
              }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Backend načten</span>
              <strong>{{ backendProjectLoaded ? "Ano" : "Ne" }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Stav</span>
              <strong>{{
                backendBusy ? "Probíhá synchronizace" : "Připraveno"
              }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Poslední save</span>
              <strong>{{
                backendLastSavedAt
                  ? backendLastSavedAt.replace("T", " ").slice(0, 19)
                  : "—"
              }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Poslední render job</span>
              <strong>{{ backendLastRenderJobId || "—" }}</strong>
            </div>

            <div class="tm-panel__head" style="margin-top: 14px">
              <div>
                <div class="tm-panel__eyebrow">Historie</div>
                <h3>Poslední verze</h3>
              </div>

              <div class="tm-panel__actions">
                <button
                  class="tm-btn tm-btn--ghost tm-btn--sm"
                  type="button"
                  @click="loadBackendVersions"
                >
                  Obnovit verze
                </button>
              </div>
            </div>

            <div v-if="backendVersionsLoading" class="tm-empty">
              Načítám historii verzí…
            </div>

            <div v-else-if="backendVersions.length" class="tm-inspectorList">
              <div
                v-for="version in backendVersions"
                :key="version._id || version.version"
                class="tm-inspectorRow"
              >
                <span>
                  v{{ version.version || "?" }}
                  <small
                    v-if="
                      Number(version.version || 0) ===
                      Number(backendProjectMeta?.currentVersion || 0)
                    "
                  >
                    • current
                  </small>
                  <small v-if="version.createdAt">
                    •
                    {{
                      String(version.createdAt).replace("T", " ").slice(0, 19)
                    }}
                  </small>
                </span>
                <strong>
                  {{ Number(version.sizeBytes || 0).toLocaleString("cs-CZ") }} B
                </strong>
              </div>
            </div>

            <div v-else class="tm-empty">Zatím nejsou uložené žádné verze.</div>

            <div class="tm-inspectorRow">
              <span>Tracky</span>
              <strong>{{ tracks.length }}</strong>
            </div>

            <div class="tm-inspectorRow">
              <span>Klipy</span>
              <strong>{{ totalClips }}</strong>
            </div>
          </div>

          <div class="tm-panel__head" style="margin-top: 14px">
            <div>
              <div class="tm-panel__eyebrow">Render</div>
              <h3>Render joby</h3>
            </div>

            <div class="tm-panel__actions">
              <button
                class="tm-btn tm-btn--ghost tm-btn--sm"
                type="button"
                @click="loadBackendRenderJobs"
              >
                Obnovit rendery
              </button>
            </div>
          </div>

          <div v-if="backendRenderJobsLoading" class="tm-empty">
            Načítám render joby…
          </div>

          <div v-else-if="backendRenderJobs.length" class="tm-inspectorList">
            <div
              v-for="job in backendRenderJobs"
              :key="job._id || job.createdAt"
              class="tm-inspectorRow"
            >
              <span>
                {{ String(job.format || "mp3").toUpperCase() }}
                <small v-if="job.status">• {{ job.status }}</small>
                <small v-if="job.createdAt">
                  • {{ String(job.createdAt).replace("T", " ").slice(0, 19) }}
                </small>
              </span>
              <strong> {{ Number(job.progress || 0) }}% </strong>
            </div>
          </div>

          <div v-else class="tm-empty">Zatím nejsou žádné render joby.</div>

          <div v-if="previewError" class="tm-empty" style="margin-top: 12px">
            {{ previewError }}
          </div>
        </div>

        <div v-show="activeInspectorTab === 'ai'" class="tm-panel">
          <div class="tm-panel__head">
            <div>
              <div class="tm-panel__eyebrow">AI nástroje</div>
              <h3>Vylepšení</h3>
            </div>
          </div>

          <div class="tm-aiList">
            <button class="tm-aiAction" type="button">
              ✨ Automaticky vyčistit hlas
            </button>
            <button class="tm-aiAction" type="button">
              📝 Vygenerovat přepis
            </button>
            <button class="tm-aiAction" type="button">
              🧠 Detekovat ticho
            </button>
            <button class="tm-aiAction" type="button">📚 Kapitoly</button>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import AudioCanvas from "./AudioCanvas.vue";
import AudioFxInspector from "./AudioFxInspector.vue";
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import audioEditorApi from "@/api/audioEditorApi.js";
import AudiobookWorkspace from "@/views/audio/AudiobookWorkspace.vue";

const router = useRouter();
const route = useRoute();

function goToFinalize() {
  const pid =
    backendProjectId.value ||
    route?.query?.projectId ||
    route?.params?.projectId ||
    "";

  router.push({
    path: "/creator-studio/finalize",
    query: {
      editor: "audio",
      projectId: pid || undefined,
    },
  });
}

const TM_AUDIO_LOCAL_DRAFT_V1 = "trezzo.audioEditor.localDraft.v1";
const TM_AUDIO_ASSET_DB = "trezzoAudioEditorAssets";
const TM_AUDIO_ASSET_STORE = "audioFiles";

const audiobookBookMeta = ref({
  title: "",
  author: "",
  narrator: "",
  language: "cs-CZ",
  description: "",
});

const audiobookChapters = ref([
  {
    id: "chapter-1",
    order: 1,
    title: "Kapitola 1",
    note: "Úvod kapitoly",
    status: "draft",
    script: "",
  },
]);

const activeAudiobookChapterId = ref("chapter-1");

const activeAudiobookChapter = computed(() => {
  const list = Array.isArray(audiobookChapters.value)
    ? audiobookChapters.value
    : [];
  return (
    list.find(
      (item) =>
        String(item?.id || "") === String(activeAudiobookChapterId.value || ""),
    ) ||
    list[0] ||
    null
  );
});

function addAudiobookChapter() {
  const list = Array.isArray(audiobookChapters.value)
    ? [...audiobookChapters.value]
    : [];
  const nextOrder = list.length + 1;
  const chapter = {
    id: `chapter-${Date.now()}`,
    order: nextOrder,
    title: `Kapitola ${nextOrder}`,
    note: "Nová kapitola",
    status: "draft",
    script: "",
  };
  list.push(chapter);
  audiobookChapters.value = list;
  activeAudiobookChapterId.value = chapter.id;
}

function removeActiveAudiobookChapter() {
  const currentId = String(activeAudiobookChapterId.value || "");
  const next = (
    Array.isArray(audiobookChapters.value) ? audiobookChapters.value : []
  )
    .filter((item) => String(item?.id || "") !== currentId)
    .map((item, index) => ({
      ...item,
      order: index + 1,
    }));
  audiobookChapters.value = next;
  activeAudiobookChapterId.value = next[0]?.id || "";
}

function selectAudiobookChapter(id) {
  activeAudiobookChapterId.value = String(id || "");
}

function updateAudiobookBookMeta(key, value) {
  const k = String(key || "");
  audiobookBookMeta.value = {
    ...audiobookBookMeta.value,
    [k]: value,
  };
  if (k === "title" && String(value || "").trim()) {
    projectTitle.value = String(value || "");
  }
}

function updateActiveAudiobookChapter(key, value) {
  const currentId = String(activeAudiobookChapterId.value || "");
  audiobookChapters.value = (
    Array.isArray(audiobookChapters.value) ? audiobookChapters.value : []
  ).map((item) =>
    String(item?.id || "") === currentId
      ? {
          ...item,
          [String(key || "")]: value,
        }
      : item,
  );
}

function applyActiveChapterToProject() {
  const chapter = activeAudiobookChapter.value;
  if (!chapter) return;
  if (String(chapter.title || "").trim()) {
    projectTitle.value = String(chapter.title || "");
  }
}

// TM_AUDIO_DRUM_PADS_V1
const drumAudioCtx = ref(null);
const activeDrumPads = ref([]);
const drumPads = [
  { id: "kick", label: "Kick", emoji: "🦶", keyHint: "A" },
  { id: "snare", label: "Snare", emoji: "💥", keyHint: "S" },
  { id: "hat", label: "Hat", emoji: "✨", keyHint: "D" },
  { id: "clap", label: "Clap", emoji: "👏", keyHint: "F" },
];

function ensureDrumAudioCtx() {
  if (drumAudioCtx.value) return drumAudioCtx.value;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  drumAudioCtx.value = new AudioCtx();
  return drumAudioCtx.value;
}

function markDrumPadActive(id, ms = 120) {
  if (!activeDrumPads.value.includes(id)) {
    activeDrumPads.value = [...activeDrumPads.value, id];
  }
  window.setTimeout(() => {
    activeDrumPads.value = activeDrumPads.value.filter((x) => x !== id);
  }, ms);
}

function createNoiseBuffer(ctx, seconds = 0.2) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

async function triggerDrumPad(kind = "kick") {
  const ctx = ensureDrumAudioCtx();
  if (!ctx) return;

  try {
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
  } catch (_e) {}

  const now = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.value = 0.92;
  out.connect(ctx.destination);

  let clipSeconds = 0.3;
  let clipFreq = 140;
  let clipColor = "#f59e0b";
  let clipLabel = "Kick";
  let clipBpm = 120;

  if (kind === "kick") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(1.0, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.3);
    markDrumPadActive("kick", 140);

    clipSeconds = 0.3;
    clipFreq = 140;
    clipColor = "#f59e0b";
    clipLabel = "Kick";
  } else if (kind === "snare") {
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 0.24);

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "highpass";
    noiseFilter.frequency.value = 1400;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.75, now + 0.005);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(out);

    const tone = ctx.createOscillator();
    const toneGain = ctx.createGain();
    tone.type = "triangle";
    tone.frequency.setValueAtTime(180, now);
    toneGain.gain.setValueAtTime(0.0001, now);
    toneGain.gain.exponentialRampToValueAtTime(0.25, now + 0.005);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    tone.connect(toneGain);
    toneGain.connect(out);

    noise.start(now);
    noise.stop(now + 0.2);
    tone.start(now);
    tone.stop(now + 0.13);
    markDrumPadActive("snare", 140);

    clipSeconds = 0.22;
    clipFreq = 220;
    clipColor = "#ef4444";
    clipLabel = "Snare";
  } else if (kind === "hat") {
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 0.12);

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7000;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.42, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(out);

    noise.start(now);
    noise.stop(now + 0.07);
    markDrumPadActive("hat", 90);

    clipSeconds = 0.12;
    clipFreq = 880;
    clipColor = "#38bdf8";
    clipLabel = "Hat";
  } else if (kind === "clap") {
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 0.22);

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.7, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(out);

    noise.start(now);
    noise.stop(now + 0.18);
    markDrumPadActive("clap", 120);

    clipSeconds = 0.18;
    clipFreq = 520;
    clipColor = "#a855f7";
    clipLabel = "Clap";
  } else {
    return;
  }

  const targetTrack =
    findTrack(selectedTrackId.value) ||
    (tracks.value || []).find((track) => !!track) ||
    null;

  if (!targetTrack) return;

  const createdAssetId = createDemoAudioAsset({
    name: clipLabel,
    freq: clipFreq,
    seconds: clipSeconds,
    bpm: clipBpm,
  });

  const createdAsset =
    (assets.value || []).find(
      (asset) => String(asset?.id || "") === String(createdAssetId || ""),
    ) || null;

  const startAt = snapTime(playhead.value);
  const rawEnd = Number(startAt) + Number(clipSeconds || 0.2);
  const endAt = Math.max(
    Number(startAt) + 0.1,
    Math.min(projectDuration.value, Number(rawEnd.toFixed(2))),
  );

  const newClip = {
    id:
      "clip-drum-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
    assetId: createdAssetId,
    name: clipLabel,
    start: startAt,
    end: endAt,
    gain: 0,
    fadeIn: 0.01,
    fadeOut: 0.04,
    color: clipColor,
  };

  if (!Array.isArray(targetTrack.clips)) {
    targetTrack.clips = [];
  }

  targetTrack.clips.push(newClip);
  targetTrack.clips.sort((a, b) => Number(a.start || 0) - Number(b.start || 0));

  selectedTrackId.value = String(targetTrack.id || "");
  selectedClipId.value = String(newClip.id || "");

  if (createdAsset) {
    selectedAsset.value = createdAsset;
    previewError.value = "";

    try {
      await loadAssetIntoPlayer(createdAsset);
    } catch (_e) {}
  }

  if (audioEl.value) {
    try {
      audioEl.value.currentTime = Number(startAt || 0);
    } catch (_e) {}
  }

  playhead.value = Number(startAt || 0);
  waveformBars.value = buildFallbackWaveform(clipLabel + "-" + createdAssetId);
  applyTrackMixToGraph();
  applySelectedClipEnvelope();
}

const backendProjectId = ref("");
const backendProjectLoaded = ref(false);
const backendBusy = ref(false);
const backendLastSavedAt = ref("");
const backendLastRenderJobId = ref("");
const backendVersions = ref([]);
const backendVersionsLoading = ref(false);
const backendProjectMeta = ref(null);
const backendCurrentMeta = ref(null);
const backendRenderJobs = ref([]);
const backendRenderJobsLoading = ref(false);

const projectTitle = ref("Úvod podcastu");
const projectType = ref("Podcast / Mluvené slovo");
const fileInput = ref(null);
const audioEl = ref(null);
const waveformBars = ref(buildFallbackWaveform("init"));
const previewError = ref("");
const activeInspectorTab = ref("clip");
const masterPeakLevel = ref(0);
const masterRmsLevel = ref(0);

/* TM_AUDIOEDITOR_RUNTIME_STATE_HOTFIX_V1 */
const showMeters = ref(true);
const isPlaying = ref(false);
const isTransportRunning = ref(false);
const transportOffset = ref(0);
const transportStartTime = ref(0);
const zoom = ref(100);
const masterVolume = ref(84);
const assetSearch = ref("");
const playhead = ref(0);
const projectDuration = ref(120);
const selectedClipId = ref("");
const meterFrame = ref(0);
const meterData = ref(null);
const trackAnalyser = ref(null);
const trackLowFilter = ref(null);
const trackMidFilter = ref(null);
const trackHighFilter = ref(null);
const trackPanNode = ref(null);
const trackOutputGain = ref(null);
const trackAudioCtx = ref(null);
const trackSourceNode = ref(null);
const clipPlaybackFrame = ref(0);
const masterMeterLevel = ref(8);
const trackInputGain = ref(null);

const selectedTrackId = ref("");

const selectedAsset = ref(null);
const dropTrackId = ref("");
const masterLow = ref(0);
const masterMid = ref(0);
const masterHigh = ref(0);
const masterFx = ref([]);
const fxInspectorTargetType = ref("track");
const fxInspectorTrackId = ref("");
const fxInspectorSlotIndex = ref(0);

const fxInspectorCurrentFx = computed(() => {
  if (fxInspectorTargetType.value === "master") {
    return ensureMasterFxSlot(fxInspectorSlotIndex.value);
  }
  const track = getTrackById(fxInspectorTrackId.value);
  if (!track) return null;
  return getOrCreateTrackFx(track, fxInspectorSlotIndex.value);
});

const fxInspectorTrackName = computed(() => {
  if (fxInspectorTargetType.value === "master") return "Master";
  const track = getTrackById(fxInspectorTrackId.value);
  return String(track?.name || "Stopa");
});

/* TM_AUDIOEDITOR_MISSING_HANDLERS_V1 */

function createDemoAudioAsset(options = {}) {
  const freq = Number(options?.freq || 220);
  const seconds = Math.max(0.6, Number(options?.seconds || 1.8));
  const sampleRate = 22050;
  const length = Math.max(1, Math.floor(sampleRate * seconds));
  const channels = 1;
  const pcm = new Int16Array(length);

  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 0.03);
    const fadeOut = Math.min(1, (seconds - t) / 0.08);
    const env = Math.max(0, Math.min(fadeIn, fadeOut));
    const sample =
      Math.sin(2 * Math.PI * freq * t) * 0.24 * env +
      Math.sin(2 * Math.PI * (freq * 2) * t) * 0.06 * env;
    pcm[i] = Math.max(-1, Math.min(1, sample)) * 32767;
  }

  const dataSize = pcm.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  function writeString(offset, text) {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  }

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < pcm.length; i += 1) {
    view.setInt16(offset, pcm[i], true);
    offset += 2;
  }

  const blob = new Blob([buffer], { type: "audio/wav" });
  const objectUrl = URL.createObjectURL(blob);
  const assetId =
    "demo-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);

  const asset = {
    id: assetId,
    icon: "🎵",
    name: String(options?.name || "Demo tone"),
    kind: "generated",
    duration: seconds.toFixed(1) + " s",
    bpm: options?.bpm || "—",
    sourceLabel: "demo synth",
    sourceUrl: objectUrl,
    src: objectUrl,
    url: objectUrl,
    mimeType: "audio/wav",
  };

  if (!Array.isArray(assets.value)) {
    assets.value = [];
  }

  assets.value = [asset, ...assets.value];
  return assetId;
}

function attachDemoAssetToClip(clip, options = {}) {
  if (!clip || typeof clip !== "object") return "";
  const id = createDemoAudioAsset({
    name: clip.name || options?.name || "Demo tone",
    freq: options?.freq || 220,
    seconds:
      options?.seconds ||
      Math.max(0.8, Number(clip.end || 2) - Number(clip.start || 0)),
    bpm: options?.bpm || "—",
  });
  clip.assetId = id;
  return id;
}

function applyStudioMasterPreset(kind = "voice") {
  const preset = String(kind || "voice").toLowerCase();

  if (preset === "voice") {
    masterLow.value = -2;
    masterMid.value = 3;
    masterHigh.value = 2;

    masterFx.value = [
      {
        type: "eq",
        name: "Voice EQ",
        enabled: true,
        bypass: false,
        low: -2,
        mid: 3,
        high: 2,
      },
      {
        type: "compressor",
        name: "Voice Comp",
        enabled: true,
        bypass: false,
        threshold: -18,
        ratio: 3.5,
        attack: 18,
        release: 140,
      },
      {
        type: "limiter",
        name: "Voice Limiter",
        enabled: true,
        bypass: false,
        ceiling: -1,
        release: 120,
      },
    ];

    applyMasterEqToGraph();
    activeInspectorTab.value = "master";
    previewError.value = "";
    return true;
  }

  previewError.value = "Neznámý master preset.";
  return false;
}

async function loadStudioPresetWithDemo(kind = "podcast") {
  stopPlayback();
  playhead.value = 0;
  transportOffset.value = 0;
  isTransportRunning.value = false;

  const existingDemoAssets = (assets.value || []).filter(
    (asset) => String(asset?.sourceLabel || "") === "demo synth",
  );

  for (const asset of existingDemoAssets) {
    const src =
      (typeof asset?.sourceUrl === "string" && asset.sourceUrl) ||
      (typeof asset?.src === "string" && asset.src) ||
      (typeof asset?.url === "string" && asset.url) ||
      "";
    if (src && /^blob:/i.test(src)) {
      try {
        URL.revokeObjectURL(src);
      } catch (_) {}
    }
  }

  assets.value = (assets.value || []).filter(
    (asset) => String(asset?.sourceLabel || "") !== "demo synth",
  );
  selectedAsset.value = null;

  projectType.value = String(kind || "podcast");

  if (String(kind || "").toLowerCase() === "audiobook") {
    if (
      !Array.isArray(audiobookChapters.value) ||
      !audiobookChapters.value.length
    ) {
      addAudiobookChapter();
    }

    if (
      String(activeAudiobookChapterId.value || "").trim() === "" &&
      audiobookChapters.value?.[0]?.id
    ) {
      activeAudiobookChapterId.value = String(audiobookChapters.value[0].id);
    }
  }

  const freqMap = {
    podcast: [220, 330, 440, 550],
    audiobook: [196, 247, 294, 349],
    beat: [110, 146, 164, 220],
  };

  const freqs = freqMap[kind] || freqMap.podcast;
  let clipIndex = 0;
  let firstAssetId = "";
  let firstTrackId = "";
  let firstClipId = "";

  for (const track of tracks.value || []) {
    for (const clip of track.clips || []) {
      const freq = freqs[clipIndex % freqs.length];
      const createdId = attachDemoAssetToClip(clip, {
        freq,
        seconds: Math.max(
          0.8,
          Math.min(4, Number(clip.end || 2) - Number(clip.start || 0)),
        ),
        bpm: kind === "beat" ? 120 : "—",
      });

      if (!firstAssetId && createdId) {
        firstAssetId = createdId;
        firstTrackId = String(track.id || "");
        firstClipId = String(clip.id || "");
      }
      clipIndex += 1;
    }
  }

  // demo clean mode: only first track audible, others muted to avoid chaos
  const audibleTrackId = firstTrackId || String(tracks.value?.[0]?.id || "");
  tracks.value = (tracks.value || []).map((track, idx) => ({
    ...track,
    muted: String(track.id || "") === audibleTrackId ? false : idx > 0,
    solo: String(track.id || "") === audibleTrackId,
    level:
      String(track.id || "") === audibleTrackId
        ? Number(track.level ?? 100)
        : 0,
  }));

  selectedTrackId.value = audibleTrackId;
  selectedClipId.value = firstClipId || "";
  selectedAsset.value =
    (assets.value || []).find(
      (asset) => String(asset.id || "") === String(firstAssetId || ""),
    ) || null;

  activeInspectorTab.value = "clip";
  previewError.value = "";
  waveformBars.value = buildFallbackWaveform(kind);
}

async function openAudioAssetDb() {
  if (typeof window === "undefined" || !window.indexedDB) return null;
  return await new Promise((resolve, reject) => {
    const req = window.indexedDB.open(TM_AUDIO_ASSET_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TM_AUDIO_ASSET_STORE)) {
        db.createObjectStore(TM_AUDIO_ASSET_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error("indexedDB open failed"));
  });
}

async function putPersistedAudioAsset(assetId, blob) {
  if (!assetId || !blob) return false;
  const db = await openAudioAssetDb();
  if (!db) return false;
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(TM_AUDIO_ASSET_STORE, "readwrite");
    const store = tx.objectStore(TM_AUDIO_ASSET_STORE);
    store.put(blob, String(assetId));
    tx.oncomplete = () => {
      try {
        db.close();
      } catch (_e) {}
      resolve(true);
    };
    tx.onerror = () => {
      try {
        db.close();
      } catch (_e) {}
      reject(tx.error || new Error("indexedDB put failed"));
    };
    tx.onabort = () => {
      try {
        db.close();
      } catch (_e) {}
      reject(tx.error || new Error("indexedDB put aborted"));
    };
  });
}

async function getPersistedAudioAsset(assetId) {
  if (!assetId) return null;
  const db = await openAudioAssetDb();
  if (!db) return null;
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(TM_AUDIO_ASSET_STORE, "readonly");
    const store = tx.objectStore(TM_AUDIO_ASSET_STORE);
    const req = store.get(String(assetId));
    req.onsuccess = () => {
      try {
        db.close();
      } catch (_e) {}
      resolve(req.result || null);
    };
    req.onerror = () => {
      try {
        db.close();
      } catch (_e) {}
      reject(req.error || new Error("indexedDB get failed"));
    };
  });
}

async function deletePersistedAudioAsset(assetId) {
  if (!assetId) return false;
  const db = await openAudioAssetDb();
  if (!db) return false;
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(TM_AUDIO_ASSET_STORE, "readwrite");
    const store = tx.objectStore(TM_AUDIO_ASSET_STORE);
    store.delete(String(assetId));
    tx.oncomplete = () => {
      try {
        db.close();
      } catch (_e) {}
      resolve(true);
    };
    tx.onerror = () => {
      try {
        db.close();
      } catch (_e) {}
      reject(tx.error || new Error("indexedDB delete failed"));
    };
    tx.onabort = () => {
      try {
        db.close();
      } catch (_e) {}
      reject(tx.error || new Error("indexedDB delete aborted"));
    };
  });
}

function attachObjectUrlToAsset(asset, blob) {
  if (!asset || !blob) return asset;

  const oldSrc =
    (typeof asset.sourceUrl === "string" && asset.sourceUrl) ||
    (typeof asset.src === "string" && asset.src) ||
    (typeof asset.url === "string" && asset.url) ||
    "";

  if (oldSrc && /^blob:/i.test(String(oldSrc || ""))) {
    try {
      URL.revokeObjectURL(oldSrc);
    } catch (_e) {}
    const oldIdx = objectUrls.indexOf(oldSrc);
    if (oldIdx >= 0) objectUrls.splice(oldIdx, 1);
  }

  const nextSrc = URL.createObjectURL(blob);
  objectUrls.push(nextSrc);

  asset.blob = blob;
  asset.file = asset.file || null;
  asset.sourceUrl = nextSrc;
  asset.src = nextSrc;
  asset.url = nextSrc;
  asset.persistedInIdb = true;
  asset.storageType = asset.storageType || "idb";
  asset.mimeType = asset.mimeType || blob.type || "audio/*";
  asset.sizeBytes = Number(asset.sizeBytes || blob.size || 0);
  return asset;
}

async function restoreAssetSourceFromStorage(asset) {
  if (!asset || String(asset.storageType || "") !== "idb") return asset;

  const currentSrc = getAssetSrc(asset);
  if (currentSrc && !/^blob:/i.test(String(currentSrc || ""))) return asset;
  if (currentSrc && /^blob:/i.test(String(currentSrc || "")) && asset.blob)
    return asset;

  const blob = await getPersistedAudioAsset(asset.id);
  if (!blob) return asset;
  return attachObjectUrlToAsset(asset, blob);
}

async function restorePersistedAssetSources() {
  const list = Array.isArray(assets.value) ? assets.value : [];
  for (const asset of list) {
    try {
      await restoreAssetSourceFromStorage(asset);
    } catch (_e) {}
  }

  if (selectedAsset.value) {
    const refreshed =
      list.find(
        (item) =>
          String(item?.id || "") === String(selectedAsset.value?.id || ""),
      ) || null;
    if (refreshed) selectedAsset.value = refreshed;
  }

  return true;
}

function buildLocalDraftPayload() {
  const persistedAssets = (assets.value || []).map((asset) => ({
    id: asset.id,
    icon: asset.icon || "🎵",
    name: asset.name || "Audio",
    kind: asset.kind || "audio",
    duration: asset.duration || "—",
    bpm: asset.bpm || null,
    sourceLabel: asset.sourceLabel || "draft",

    // 🔥 KLÍČOVÉ
    storageType:
      asset.storageType || (asset.file || asset.blob ? "idb" : "inline"),
    persistedInIdb: !!asset.persistedInIdb || !!asset.file || !!asset.blob,
    mimeType: asset.mimeType || asset.file?.type || asset.blob?.type || "",
    sizeBytes: Number(
      asset.sizeBytes || asset.file?.size || asset.blob?.size || 0,
    ),

    sourceUrl:
      String(asset.storageType || "") === "idb"
        ? ""
        : (typeof asset.sourceUrl === "string" && asset.sourceUrl) ||
          (typeof asset.src === "string" && asset.src) ||
          (typeof asset.url === "string" && asset.url) ||
          "",
  }));

  const persistedTracks = (tracks.value || []).map((track) => ({
    id: track.id,
    name: track.name,
    color: track.color,
    icon: track.icon,
    level: Number(track.level ?? 100),
    pan: Number(track.pan ?? 0),
    low: Number(track.low ?? 0),
    mid: Number(track.mid ?? 0),
    high: Number(track.high ?? 0),
    muted: !!track.muted,
    solo: !!track.solo,
    armed: !!track.armed,
    clips: (track.clips || []).map((clip) => ({
      id: clip.id,
      assetId: clip.assetId || "",
      name: clip.name || "Clip",
      start: Number(clip.start ?? 0),
      end: Number(clip.end ?? 0),
      gain: Number(clip.gain ?? 0),
      fadeIn: Number(clip.fadeIn ?? 0),
      fadeOut: Number(clip.fadeOut ?? 0),
      color: clip.color || track.color || "#8b5cf6",
    })),
  }));

  return {
    marker: "TM_AUDIO_LOCAL_DRAFT_V1",
    version: 1,
    savedAt: new Date().toISOString(),
    projectTitle: String(projectTitle.value || ""),
    zoom: Number(zoom.value || 100),
    masterVolume: Number(masterVolume.value || 84),
    masterLow: Number(masterLow.value || 0),
    masterMid: Number(masterMid.value || 0),
    masterHigh: Number(masterHigh.value || 0),
    masterFx: Array.isArray(masterFx.value)
      ? masterFx.value.map((fx) => ({ ...(fx || {}) }))
      : [],
    playhead: Number(playhead.value || 0),
    selectedTrackId: String(selectedTrackId.value || ""),
    selectedClipId: String(selectedClipId.value || ""),
    selectedAssetId: String(selectedAsset.value?.id || ""),
    activeInspectorTab: String(activeInspectorTab.value || "clip"),
    bookMeta: {
      title: String(audiobookBookMeta.value?.title || ""),
      author: String(audiobookBookMeta.value?.author || ""),
      narrator: String(audiobookBookMeta.value?.narrator || ""),
      language: String(audiobookBookMeta.value?.language || "cs-CZ"),
      description: String(audiobookBookMeta.value?.description || ""),
      coverUrl: String(audiobookBookMeta.value?.coverUrl || ""),
    },
    audiobookChapters: (Array.isArray(audiobookChapters.value)
      ? audiobookChapters.value
      : []
    ).map((chapter, index) => ({
      id: String(chapter?.id || "chapter-" + String(index + 1)),
      order: Number(chapter?.order ?? index + 1),
      title: String(chapter?.title || ""),
      note: String(chapter?.note || ""),
      script: String(chapter?.script || ""),
      status: String(chapter?.status || "draft"),
    })),
    activeAudiobookChapterId: String(activeAudiobookChapterId.value || ""),
    assets: persistedAssets,
    tracks: persistedTracks.map((track) => ({
      ...track,
      type: track.type || "",
      output: String(track.output || "master"),
      peakLevel: Number(track.peakLevel ?? track.meterLevel ?? 0),
      rmsLevel: Number(
        track.rmsLevel ??
          Math.max(
            0,
            Math.min(100, Math.round(Number(track.meterLevel ?? 0) * 0.72)),
          ),
      ),
      fx: Array.isArray(track.fx)
        ? track.fx.map((fx) => ({ ...(fx || {}) }))
        : [],
    })),
  };
}

function saveLocalDraft({ silent = false } = {}) {
  if (typeof window === "undefined") return false;
  try {
    const payload = buildLocalDraftPayload();
    window.localStorage.setItem(
      TM_AUDIO_LOCAL_DRAFT_V1,
      JSON.stringify(payload),
    );
    if (!silent) {
      previewError.value = "";
      window.alert("Projekt uložen do lokálního draftu.");
    }
    return true;
  } catch (error) {
    console.error("AudioEditor local draft save failed", error);
    previewError.value = "Uložení draftu se nepovedlo.";
    if (!silent) window.alert("Uložení draftu se nepovedlo.");
    return false;
  }
}

function hydrateFromLocalDraft() {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(TM_AUDIO_LOCAL_DRAFT_V1);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || data.marker !== "TM_AUDIO_LOCAL_DRAFT_V1") return false;

    if (typeof data.projectTitle === "string" && data.projectTitle.trim()) {
      projectTitle.value = data.projectTitle;
    }
    if (Number.isFinite(Number(data.zoom))) zoom.value = Number(data.zoom);
    if (Number.isFinite(Number(data.masterVolume)))
      masterVolume.value = Number(data.masterVolume);
    if (Number.isFinite(Number(data.masterLow)))
      masterLow.value = Number(data.masterLow);
    if (Number.isFinite(Number(data.masterMid)))
      masterMid.value = Number(data.masterMid);
    if (Number.isFinite(Number(data.masterHigh)))
      masterHigh.value = Number(data.masterHigh);

    if (data.bookMeta && typeof data.bookMeta === "object") {
      audiobookBookMeta.value = {
        title: String(data.bookMeta.title || ""),
        author: String(data.bookMeta.author || ""),
        narrator: String(data.bookMeta.narrator || ""),
        language: String(data.bookMeta.language || "cs-CZ"),
        description: String(data.bookMeta.description || ""),
        coverUrl: String(data.bookMeta.coverUrl || ""),
      };
    }

    if (
      Array.isArray(data.audiobookChapters) &&
      data.audiobookChapters.length
    ) {
      audiobookChapters.value = data.audiobookChapters.map(
        (chapter, index) => ({
          id: String(chapter?.id || "chapter-" + String(index + 1)),
          order: Number(chapter?.order ?? index + 1),
          title: String(chapter?.title || "Kapitola " + String(index + 1)),
          note: String(chapter?.note || ""),
          script: String(chapter?.script || ""),
          status: String(chapter?.status || "draft"),
        }),
      );
    }

    if (typeof data.activeAudiobookChapterId === "string") {
      activeAudiobookChapterId.value = String(
        data.activeAudiobookChapterId || audiobookChapters.value?.[0]?.id || "",
      );
    } else if (String(activeAudiobookChapterId.value || "").trim() === "") {
      activeAudiobookChapterId.value = String(
        audiobookChapters.value?.[0]?.id || "",
      );
    }
    if (Array.isArray(data.assets) && data.assets.length) {
      const demoAssets = buildDemoAssets();
      assets.value = data.assets.map((asset) => {
        const fallback =
          demoAssets.find((item) => String(item.id) === String(asset.id)) ||
          null;
        const nextSourceLabel =
          asset.sourceLabel || fallback?.sourceLabel || "draft";
        const resolvedSrc =
          nextSourceLabel === "demo"
            ? fallback?.src || ""
            : asset.sourceUrl || asset.src || asset.url || fallback?.src || "";

        return {
          id: asset.id,
          icon: asset.icon || fallback?.icon || "🎵",
          name: asset.name || fallback?.name || "Audio",
          kind: asset.kind || fallback?.kind || "audio",
          duration: asset.duration || fallback?.duration || "—",
          bpm: asset.bpm || fallback?.bpm || null,
          sourceLabel: nextSourceLabel,

          // 🔥 KLÍČOVÉ
          storageType: asset.storageType || "idb",
          persistedInIdb: !!asset.persistedInIdb,
          mimeType: asset.mimeType || "",
          sizeBytes: Number(asset.sizeBytes || 0),

          blob: null,
          file: null,

          sourceUrl: resolvedSrc,
          src: resolvedSrc,
          url: resolvedSrc,
        };
      });
    }

    if (Array.isArray(data.tracks) && data.tracks.length) {
      tracks.value = data.tracks.map((track) => ({
        id: track.id,
        name: track.name || "Track",
        type: track.type || "",
        color: track.color || "#8b5cf6",
        icon: track.icon || "🎚",
        level: Number(track.level ?? 100),
        pan: Number(track.pan ?? 0),
        low: Number(track.low ?? 0),
        mid: Number(track.mid ?? 0),
        high: Number(track.high ?? 0),
        muted: !!track.muted,
        solo: !!track.solo,
        armed: !!track.armed,
        output: String(track.output || "master"),
        peakLevel: Number(track.peakLevel ?? track.meterLevel ?? 0),
        rmsLevel: Number(
          track.rmsLevel ??
            Math.max(
              0,
              Math.min(100, Math.round(Number(track.meterLevel ?? 0) * 0.72)),
            ),
        ),
        fx: Array.isArray(track.fx)
          ? track.fx.map((fx) => ({ ...(fx || {}) }))
          : [],
        clips: Array.isArray(track.clips)
          ? track.clips.map((clip) => ({
              id: clip.id,
              assetId: clip.assetId || "",
              name: clip.name || "Clip",
              start: Number(clip.start ?? 0),
              end: Number(clip.end ?? 0),
              gain: Number(clip.gain ?? 0),
              fadeIn: Number(clip.fadeIn ?? 0),
              fadeOut: Number(clip.fadeOut ?? 0),
              color: clip.color || track.color || "#8b5cf6",
            }))
          : [],
      }));
      tracks.value.forEach((track) => ensureTrackFxDefaults(track));
    }

    if (Array.isArray(data.masterFx)) {
      masterFx.value = data.masterFx.map((fx) => ({ ...(fx || {}) }));
    }

    selectedTrackId.value = String(
      data.selectedTrackId || tracks.value?.[0]?.id || "",
    );
    const flatClips = tracks.value.flatMap((track) => track.clips || []);
    selectedClipId.value = String(
      flatClips.find(
        (clip) => String(clip.id) === String(data.selectedClipId || ""),
      )?.id ||
        flatClips[0]?.id ||
        "",
    );

    selectedAsset.value =
      assets.value.find(
        (asset) => String(asset.id) === String(data.selectedAssetId || ""),
      ) ||
      assets.value.find(
        (asset) =>
          String(asset.id) === String(selectedClip.value?.assetId || ""),
      ) ||
      assets.value[0] ||
      null;

    activeInspectorTab.value = String(data.activeInspectorTab || "clip");
    playhead.value = Math.max(0, Number(data.playhead || 0));

    previewError.value = "";
    return true;
  } catch (error) {
    console.error("AudioEditor local draft restore failed", error);
    previewError.value = "Obnova draftu se nepovedla.";
    return false;
  }
}

const __tmAudioBeforeUnload = () => {
  try {
    saveLocalDraft({ silent: true });
  } catch (_e) {}
};
// TM_AUDIO_LOCAL_DRAFT_V1
// TM_AUDIO_DRAFT_SRC_FIX_V3
// TM_AUDIO_DEMO_BLOB_RESTORE_V1
const objectUrls = [];
const rulerScrubState = ref(false);
const clipMoveState = ref(null);

function createDemoWavUrl({
  type = "sine",
  freq = 220,
  duration = 1.2,
  volume = 0.5,
  sampleRate = 22050,
  decay = 0,
  freqEnd = null,
}) {
  const total = Math.max(1, Math.floor(sampleRate * Math.max(0.08, duration)));
  const bytesPerSample = 2;
  const dataSize = total * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset, text) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < total; i += 1) {
    const t = i / sampleRate;
    const progress = total > 1 ? i / (total - 1) : 0;
    const currentFreq =
      typeof freqEnd === "number" ? freq + (freqEnd - freq) * progress : freq;

    let sample = 0;
    if (type === "square") {
      sample = Math.sign(Math.sin(2 * Math.PI * currentFreq * t)) || 0;
    } else if (type === "noise") {
      sample = Math.random() * 2 - 1;
    } else if (type === "kick") {
      const env = Math.exp(-t * 7.5);
      const pitch = 140 - 100 * progress;
      sample = Math.sin(2 * Math.PI * Math.max(28, pitch) * t) * env;
    } else if (type === "snare") {
      const env = Math.exp(-t * 11);
      sample = (Math.random() * 2 - 1) * env;
    } else if (type === "click") {
      const env = Math.exp(-t * 40);
      sample = Math.sin(2 * Math.PI * 1800 * t) * env;
    } else {
      sample = Math.sin(2 * Math.PI * currentFreq * t);
    }

    const fade = decay > 0 ? Math.exp(-t * decay) : 1;
    const out = Math.max(-1, Math.min(1, sample * volume * fade));
    view.setInt16(44 + i * 2, Math.round(out * 32767), true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(bytes.length, i + chunkSize));
    binary += String.fromCharCode(...chunk);
  }
  const base64 =
    typeof btoa === "function" ? btoa(binary) : window.btoa(binary);
  return `data:audio/wav;base64,${base64}`;
}
// TM_AUDIO_DEMO_DATAURL_V1

function buildDemoAssets() {
  return [
    {
      id: "asset-1",
      icon: "🎙",
      name: "Voiceover main",
      kind: "hlas",
      duration: "00:12",
      bpm: null,
      sourceLabel: "demo",
      src: createDemoWavUrl({
        type: "sine",
        freq: 196,
        duration: 12,
        volume: 0.22,
        decay: 0,
      }),
    },
    {
      id: "asset-2",
      icon: "🎵",
      name: "Intro theme",
      kind: "hudba",
      duration: "00:18",
      bpm: "120 BPM",
      sourceLabel: "demo",
      src: createDemoWavUrl({
        type: "sine",
        freq: 261.63,
        freqEnd: 329.63,
        duration: 18,
        volume: 0.16,
        decay: 0,
      }),
    },
    {
      id: "asset-3",
      icon: "🥁",
      name: "Impact hit",
      kind: "efekt",
      duration: "00:03",
      bpm: null,
      sourceLabel: "demo",
      src: createDemoWavUrl({ type: "kick", duration: 3, volume: 0.95 }),
    },
    {
      id: "asset-4",
      icon: "🌊",
      name: "Ambient bed",
      kind: "atmosféra",
      duration: "00:24",
      bpm: null,
      sourceLabel: "demo",
      src: createDemoWavUrl({
        type: "noise",
        duration: 24,
        volume: 0.08,
        decay: 0,
      }),
    },
    {
      id: "asset-5",
      icon: "🥁",
      name: "Kick short",
      kind: "drum",
      duration: "00:02",
      bpm: "120 BPM",
      sourceLabel: "demo",
      src: createDemoWavUrl({ type: "kick", duration: 2, volume: 0.95 }),
    },
    {
      id: "asset-6",
      icon: "✨",
      name: "Snare burst",
      kind: "drum",
      duration: "00:02",
      bpm: "120 BPM",
      sourceLabel: "demo",
      src: createDemoWavUrl({ type: "snare", duration: 2, volume: 0.75 }),
    },
    {
      id: "asset-7",
      icon: "🔔",
      name: "Bell tone",
      kind: "melodie",
      duration: "00:06",
      bpm: null,
      sourceLabel: "demo",
      src: createDemoWavUrl({
        type: "sine",
        freq: 659.25,
        duration: 6,
        volume: 0.24,
        decay: 1.4,
      }),
    },
    {
      id: "asset-8",
      icon: "📣",
      name: "Sweep up",
      kind: "efekt",
      duration: "00:04",
      bpm: null,
      sourceLabel: "demo",
      src: createDemoWavUrl({
        type: "sine",
        freq: 180,
        freqEnd: 1200,
        duration: 4,
        volume: 0.28,
        decay: 0.12,
      }),
    },
    {
      id: "asset-9",
      icon: "🧪",
      name: "Square lead",
      kind: "synth",
      duration: "00:08",
      bpm: "128 BPM",
      sourceLabel: "demo",
      src: createDemoWavUrl({
        type: "square",
        freq: 440,
        duration: 8,
        volume: 0.14,
        decay: 0,
      }),
    },
    {
      id: "asset-10",
      icon: "🖱",
      name: "Click marker",
      kind: "marker",
      duration: "00:01",
      bpm: null,
      sourceLabel: "demo",
      src: createDemoWavUrl({ type: "click", duration: 1, volume: 0.9 }),
    },
  ];
}
// TM_AUDIO_DEMO_SAMPLES_V1
const assets = ref(buildDemoAssets());

function normalizeDemoAssetSources() {
  const freshDemoAssets = buildDemoAssets();
  const freshById = new Map(
    freshDemoAssets.map((asset) => [String(asset.id), asset]),
  );

  assets.value = (assets.value || []).map((asset) => {
    const id = String(asset?.id || "");
    const fallback = freshById.get(id) || null;
    const isDemo = String(asset?.sourceLabel || "") === "demo" || !!fallback;
    if (!isDemo) return asset;

    const freshSrc = fallback?.src || "";
    return {
      ...asset,
      icon: asset?.icon || fallback?.icon || "🎵",
      name: asset?.name || fallback?.name || "Audio",
      kind: asset?.kind || fallback?.kind || "audio",
      duration: asset?.duration || fallback?.duration || "—",
      bpm: asset?.bpm || fallback?.bpm || null,
      sourceLabel: "demo",
      sourceUrl: freshSrc,
      src: freshSrc,
      url: freshSrc,
    };
  });

  if (selectedAsset.value) {
    const refreshed =
      assets.value.find(
        (asset) => String(asset.id) === String(selectedAsset.value?.id || ""),
      ) || null;
    if (refreshed) selectedAsset.value = refreshed;
  }
}
// TM_AUDIO_DEMO_NORMALIZE_V2

const tracks = ref([
  {
    id: "track-1",
    name: "Voiceover",
    type: "Mono hlas",
    color: "#7c5cff",
    armed: true,
    solo: false,
    muted: false,
    level: 72,
    pan: 0,

    low: 0,
    mid: 0,
    high: 0,
    meterLevel: 8,
    clips: [
      {
        id: "clip-1",
        assetId: "asset-1",
        name: "Intro VO",
        start: 2,
        end: 28,
        gain: 0,
        fadeIn: 0.3,
        fadeOut: 0.4,
        color: "#7c5cff",
      },
      {
        id: "clip-2",
        assetId: "asset-1",
        name: "Segment A",
        start: 34,
        end: 66,
        gain: -1,
        fadeIn: 0.2,
        fadeOut: 0.2,
        color: "#7c5cff",
      },
    ],
  },
  {
    id: "track-2",
    name: "Music bed",
    type: "Stereo hudba",
    color: "#12b981",
    armed: false,
    solo: false,
    muted: false,
    level: 58,
    pan: 0,

    low: 0,
    mid: 0,
    high: 0,
    meterLevel: 8,
    clips: [
      {
        id: "clip-3",
        assetId: "asset-2",
        name: "Theme",
        start: 0,
        end: 20,
        gain: -8,
        fadeIn: 0.5,
        fadeOut: 1.2,
        color: "#12b981",
      },
      {
        id: "clip-4",
        assetId: "asset-4",
        name: "Loop bed",
        start: 20,
        end: 94,
        gain: -15,
        fadeIn: 0.5,
        fadeOut: 1.5,
        color: "#12b981",
      },
    ],
  },
  {
    id: "track-3",
    name: "SFX",
    type: "Stereo efekty",
    color: "#f59e0b",
    armed: false,
    solo: false,
    muted: false,
    level: 34,
    pan: 0,

    low: 0,
    mid: 0,
    high: 0,
    meterLevel: 8,
    clips: [
      {
        id: "clip-5",
        name: "Whoosh",
        start: 16,
        end: 19,
        gain: -3,
        fadeIn: 0.1,
        fadeOut: 0.1,
        color: "#f59e0b",
      },
      {
        id: "clip-6",
        name: "Hit",
        start: 70,
        end: 72,
        gain: -2,
        fadeIn: 0.1,
        fadeOut: 0.3,
        color: "#f59e0b",
      },
    ],
  },
]);

const pianoKeys = [
  { note: "C3", bind: "Z", isSharp: false, midi: 48 },
  { note: "C#3", bind: "S", isSharp: true, midi: 49 },
  { note: "D3", bind: "X", isSharp: false, midi: 50 },
  { note: "D#3", bind: "D", isSharp: true, midi: 51 },
  { note: "E3", bind: "C", isSharp: false, midi: 52 },
  { note: "F3", bind: "V", isSharp: false, midi: 53 },
  { note: "F#3", bind: "G", isSharp: true, midi: 54 },
  { note: "G3", bind: "B", isSharp: false, midi: 55 },
  { note: "G#3", bind: "H", isSharp: true, midi: 56 },
  { note: "A3", bind: "N", isSharp: false, midi: 57 },
  { note: "A#3", bind: "J", isSharp: true, midi: 58 },
  { note: "B3", bind: "M", isSharp: false, midi: 59 },
  { note: "C4", bind: "Q", isSharp: false, midi: 60 },
  { note: "C#4", bind: "2", isSharp: true, midi: 61 },
  { note: "D4", bind: "W", isSharp: false, midi: 62 },
  { note: "D#4", bind: "3", isSharp: true, midi: 63 },
  { note: "E4", bind: "E", isSharp: false, midi: 64 },
  { note: "F4", bind: "R", isSharp: false, midi: 65 },
  { note: "F#4", bind: "5", isSharp: true, midi: 66 },
  { note: "G4", bind: "T", isSharp: false, midi: 67 },
  { note: "G#4", bind: "6", isSharp: true, midi: 68 },
  { note: "A4", bind: "Y", isSharp: false, midi: 69 },
  { note: "A#4", bind: "7", isSharp: true, midi: 70 },
  { note: "B4", bind: "U", isSharp: false, midi: 71 },
];
const activePianoNotes = ref([]);
let pianoAudioCtx = null;
let pianoMasterGain = null;
const pianoVoices = new Map();

function applyTrackMixToGraph() {
  const track = selectedTrack.value;
  const hasSolo = tracks.value.some((item) => item.solo);

  let shouldPlay = true;
  let gainDb = 100;
  let pan = 0;
  let low = 0;
  let mid = 0;
  let high = 0;

  if (track) {
    gainDb = Number(track.level ?? 100);
    pan = Number(track.pan ?? 0);
    low = Number(track.low ?? 0);
    mid = Number(track.mid ?? 0);
    high = Number(track.high ?? 0);

    if (track.muted) shouldPlay = false;
    if (hasSolo && !track.solo) shouldPlay = false;
  }

  if (trackLowFilter.value) trackLowFilter.value.gain.value = low;
  if (trackMidFilter.value) trackMidFilter.value.gain.value = mid;
  if (trackHighFilter.value) trackHighFilter.value.gain.value = high;
  if (trackPanNode.value)
    trackPanNode.value.pan.value = Math.max(-1, Math.min(1, pan / 100));

  const normalized = Math.max(0, Math.min(1.2, gainDb / 100));
  if (trackOutputGain.value) {
    trackOutputGain.value.gain.value = shouldPlay
      ? Math.max(0.0001, normalized)
      : 0.0001;
  }

  tracks.value.forEach((item) => {
    syncTrackBusFromState(item);
  });
}

function ensureTrackMixGraph() {
  if (!audioEl.value) return false;
  if (masterAudioCtx.value && masterSourceNode.value) {
    trackAudioCtx.value = null;
    trackSourceNode.value = null;
    trackInputGain.value = null;
    trackLowFilter.value = null;
    trackMidFilter.value = null;
    trackHighFilter.value = null;
    trackPanNode.value = null;
    trackOutputGain.value = null;
    trackAnalyser.value = null;
    return true;
  }
  return false;
}

async function resumeTrackMixGraph() {
  ensureTrackMixGraph();

  const ctx = masterAudioCtx.value || trackAudioCtx.value || null;
  const outputNode =
    trackOutputGain.value ||
    masterOutputGain.value ||
    masterInputGain.value ||
    null;

  if (ctx && outputNode && !trackAnalyser.value) {
    try {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      outputNode.connect(analyser);
      trackAnalyser.value = analyser;
    } catch (_e) {}
  }

  return true;
}

async function cleanupTrackMixGraph() {
  trackSourceNode.value = null;
  trackInputGain.value = null;
  trackLowFilter.value = null;
  trackMidFilter.value = null;
  trackHighFilter.value = null;
  trackPanNode.value = null;
  trackOutputGain.value = null;
  trackAnalyser.value = null;
  trackAudioCtx.value = null;
}

function applyMasterEqToGraph() {
  if (masterLowFilter.value)
    masterLowFilter.value.gain.value = Number(masterLow.value || 0);
  if (masterMidFilter.value)
    masterMidFilter.value.gain.value = Number(masterMid.value || 0);
  if (masterHighFilter.value)
    masterHighFilter.value.gain.value = Number(masterHigh.value || 0);
  if (masterInputGain.value) masterInputGain.value.gain.value = 1;
  if (masterOutputGain.value)
    masterOutputGain.value.gain.value = Math.max(
      0.001,
      Number(masterVolume.value || 0) / 100,
    );
}

function stopMeterLoop() {
  if (meterFrame.value) {
    window.cancelAnimationFrame(meterFrame.value);
    meterFrame.value = 0;
  }
  masterMeterLevel.value = 8;
  tracks.value.forEach((track) => {
    track.meterLevel = 8;
  });
}

function syncMeterLoop() {
  const analyser = trackAnalyser.value;
  if (!analyser || !audioEl.value || audioEl.value.paused) {
    stopMeterLoop();
    return;
  }

  if (
    !meterData.value ||
    meterData.value.length !== analyser.frequencyBinCount
  ) {
    meterData.value = new Uint8Array(analyser.frequencyBinCount);
  }

  analyser.getByteFrequencyData(meterData.value);

  let peak = 0;
  for (let i = 0; i < meterData.value.length; i += 1) {
    if (meterData.value[i] > peak) peak = meterData.value[i];
  }

  const next = Math.max(8, Math.round((peak / 255) * 100));
  masterMeterLevel.value = next;

  const activeId = selectedTrackId.value || "";
  tracks.value.forEach((track) => {
    const visible = !track.muted && (!activeId || track.id === activeId);
    track.meterLevel = visible ? next : 8;
  });

  meterFrame.value = window.requestAnimationFrame(syncMeterLoop);
}

function startMeterLoop() {
  try {
    const ctx = masterAudioCtx.value || trackAudioCtx.value || null;
    const outputNode = masterOutputGain.value || trackOutputGain.value || null;

    if (ctx && outputNode && !trackAnalyser.value) {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      outputNode.connect(analyser);
      trackAnalyser.value = analyser;
    }
  } catch (_e) {}

  if (meterFrame.value) return;
  meterFrame.value = window.requestAnimationFrame(syncMeterLoop);
}

function stopSelectedClipPlayback() {
  if (clipPlaybackFrame.value) {
    window.cancelAnimationFrame(clipPlaybackFrame.value);
    clipPlaybackFrame.value = 0;
  }
}

function stopTransportSources() {
  const active = Array.isArray(transportSources.value)
    ? transportSources.value
    : [];
  active.forEach((source) => {
    try {
      source.onended = null;
    } catch (_e) {}
    try {
      source.stop(0);
    } catch (_e) {}
    try {
      source.disconnect();
    } catch (_e) {}
  });
  transportSources.value = [];
  isTransportRunning.value = false;
}

function getSelectedClipBounds() {
  const clip = selectedClip.value;
  if (!clip) return null;

  const selectedAssetId = String(selectedAsset.value?.id || "");
  const clipAssetId = String(clip?.assetId || "");
  if (selectedAssetId && clipAssetId && clipAssetId !== selectedAssetId)
    return null;
  if (selectedAssetId && !clipAssetId) return null;

  const start = Math.max(0, Number(clip.start || 0));
  const end = Math.max(start, Number(clip.end || start));
  return { clip, start, end };
}

function getSelectedClipEnvelopeGain() {
  const bounds = getSelectedClipBounds();
  if (!bounds) return 1;

  const { clip, start, end } = bounds;
  const now = Number(audioEl.value?.currentTime || 0);

  if (now < start || now > end) return 0.0001;

  const fadeIn = Math.max(0, Number(clip.fadeIn || 0));
  const fadeOut = Math.max(0, Number(clip.fadeOut || 0));
  const gainDb = Number(clip.gain || 0);
  const gainLinear = Math.pow(10, gainDb / 20);

  let env = 1;

  if (fadeIn > 0 && now < start + fadeIn) {
    env = Math.min(env, Math.max(0.0001, (now - start) / fadeIn));
  }

  if (fadeOut > 0 && now > end - fadeOut) {
    env = Math.min(env, Math.max(0.0001, (end - now) / fadeOut));
  }

  return Math.max(0.0001, gainLinear * env);
}

function applySelectedClipEnvelope() {
  const targetGain = trackInputGain.value || masterInputGain.value || null;
  if (targetGain) {
    targetGain.gain.value = getSelectedClipEnvelopeGain();
  }
}
// TM_AUDIO_SINGLE_GRAPH_V1

function syncSelectedClipPlayback() {
  const el = audioEl.value;
  const bounds = getSelectedClipBounds();

  if (!el || !bounds || el.paused) {
    stopSelectedClipPlayback();
    return;
  }

  const { start, end } = bounds;

  if (el.currentTime < start) {
    el.currentTime = start;
  }

  if (el.currentTime >= end) {
    el.pause();
    el.currentTime = end;
    playhead.value = end;
    applySelectedClipEnvelope();
    stopSelectedClipPlayback();
    return;
  }

  playhead.value = el.currentTime;
  applySelectedClipEnvelope();
  clipPlaybackFrame.value = window.requestAnimationFrame(
    syncSelectedClipPlayback,
  );
}

function startSelectedClipPlayback() {
  stopSelectedClipPlayback();
  clipPlaybackFrame.value = window.requestAnimationFrame(
    syncSelectedClipPlayback,
  );
}

const masterAudioCtx = ref(null);
const masterSourceNode = ref(null);
const masterInputGain = ref(null);
const masterLowFilter = ref(null);
const masterMidFilter = ref(null);
const masterHighFilter = ref(null);
const masterOutputGain = ref(null);
const assetBufferCache = ref(new Map());
const trackBusRegistry = ref(new Map());
const transportSources = ref([]);

function ensureMasterAudioGraph() {
  if (!audioEl.value) return false;
  if (masterAudioCtx.value && masterSourceNode.value) {
    applyMasterEqToGraph();
    return true;
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return true;

  const ctx = new AudioCtx();

  trackAnalyser.value = ctx.createAnalyser();
  trackAnalyser.value.fftSize = 256;

  const output = ctx.createGain();

  const source = ctx.createMediaElementSource(audioEl.value);

  const trackInput = ctx.createGain();
  const trackLow = ctx.createBiquadFilter();
  const trackMid = ctx.createBiquadFilter();
  const trackHigh = ctx.createBiquadFilter();
  const trackPan = ctx.createStereoPanner();
  const trackOutput = ctx.createGain();

  const input = ctx.createGain();
  const low = ctx.createBiquadFilter();
  const mid = ctx.createBiquadFilter();
  const high = ctx.createBiquadFilter();

  output.connect(trackAnalyser.value);

  trackLow.type = "lowshelf";
  trackLow.frequency.value = 180;

  trackMid.type = "peaking";
  trackMid.frequency.value = 1200;
  trackMid.Q.value = 0.8;

  trackHigh.type = "highshelf";
  trackHigh.frequency.value = 4500;

  low.type = "lowshelf";
  low.frequency.value = 180;

  mid.type = "peaking";
  mid.frequency.value = 1200;
  mid.Q.value = 0.8;

  high.type = "highshelf";
  high.frequency.value = 4500;

  source.connect(trackInput);
  trackInput.connect(trackLow);
  trackLow.connect(trackMid);
  trackMid.connect(trackHigh);
  trackHigh.connect(trackPan);
  trackPan.connect(trackOutput);
  trackOutput.connect(trackAnalyser.value);
  trackOutput.connect(input);

  input.connect(low);
  low.connect(mid);
  mid.connect(high);
  high.connect(output);
  output.connect(ctx.destination);

  masterAudioCtx.value = ctx;
  masterSourceNode.value = source;
  masterInputGain.value = input;
  masterLowFilter.value = low;
  masterMidFilter.value = mid;
  masterHighFilter.value = high;
  masterOutputGain.value = output;

  trackInputGain.value = trackInput;
  trackLowFilter.value = trackLow;
  trackMidFilter.value = trackMid;
  trackHighFilter.value = trackHigh;
  trackPanNode.value = trackPan;
  trackOutputGain.value = trackOutput;

  applyMasterEqToGraph();
  return true;
}

async function resumeMasterAudioGraph() {
  if (!ensureMasterAudioGraph()) return false;
  if (masterAudioCtx.value?.state === "suspended") {
    try {
      await masterAudioCtx.value.resume();
    } catch (_e) {}
  }
  applyMasterEqToGraph();
  return true;
}

async function cleanupMasterAudioGraph() {
  stopMeterLoop();
  try {
    masterSourceNode.value?.disconnect();
  } catch (_e) {}
  try {
    masterInputGain.value?.disconnect();
  } catch (_e) {}
  try {
    masterLowFilter.value?.disconnect();
  } catch (_e) {}
  try {
    masterMidFilter.value?.disconnect();
  } catch (_e) {}
  try {
    masterHighFilter.value?.disconnect();
  } catch (_e) {}
  try {
    masterOutputGain.value?.disconnect();
  } catch (_e) {}
  try {
    if (masterAudioCtx.value && masterAudioCtx.value.state !== "closed") {
      await masterAudioCtx.value.close();
    }
  } catch (_e) {}
  masterSourceNode.value = null;
  masterInputGain.value = null;
  masterLowFilter.value = null;
  masterMidFilter.value = null;
  masterHighFilter.value = null;
  masterOutputGain.value = null;
  masterAudioCtx.value = null;
}

const filteredAssets = computed(() => {
  const q = assetSearch.value.trim().toLowerCase();
  if (!q) return assets.value;
  return assets.value.filter((asset) =>
    [
      asset.name,
      asset.kind,
      asset.duration,
      asset.bpm || "",
      asset.sourceLabel || "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
});

const totalClips = computed(() =>
  tracks.value.reduce((sum, track) => sum + track.clips.length, 0),
);

const selectedTrack = computed(
  () =>
    tracks.value.find((track) => track.id === selectedTrackId.value) || null,
);

const selectedClip = computed(() => {
  for (const track of tracks.value) {
    const clip = track.clips.find((item) => item.id === selectedClipId.value);
    if (clip) return clip;
  }
  return null;
});

function findFirstClipByAssetId(assetId) {
  const wanted = String(assetId || "");
  if (!wanted) return null;
  for (const track of tracks.value) {
    const clip = (track.clips || []).find(
      (item) => String(item.assetId || "") === wanted,
    );
    if (clip) return { track, clip };
  }
  return null;
}
// TM_AUDIO_CLIP_ASSET_SYNC_V3

const projectDurationLabel = computed(() =>
  formatSeconds(projectDuration.value),
);
const playheadLabel = computed(() => formatSeconds(playhead.value));

const playheadStyle = computed(() => ({
  left: `${Math.max(0, Math.min(100, (playhead.value / projectDuration.value) * 100))}%`,
}));

const rulerTicks = computed(() => {
  const ticks = [];
  for (let i = 0; i <= projectDuration.value; i += 10) ticks.push(i);
  return ticks;
});

function openFilePicker() {
  fileInput.value?.click();
}

async function startMicrophoneImport() {
  if (
    typeof navigator === "undefined" ||
    !navigator.mediaDevices?.getUserMedia
  ) {
    previewError.value = "Mikrofon není v tomto prohlížeči dostupný.";
    return;
  }

  if (typeof MediaRecorder === "undefined") {
    previewError.value = "MediaRecorder není v tomto prohlížeči dostupný.";
    return;
  }

  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const mimeType = MediaRecorder.isTypeSupported?.("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : "audio/webm";

    const recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType } : undefined,
    );
    const chunks = [];

    recorder.ondataavailable = (event) => {
      if (event?.data && event.data.size > 0) chunks.push(event.data);
    };

    previewError.value = "Nahrávám z mikrofonu 8 sekund…";

    recorder.start();

    await new Promise((resolve) => {
      const done = () => resolve();
      recorder.onstop = done;
      setTimeout(() => {
        try {
          if (recorder.state !== "inactive") recorder.stop();
        } catch (_stopErr) {
          resolve();
        }
      }, 8000);
    });

    const blob = new Blob(chunks, { type: mimeType || "audio/webm" });
    if (!blob.size) {
      previewError.value = "Mikrofonní záznam je prázdný.";
      return;
    }

    const src = URL.createObjectURL(blob);
    const asset = {
      id:
        "asset-mic-" +
        Date.now() +
        "-" +
        Math.random().toString(36).slice(2, 7),
      icon: "🎙",
      name: "Mic speech capture " + new Date().toLocaleTimeString("cs-CZ"),
      kind: "mic",
      duration: "—",
      bpm: null,
      file: null,
      url: src,
      src,
      sourceUrl: src,
      sourceLabel: "Microphone",
      mimeType: blob.type || "audio/webm",
      sizeBytes: Number(blob.size || 0),
      blob,
    };

    assets.value.unshift(asset);
    await hydrateAssetMetadata(asset);
    await selectAsset(asset);
    previewError.value = "Mikrofonní záznam byl přidán do knihovny.";
  } catch (error) {
    console.error("AudioEditor microphone import failed", error);
    previewError.value = "Přístup k mikrofonu nebo záznam se nepodařil.";
  } finally {
    try {
      (stream?.getTracks?.() || []).forEach((track) => track.stop());
    } catch (_e) {}
  }
}

async function openSpeechImportMenu() {
  const choice = window.prompt(
    "Import mluveného slova:\n1 = soubor z PC\n2 = URL / demo\n3 = mikrofon",
    "1",
  );

  if (!choice) return;

  const key = String(choice || "")
    .trim()
    .toLowerCase();

  if (key === "1" || key === "soubor" || key === "file") {
    previewError.value = "Vyber audio soubor z počítače.";
    openFilePicker();
    return;
  }

  if (key === "2" || key === "url" || key === "demo") {
    previewError.value =
      "Vlož URL audio souboru nebo napiš demo / podcast / audiobook / beat.";
    await importFromUrl();
    return;
  }

  if (key === "3" || key === "mic" || key === "mikrofon") {
    await startMicrophoneImport();
    return;
  }

  previewError.value = "Neznámá volba importu mluveného slova.";
}

function handleDrop(e) {
  const files = Array.from(e.dataTransfer.files || []);
  addFiles(files);
}

function handleFiles(e) {
  const files = Array.from(e.target.files || []);
  addFiles(files);
  e.target.value = "";
}

function goBack() {
  router.push("/canvas").catch(() => {});
}

async function togglePlayback() {
  const playbackAsset = resolvePlaybackAsset() || selectedAsset.value || null;
  if (playbackAsset) selectedAsset.value = playbackAsset;

  if (!playbackAsset) {
    previewError.value = "Vyber audio soubor, který chceš přehrát.";
    return;
  }

  const playbackSrc = getAssetSrc(playbackAsset);
  if (!String(playbackSrc || "").trim()) {
    previewError.value = "Vybraný asset nemá audio zdroj.";
    return;
  }

  ensureMasterAudioGraph();
  ensureTrackMixGraph();

  if (!audioEl.value) return;

  const src = getAssetSrc(playbackAsset);
  if (!src) {
    previewError.value = "Vybraný klip nemá napojený audio zdroj.";
    return;
  }

  previewError.value = "";

  stopTransportSources();

  if (!audioEl.value.src || audioEl.value.src !== src) {
    await loadAssetIntoPlayer(playbackAsset);
  }

  if (!audioEl.value.src) {
    previewError.value = "Audio soubor se nepodařilo načíst do přehrávače.";
    return;
  }

  const bounds = getSelectedClipBounds();
  if (bounds && audioEl.value.paused) {
    const outside =
      !Number.isFinite(audioEl.value.currentTime) ||
      audioEl.value.currentTime < bounds.start ||
      audioEl.value.currentTime >= bounds.end;

    if (outside) {
      audioEl.value.currentTime = bounds.start;
      playhead.value = bounds.start;
    }
  }

  if (audioEl.value.paused) {
    try {
      await resumeMasterAudioGraph();
      await resumeTrackMixGraph();
      applyMasterEqToGraph();
      applyTrackMixToGraph();
      applySelectedClipEnvelope();
      await audioEl.value.play();
      isPlaying.value = true;
      transportOffset.value = Number(
        audioEl.value.currentTime || playhead.value || 0,
      );
      transportStartTime.value = Number(masterAudioCtx.value?.currentTime || 0);
      startSelectedClipPlayback();
      startMeterLoop();
    } catch (error) {
      console.error("AudioEditor playback failed", error);
      previewError.value = "Přehrávání se nepodařilo spustit.";
      isPlaying.value = false;
    }
  } else {
    audioEl.value.pause();
    stopSelectedClipPlayback();
    stopTransportSources();
    isPlaying.value = false;
  }
}

function stopPlayback() {
  stopSelectedClipPlayback();
  stopTransportSources();
  if (audioEl.value) {
    audioEl.value.pause();
    const bounds = getSelectedClipBounds();
    const nextTime = bounds ? bounds.start : 0;
    audioEl.value.currentTime = nextTime;
    playhead.value = nextTime;
  } else {
    playhead.value = 0;
  }
  isPlaying.value = false;
}

function toStart() {
  if (audioEl.value) audioEl.value.currentTime = 0;
  playhead.value = 0;
}

function stepBackward() {
  if (audioEl.value && Number.isFinite(audioEl.value.currentTime)) {
    audioEl.value.currentTime = Math.max(0, audioEl.value.currentTime - 5);
    playhead.value = audioEl.value.currentTime;
    return;
  }
  playhead.value = Math.max(0, playhead.value - 5);
}

function stepForward() {
  if (audioEl.value && Number.isFinite(audioEl.value.currentTime)) {
    const max =
      Number.isFinite(audioEl.value.duration) && audioEl.value.duration > 0
        ? audioEl.value.duration
        : projectDuration.value;
    audioEl.value.currentTime = Math.min(max, audioEl.value.currentTime + 5);
    playhead.value = audioEl.value.currentTime;
    return;
  }
  playhead.value = Math.min(projectDuration.value, playhead.value + 5);
}

function toggleMeters() {
  showMeters.value = !showMeters.value;
}

async function ensureBackendProject() {
  if (backendProjectId.value) return backendProjectId.value;

  const routeProjectId = String(
    route?.query?.projectId || route?.params?.projectId || "",
  ).trim();

  if (routeProjectId) {
    backendProjectId.value = routeProjectId;
    return backendProjectId.value;
  }

  backendBusy.value = true;
  try {
    const created = await audioEditorApi.createAudioProject({
      title: String(projectTitle.value || "Bez názvu audio projektu"),
      kind: "audiobook",
      meta: { tags: ["audio"], locale: "cs-CZ" },
    });
    const nextId = String(
      created?.projectId || created?.project?._id || created?.project?.id || "",
    ).trim();
    if (!nextId)
      throw new Error("Audio project create returned empty projectId.");
    backendProjectId.value = nextId;
    try {
      await router.replace({
        path: "/studio/audio",
        query: { ...(route?.query || {}), projectId: nextId },
      });
    } catch (_e) {}
    return backendProjectId.value;
  } finally {
    backendBusy.value = false;
  }
}

function buildBackendAudioDocPayload() {
  return {
    timeline: {
      durationSec: Number(projectDuration.value || 120),
      playheadSec: Number(playhead.value || 0),
    },
    master: {
      fx: Array.isArray(masterFx.value)
        ? masterFx.value.map((fx) => ({ ...(fx || {}) }))
        : [],
    },
    tracks: (tracks.value || []).map((track) => ({
      id: track.id,
      name: track.name,
      type: track.type || "",
      color: track.color || "#8b5cf6",
      level: Number(track.level ?? 100),
      pan: Number(track.pan ?? 0),
      low: Number(track.low ?? 0),
      mid: Number(track.mid ?? 0),
      high: Number(track.high ?? 0),
      muted: !!track.muted,
      solo: !!track.solo,
      armed: !!track.armed,
      output: String(track.output || "master"),
      peakLevel: Number(track.peakLevel ?? track.meterLevel ?? 0),
      rmsLevel: Number(
        track.rmsLevel ??
          Math.max(
            0,
            Math.min(100, Math.round(Number(track.meterLevel ?? 0) * 0.72)),
          ),
      ),
      fx: Array.isArray(track.fx)
        ? track.fx.map((fx) => ({ ...(fx || {}) }))
        : [],
      clips: Array.isArray(track.clips)
        ? track.clips.map((clip) => ({
            id: clip.id,
            assetId: clip.assetId || "",
            name: clip.name || "Clip",
            start: Number(clip.start ?? 0),
            end: Number(clip.end ?? 0),
            gain: Number(clip.gain ?? 0),
            fadeIn: Number(clip.fadeIn ?? 0),
            fadeOut: Number(clip.fadeOut ?? 0),
            color: clip.color || track.color || "#8b5cf6",
          }))
        : [],
    })),
    bookMeta: {
      title: String(
        audiobookBookMeta.value?.title ||
          projectTitle.value ||
          "Bez názvu audio projektu",
      ),
      author: String(audiobookBookMeta.value?.author || ""),
      narrator: String(audiobookBookMeta.value?.narrator || ""),
      language: String(audiobookBookMeta.value?.language || "cs-CZ"),
      description: String(audiobookBookMeta.value?.description || ""),
      coverUrl: String(audiobookBookMeta.value?.coverUrl || ""),
    },
    audiobookChapters: (Array.isArray(audiobookChapters.value)
      ? audiobookChapters.value
      : []
    ).map((chapter, index) => ({
      id: String(chapter?.id || "chapter-" + String(index + 1)),
      order: Number(chapter?.order ?? index + 1),
      title: String(chapter?.title || "Kapitola " + String(index + 1)),
      note: String(chapter?.note || ""),
      script: String(chapter?.script || ""),
      status: String(chapter?.status || "draft"),
    })),
    activeAudiobookChapterId: String(activeAudiobookChapterId.value || ""),
    publishMeta: {
      visibility: "private",
    },
  };
}

function hydrateEditorFromBackendCurrent(payload) {
  const current = payload?.current || {};
  const currentDoc =
    current && typeof current.doc === "object" && current.doc
      ? current.doc
      : {};
  const project = payload?.project || {};

  if (typeof project?.title === "string" && project.title.trim()) {
    projectTitle.value = project.title.trim();
  } else if (
    typeof currentDoc?.bookMeta?.title === "string" &&
    currentDoc.bookMeta.title.trim()
  ) {
    projectTitle.value = currentDoc.bookMeta.title.trim();
  }

  if (currentDoc?.bookMeta && typeof currentDoc.bookMeta === "object") {
    audiobookBookMeta.value = {
      title: String(currentDoc.bookMeta.title || projectTitle.value || ""),
      author: String(currentDoc.bookMeta.author || ""),
      narrator: String(currentDoc.bookMeta.narrator || ""),
      language: String(currentDoc.bookMeta.language || "cs-CZ"),
      description: String(currentDoc.bookMeta.description || ""),
      coverUrl: String(currentDoc.bookMeta.coverUrl || ""),
    };
  }

  if (
    Array.isArray(currentDoc?.audiobookChapters) &&
    currentDoc.audiobookChapters.length
  ) {
    audiobookChapters.value = currentDoc.audiobookChapters.map(
      (chapter, index) => ({
        id: String(chapter?.id || "chapter-" + String(index + 1)),
        order: Number(chapter?.order ?? index + 1),
        title: String(chapter?.title || "Kapitola " + String(index + 1)),
        note: String(chapter?.note || ""),
        script: String(chapter?.script || ""),
        status: String(chapter?.status || "draft"),
      }),
    );
  }

  if (typeof currentDoc?.activeAudiobookChapterId === "string") {
    activeAudiobookChapterId.value = String(
      currentDoc.activeAudiobookChapterId ||
        audiobookChapters.value?.[0]?.id ||
        "",
    );
  } else if (String(activeAudiobookChapterId.value || "").trim() === "") {
    activeAudiobookChapterId.value = String(
      audiobookChapters.value?.[0]?.id || "",
    );
  }

  if (Array.isArray(currentDoc?.master?.fx)) {
    masterFx.value = currentDoc.master.fx.map((fx) => ({ ...(fx || {}) }));
  }
  if (Array.isArray(currentDoc?.tracks) && currentDoc.tracks.length) {
    tracks.value = currentDoc.tracks.map((track, idx) => ({
      id: track.id || `track-${idx + 1}`,
      name: track.name || `Track ${idx + 1}`,
      type: track.type || "Audio",
      color: track.color || "#8b5cf6",
      icon: track.icon || "🎚",
      level: Number(track.level ?? 100),
      pan: Number(track.pan ?? 0),
      low: Number(track.low ?? 0),
      mid: Number(track.mid ?? 0),
      high: Number(track.high ?? 0),
      muted: !!track.muted,
      solo: !!track.solo,
      armed: !!track.armed,
      meterLevel: Number(track.meterLevel ?? 8),
      output: String(track.output || "master"),
      peakLevel: Number(track.peakLevel ?? track.meterLevel ?? 0),
      rmsLevel: Number(
        track.rmsLevel ??
          Math.max(
            0,
            Math.min(100, Math.round(Number(track.meterLevel ?? 0) * 0.72)),
          ),
      ),
      fx: Array.isArray(track.fx)
        ? track.fx.map((fx) => ({ ...(fx || {}) }))
        : [],
      clips: Array.isArray(track.clips)
        ? track.clips.map((clip) => ({
            id:
              clip.id ||
              `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            assetId: clip.assetId || "",
            name: clip.name || "Clip",
            start: Number(clip.start ?? 0),
            end: Number(clip.end ?? 0),
            gain: Number(clip.gain ?? 0),
            fadeIn: Number(clip.fadeIn ?? 0),
            fadeOut: Number(clip.fadeOut ?? 0),
            color: clip.color || track.color || "#8b5cf6",
          }))
        : [],
    }));
  }

  if (Number.isFinite(Number(currentDoc?.timeline?.playheadSec))) {
    playhead.value = Number(currentDoc.timeline.playheadSec);
  }

  selectedTrackId.value = String(
    tracks.value?.[0]?.id || selectedTrackId.value || "",
  );
  const flatClips = tracks.value.flatMap((track) => track.clips || []);
  selectedClipId.value = String(flatClips?.[0]?.id || "");
}

async function loadBackendProjectCurrent() {
  const pid = await ensureBackendProject();
  if (!pid) return false;
  backendBusy.value = true;
  try {
    const payload = await audioEditorApi.getAudioProjectCurrent(pid);

    backendProjectMeta.value =
      payload && typeof payload.project === "object" ? payload.project : null;

    backendCurrentMeta.value =
      payload && typeof payload.current === "object" ? payload.current : null;

    hydrateEditorFromBackendCurrent(payload || {});
    backendProjectLoaded.value = true;
    previewError.value = "";

    if (backendProjectMeta.value?._id) {
      backendProjectId.value = String(backendProjectMeta.value._id);
    }

    const currentVersion = Number(
      backendProjectMeta.value?.currentVersion ??
        backendCurrentMeta.value?.version ??
        0,
    );

    if (currentVersion > 0 && !backendLastSavedAt.value) {
      backendLastSavedAt.value =
        backendProjectMeta.value?.updatedAt || new Date().toISOString();
    }

    const renderJobId =
      backendCurrentMeta.value?.doc?.output?.renderJobId ||
      backendProjectMeta.value?.doc?.output?.renderJobId ||
      "";

    if (renderJobId) {
      backendLastRenderJobId.value = String(renderJobId);
    }

    await loadBackendVersions();
    await loadBackendRenderJobs();
    return true;
  } catch (error) {
    console.error("AudioEditor load backend current failed", error);
    previewError.value = "Načtení backend audio projektu se nepovedlo.";
    return false;
  } finally {
    backendBusy.value = false;
  }
}

async function loadBackendVersions() {
  const pid = await ensureBackendProject();
  if (!pid) {
    backendVersions.value = [];
    return false;
  }

  backendVersionsLoading.value = true;
  try {
    const payload = await audioEditorApi.listAudioProjectVersions(pid, {
      limit: 10,
    });
    backendVersions.value = Array.isArray(payload?.items) ? payload.items : [];
    return true;
  } catch (error) {
    console.error("AudioEditor load backend versions failed", error);
    backendVersions.value = [];
    return false;
  } finally {
    backendVersionsLoading.value = false;
  }
}

async function loadBackendRenderJobs() {
  const pid = await ensureBackendProject();
  if (!pid) {
    backendRenderJobs.value = [];
    return false;
  }

  backendRenderJobsLoading.value = true;
  try {
    const payload = await audioEditorApi.listAudioRenderJobs({
      projectId: pid,
      limit: 10,
    });
    backendRenderJobs.value = Array.isArray(payload?.items)
      ? payload.items
      : [];
    return true;
  } catch (error) {
    console.error("AudioEditor load render jobs failed", error);
    backendRenderJobs.value = [];
    return false;
  } finally {
    backendRenderJobsLoading.value = false;
  }
}

async function saveProject() {
  saveLocalDraft({ silent: true });
  backendBusy.value = true;
  try {
    const pid = await ensureBackendProject();
    const payload = {
      doc: buildBackendAudioDocPayload(),
      meta: {
        tags: ["audio", "editor"],
        locale: "cs-CZ",
      },
      title: String(projectTitle.value || "Bez názvu audio projektu"),
    };
    await audioEditorApi.createAudioProjectVersion(pid, payload);
    backendLastSavedAt.value = new Date().toISOString();
    previewError.value = "";
    await loadBackendProjectCurrent();
    window.alert("Projekt uložen do backendu.");
  } catch (error) {
    console.error("AudioEditor backend save failed", error);
    previewError.value = "Uložení projektu do backendu se nepovedlo.";
    window.alert("Uložení projektu do backendu se nepovedlo.");
  } finally {
    backendBusy.value = false;
  }
}

async function exportProject() {
  backendBusy.value = true;
  try {
    const pid = await ensureBackendProject();
    const response = await audioEditorApi.requestAudioRender(pid, {
      title: String(projectTitle.value || "Audio export"),
      format: "mp3",
      visibility: "private",
    });
    backendLastRenderJobId.value = String(response?.job?._id || "");
    previewError.value = "";
    window.alert(
      backendLastRenderJobId.value
        ? `Render job vytvořen: ${backendLastRenderJobId.value}`
        : "Render job byl vytvořen.",
    );
    await loadBackendProjectCurrent();
  } catch (error) {
    console.error("AudioEditor render request failed", error);
    previewError.value = "Vytvoření render jobu se nepovedlo.";
    window.alert("Vytvoření render jobu se nepovedlo.");
  } finally {
    backendBusy.value = false;
  }
}

function selectTrack(trackId) {
  selectedTrackId.value = trackId;
  applyTrackMixToGraph();
}

function toggleTrackArm(trackId) {
  const track = tracks.value.find((item) => item.id === trackId);
  if (!track) return;
  track.armed = !track.armed;
  applyTrackMixToGraph();
}

function toggleTrackSolo(trackId) {
  const track = tracks.value.find((item) => item.id === trackId);
  if (!track) return;
  track.solo = !track.solo;
  applyTrackMixToGraph();
}

function toggleTrackMute(trackId) {
  const track = tracks.value.find((item) => item.id === trackId);
  if (!track) return;
  track.muted = !track.muted;
  applyTrackMixToGraph();
}

function setTrackLevel(trackId, value) {
  const track = tracks.value.find((item) => item.id === trackId);
  if (!track) return;
  track.level = Math.max(0, Math.min(120, Number(value || 0)));
  applyTrackMixToGraph();
}

function setTrackPan(trackId, value) {
  const track = tracks.value.find((item) => item.id === trackId);
  if (!track) return;
  track.pan = Math.max(-100, Math.min(100, Number(value || 0)));
  applyTrackMixToGraph();
}

function setMasterVolumeValue(value) {
  masterVolume.value = Math.max(0, Math.min(120, Number(value || 0)));
  applyMasterEqToGraph();
}

function buildDefaultFxByType(type = "eq") {
  const kind = String(type || "eq");
  if (kind === "compressor")
    return {
      type: "compressor",
      name: "Compressor",
      enabled: true,
      bypass: false,
      threshold: -18,
      ratio: 4,
      attack: 20,
      release: 180,
    };
  if (kind === "reverb")
    return {
      type: "reverb",
      name: "Reverb",
      enabled: true,
      bypass: false,
      roomSize: 42,
      decay: 2.4,
      preDelay: 18,
      mix: 24,
    };
  if (kind === "delay")
    return {
      type: "delay",
      name: "Delay",
      enabled: true,
      bypass: false,
      time: 320,
      feedback: 35,
      mix: 20,
      sync: "1/4",
    };
  if (kind === "limiter")
    return {
      type: "limiter",
      name: "Limiter",
      enabled: true,
      bypass: false,
      ceiling: -0.8,
      release: 120,
    };
  if (kind === "analyzer")
    return { type: "analyzer", name: "Analyzer", enabled: true, bypass: false };
  return {
    type: "eq",
    name: "EQ",
    enabled: true,
    bypass: false,
    low: 0,
    mid: 0,
    high: 0,
  };
}

function ensureTrackFxDefaults(track) {
  if (!track || typeof track !== "object") return track;
  if (!Array.isArray(track.fx)) track.fx = [];
  if (!track.output) track.output = "master";
  if (!Number.isFinite(Number(track.peakLevel)))
    track.peakLevel = Number(track.meterLevel ?? 0);
  if (!Number.isFinite(Number(track.rmsLevel)))
    track.rmsLevel = Math.max(
      0,
      Math.min(100, Math.round(Number(track.meterLevel ?? 0) * 0.72)),
    );
  return track;
}

function ensureMasterFxSlot(slotIndex) {
  const idx = Math.max(0, Number(slotIndex || 0));
  const defaults = ["limiter", "compressor", "analyzer"];
  while (masterFx.value.length <= idx) {
    masterFx.value.push(
      buildDefaultFxByType(defaults[masterFx.value.length] || "eq"),
    );
  }
  if (!masterFx.value[idx])
    masterFx.value[idx] = buildDefaultFxByType(defaults[idx] || "eq");
  return masterFx.value[idx];
}

function getTrackById(trackId) {
  return (
    tracks.value.find(
      (item) => String(item?.id || "") === String(trackId || ""),
    ) || null
  );
}

function getOrCreateTrackFx(track, slotIndex) {
  ensureTrackFxDefaults(track);
  const idx = Math.max(0, Number(slotIndex || 0));
  const defaults = ["eq", "compressor", "reverb", "delay"];
  while (track.fx.length <= idx) {
    track.fx.push(buildDefaultFxByType(defaults[track.fx.length] || "eq"));
  }
  if (!track.fx[idx])
    track.fx[idx] = buildDefaultFxByType(defaults[idx] || "eq");
  return track.fx[idx];
}

tracks.value.forEach((track) => ensureTrackFxDefaults(track));

function setTrackEq(trackId, band, value) {
  const track = getTrackById(trackId);
  const key = String(band || "");
  if (!track || !["low", "mid", "high"].includes(key)) return;
  track[key] = Math.max(-12, Math.min(12, Number(value || 0)));
  const fx = getOrCreateTrackFx(track, 0);
  fx.type = "eq";
  fx.name = "EQ";
  fx[key] = Number(track[key] || 0);
  applyTrackMixToGraph();
}

function setTrackOutput(trackId, value) {
  const track = getTrackById(trackId);
  if (!track) return;
  ensureTrackFxDefaults(track);
  track.output = String(value || "master");
  applyTrackMixToGraph();
}

function setMasterEq(band, value) {
  const key = String(band || "");
  const next = Math.max(-12, Math.min(12, Number(value || 0)));
  if (key === "low") masterLow.value = next;
  if (key === "mid") masterMid.value = next;
  if (key === "high") masterHigh.value = next;
  applyMasterEqToGraph();
}

function openTrackFx(trackId, slotIndex) {
  const track = getTrackById(trackId);
  if (!track) return;
  ensureTrackFxDefaults(track);
  selectedTrackId.value = String(track.id || "");
  fxInspectorTargetType.value = "track";
  fxInspectorTrackId.value = String(track.id || "");
  fxInspectorSlotIndex.value = Math.max(0, Number(slotIndex || 0));
  getOrCreateTrackFx(track, fxInspectorSlotIndex.value);
  activeInspectorTab.value = "fx";
}

function openMasterFx(slotIndex) {
  fxInspectorTargetType.value = "master";
  fxInspectorTrackId.value = "";
  fxInspectorSlotIndex.value = Math.max(0, Number(slotIndex || 0));
  ensureMasterFxSlot(fxInspectorSlotIndex.value);
  activeInspectorTab.value = "fx";
}

function closeFxInspector() {
  activeInspectorTab.value =
    fxInspectorTargetType.value === "master" ? "project" : "track";
}

function updateFxFromInspector(nextFx) {
  const payload = {
    ...buildDefaultFxByType(String(nextFx?.type || "eq")),
    ...(nextFx || {}),
  };

  if (fxInspectorTargetType.value === "master") {
    masterFx.value[fxInspectorSlotIndex.value] = payload;
    if (payload.type === "eq") {
      if (Number.isFinite(Number(payload.low)))
        masterLow.value = Number(payload.low);
      if (Number.isFinite(Number(payload.mid)))
        masterMid.value = Number(payload.mid);
      if (Number.isFinite(Number(payload.high)))
        masterHigh.value = Number(payload.high);
    }
    applyMasterEqToGraph();
    return;
  }

  const track = getTrackById(fxInspectorTrackId.value);
  if (!track) return;
  track.fx[fxInspectorSlotIndex.value] = payload;

  if (payload.type === "eq") {
    if (Number.isFinite(Number(payload.low))) track.low = Number(payload.low);
    if (Number.isFinite(Number(payload.mid))) track.mid = Number(payload.mid);
    if (Number.isFinite(Number(payload.high)))
      track.high = Number(payload.high);
  }
  applyTrackMixToGraph();
}

function removeFxFromInspector() {
  if (fxInspectorTargetType.value === "master") {
    if (
      Array.isArray(masterFx.value) &&
      masterFx.value.length > fxInspectorSlotIndex.value
    ) {
      masterFx.value.splice(fxInspectorSlotIndex.value, 1);
    }
    closeFxInspector();
    return;
  }

  const track = getTrackById(fxInspectorTrackId.value);
  if (!track || !Array.isArray(track.fx)) return;
  if (track.fx.length > fxInspectorSlotIndex.value) {
    track.fx.splice(fxInspectorSlotIndex.value, 1);
  }
  closeFxInspector();
}

function selectClip(trackId, clip) {
  selectedTrackId.value = trackId;
  selectedClipId.value = clip.id;

  const linkedAsset = clip?.assetId
    ? assets.value.find((asset) => String(asset.id) === String(clip.assetId)) ||
      null
    : null;

  if (linkedAsset) {
    selectedAsset.value = linkedAsset;
    previewError.value = "";
    Promise.resolve(loadAssetIntoPlayer(linkedAsset)).catch(() => {});
    Promise.resolve(generateWaveformForAsset(linkedAsset)).catch(() => {});
  } else if (clip?.assetId) {
    previewError.value = "Klip odkazuje na asset, který v knihovně chybí.";
  }

  applyTrackMixToGraph();

  if (audioEl.value) {
    const start = Math.max(0, Number(clip?.start || 0));
    audioEl.value.currentTime = start;
    playhead.value = start;
  }

  applySelectedClipEnvelope();
}

function splitClipAtPlayhead() {
  const track = selectedTrack.value;
  const clip = selectedClip.value;
  if (!track || !clip) {
    previewError.value = "Nejdřív vyber klip, který chceš rozdělit.";
    return;
  }

  const cut = snapTime(playhead.value);
  if (cut <= clip.start || cut >= clip.end) {
    previewError.value = "Playhead musí být uvnitř vybraného klipu.";
    return;
  }

  previewError.value = "";

  const leftClip = {
    ...clip,
    end: cut,
  };

  const rightClip = {
    ...clip,
    id: "clip-" + Date.now(),
    name: clip.name + " B",
    start: cut,
  };

  const idx = track.clips.findIndex((item) => item.id === clip.id);
  if (idx === -1) return;

  track.clips.splice(idx, 1, leftClip, rightClip);
  selectedClipId.value = rightClip.id;
}

async function selectAsset(asset) {
  stopTransportSources();
  stopSelectedClipPlayback();
  if (audioEl.value) {
    try {
      audioEl.value.pause();
    } catch (_e) {}
  }
  isPlaying.value = false;
  selectedAsset.value = asset;
  previewError.value = "";

  const linked = findFirstClipByAssetId(asset?.id);
  if (linked) {
    selectedTrackId.value = linked.track.id;
    selectedClipId.value = linked.clip.id;
    const start = Math.max(0, Number(linked.clip.start || 0));
    playhead.value = start;
    if (audioEl.value) audioEl.value.currentTime = start;
  } else {
    selectedTrackId.value = "";
    selectedClipId.value = "";
    playhead.value = 0;
    if (audioEl.value) audioEl.value.currentTime = 0;
  }

  await loadAssetIntoPlayer(asset);
  await generateWaveformForAsset(asset);
  applyTrackMixToGraph();
  applySelectedClipEnvelope();
}

function removeAsset(asset) {
  const assetId = String(asset?.id || "");
  if (!assetId) return;

  const linked = findFirstClipByAssetId(assetId);
  if (linked) {
    previewError.value =
      "Soubor je použitý v timeline klipu. Nejdřív odstraň nebo přepoj klip.";
    return;
  }

  const target =
    (assets.value || []).find((item) => String(item?.id || "") === assetId) ||
    null;
  if (!target) return;

  const src = getAssetSrc(target);
  const isActive = String(selectedAsset.value?.id || "") === assetId;

  if (isActive) {
    stopTransportSources();
    stopSelectedClipPlayback();
    if (audioEl.value) {
      try {
        audioEl.value.pause();
      } catch (_e) {}
      try {
        audioEl.value.removeAttribute("src");
      } catch (_e) {}
      try {
        audioEl.value.load();
      } catch (_e) {}
      try {
        audioEl.value.currentTime = 0;
      } catch (_e) {}
    }
    isPlaying.value = false;
    selectedAsset.value = null;
    selectedTrackId.value = "";
    selectedClipId.value = "";
    playhead.value = 0;
    waveformBars.value = buildFallbackWaveform("empty");
  }

  assets.value = (assets.value || []).filter(
    (item) => String(item?.id || "") !== assetId,
  );

  try {
    if (
      assetBufferCache.value &&
      typeof assetBufferCache.value.delete === "function"
    ) {
      assetBufferCache.value.delete(assetId);
    }
  } catch (_e) {}

  Promise.resolve(deletePersistedAudioAsset(assetId)).catch(() => {});

  if (src && /^blob:/i.test(String(src || ""))) {
    try {
      URL.revokeObjectURL(src);
    } catch (_e) {}
    const idx = objectUrls.indexOf(src);
    if (idx >= 0) objectUrls.splice(idx, 1);
  }

  if (!isActive && !selectedAsset.value && assets.value.length) {
    previewError.value = "Soubor byl smazán.";
    return;
  }

  previewError.value = "Soubor byl smazán.";
  Promise.resolve(saveLocalDraft({ silent: true })).catch(() => {});
}

function clipStyle(clip) {
  const left = (clip.start / projectDuration.value) * 100;
  const width = ((clip.end - clip.start) / projectDuration.value) * 100;
  return {
    left: String(left) + "%",
    width: String(Math.max(width, 3)) + "%",
    "--clip-color": clip.color || "#7c5cff",
  };
}

function snapTime(value) {
  return Math.max(0, Math.round(value));
}

function setPlayheadFromClientX(clientX, element) {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
  const next = snapTime(
    Math.max(0, Math.min(projectDuration.value, ratio * projectDuration.value)),
  );
  playhead.value = next;
  if (audioEl.value) {
    const max =
      Number.isFinite(audioEl.value.duration) && audioEl.value.duration > 0
        ? audioEl.value.duration
        : projectDuration.value;
    audioEl.value.currentTime = Math.min(max, next);
  }
}

function handleRulerScrubStart(event) {
  rulerScrubState.value = true;
  setPlayheadFromClientX(event.clientX, event.currentTarget);
  window.addEventListener("mousemove", onRulerScrubMove);
  window.addEventListener("mouseup", onRulerScrubEnd);
}

function onRulerScrubMove(event) {
  if (!rulerScrubState.value) return;
  const ruler = document.querySelector(".tm-ruler");
  setPlayheadFromClientX(event.clientX, ruler);
}

function onRulerScrubEnd() {
  rulerScrubState.value = false;
  window.removeEventListener("mousemove", onRulerScrubMove);
  window.removeEventListener("mouseup", onRulerScrubEnd);
}

function handleClipMoveStart(trackId, clip, event) {
  if (event.target?.closest(".tm-clip__handle")) return;
  const lane = event.currentTarget?.closest(".tm-track__lane");
  if (!lane) return;
  event.preventDefault();

  clipMoveState.value = {
    trackId,
    clipId: clip.id,
    startX: event.clientX,
    laneWidth: lane.getBoundingClientRect().width || 1,
    originalStart: clip.start,
    originalEnd: clip.end,
  };

  window.addEventListener("mousemove", onClipMove);
  window.addEventListener("mouseup", onClipMoveEnd);
}

function onClipMove(event) {
  const state = clipMoveState.value;
  if (!state) return;

  const clip = findClip(state.trackId, state.clipId);
  if (!clip) return;

  const duration = Math.max(1, state.originalEnd - state.originalStart);
  const deltaSeconds =
    ((event.clientX - state.startX) / state.laneWidth) * projectDuration.value;
  const nextStart = snapTime(
    Math.max(
      0,
      Math.min(
        projectDuration.value - duration,
        state.originalStart + deltaSeconds,
      ),
    ),
  );

  clip.start = nextStart;
  clip.end = nextStart + duration;
}

function onClipMoveEnd() {
  clipMoveState.value = null;
  window.removeEventListener("mousemove", onClipMove);
  window.removeEventListener("mouseup", onClipMoveEnd);
}

function findTrack(trackId) {
  return tracks.value.find((track) => track.id === trackId) || null;
}

function findClip(trackId, clipId) {
  const track = findTrack(trackId);
  return track?.clips.find((clip) => clip.id === clipId) || null;
}

function handleTrackDragEnter(trackId) {
  dropTrackId.value = trackId;
}

function handleTrackDragLeave(trackId) {
  if (dropTrackId.value === trackId) dropTrackId.value = "";
}

function handleClipDragStart(trackId, clip, event) {
  clipDragState.value = { trackId, clipId: clip.id };
  try {
    event.dataTransfer.effectAllowed = "move";
  } catch (_e) {}
}

function handleTrackDrop(trackId, event) {
  const lane = event.currentTarget;
  const state = clipDragState.value;
  if (!lane || !state) return;

  const sourceTrack = findTrack(state.trackId);
  const targetTrack = findTrack(trackId);
  const clip = findClip(state.trackId, state.clipId);
  if (!sourceTrack || !targetTrack || !clip) return;

  const rect = lane.getBoundingClientRect();
  const ratio = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0;
  const start = snapTime(
    Math.max(0, Math.min(projectDuration.value, ratio * projectDuration.value)),
  );
  const duration = Math.max(1, clip.end - clip.start);

  const moved = {
    ...clip,
    start,
    end: Math.min(projectDuration.value, start + duration),
  };
  sourceTrack.clips = sourceTrack.clips.filter((item) => item.id !== clip.id);
  targetTrack.clips.push(moved);

  selectedTrackId.value = trackId;
  selectedClipId.value = clip.id;
  dropTrackId.value = "";
  clipDragState.value = null;
}

function handleClipTrimStart(trackId, clip, edge, event) {
  clipTrimState.value = {
    trackId,
    clipId: clip.id,
    edge,
    startX: event.clientX,
    originalStart: clip.start,
    originalEnd: clip.end,
  };
  window.addEventListener("mousemove", onClipTrimMove);
  window.addEventListener("mouseup", onClipTrimEnd);
}

function onClipTrimMove(event) {
  const state = clipTrimState.value;
  if (!state) return;
  const clip = findClip(state.trackId, state.clipId);
  if (!clip) return;

  const delta = (event.clientX - state.startX) / 12;

  if (state.edge === "start") {
    clip.start = snapTime(
      Math.min(state.originalEnd - 1, Math.max(0, state.originalStart + delta)),
    );
  } else {
    clip.end = snapTime(
      Math.max(
        state.originalStart + 1,
        Math.min(projectDuration.value, state.originalEnd + delta),
      ),
    );
  }
}

function onClipTrimEnd() {
  clipTrimState.value = null;
  window.removeEventListener("mousemove", onClipTrimMove);
  window.removeEventListener("mouseup", onClipTrimEnd);
}

function openExternalAudioSource(kind = "pixabay") {
  const key = String(kind || "pixabay").toLowerCase();
  const sources = {
    pixabay: {
      url: "https://pixabay.com/music/",
      label: "Pixabay Music",
    },
    mixkit: {
      url: "https://mixkit.co/free-stock-music/",
      label: "Mixkit Audio",
    },
    gutenberg: {
      url: "https://www.gutenberg.org/",
      label: "Project Gutenberg",
    },
    freesound: {
      url: "https://freesound.org/",
      label: "Freesound",
    },
  };

  const picked = sources[key] || sources.pixabay;

  try {
    window.open(picked.url, "_blank", "noopener,noreferrer");
    previewError.value =
      "Otevřen zdroj zdarma: " +
      picked.label +
      ". Stáhni audio do PC a pak ho nahraj přes + Import.";
  } catch (_error) {
    previewError.value =
      "Nepodařilo se otevřít externí zdroj. Zkus to prosím znovu.";
  }
}

async function importFromUrl() {
  const raw = window.prompt(
    "Vlož URL audio souboru nebo napiš demo / podcast / audiobook / beat:",
  );
  if (!raw) return;

  const source = String(raw || "").trim();
  const sourceKey = source.toLowerCase();

  if (["demo", "podcast", "audiobook", "beat"].includes(sourceKey)) {
    const demoMap = {
      demo: { name: "Demo speech", freq: 220, seconds: 12, bpm: "—" },
      podcast: { name: "Podcast intro", freq: 196, seconds: 18, bpm: 120 },
      audiobook: {
        name: "Audiobook chapter",
        freq: 247,
        seconds: 24,
        bpm: "—",
      },
      beat: { name: "Beat loop", freq: 110, seconds: 16, bpm: 120 },
    };

    const preset = demoMap[sourceKey] || demoMap.demo;
    const assetId = createDemoAudioAsset(preset);
    const asset =
      (assets.value || []).find(
        (item) => String(item?.id || "") === String(assetId || ""),
      ) || null;

    if (!asset) {
      previewError.value = "Demo asset se nepodařilo vytvořit.";
      return;
    }

    previewError.value = "";
    await selectAsset(asset);
    return;
  }

  const url = source;

  const ok = window.confirm(
    "Potvrď, že máš práva k použití tohoto audio souboru.",
  );
  if (!ok) return;

  const asset = {
    id: "asset-" + Date.now(),
    icon: "🌐",
    name: safeFileNameFromUrl(url),
    kind: "url",
    duration: "—",
    bpm: null,
    url,
    src: url,
    sourceLabel: "URL",
  };

  assets.value.unshift(asset);
  await hydrateAssetMetadata(asset);
  await selectAsset(asset);
}

function formatSeconds(total) {
  const safe = Number.isFinite(total) ? Math.max(0, total) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = Math.floor(safe % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

async function addFiles(files) {
  for (const file of files) {
    const isAudioMime = file.type && file.type.startsWith("audio/");
    const isAudioExt = /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(file.name || "");
    if (!isAudioMime && !isAudioExt) continue;

    const src = URL.createObjectURL(file);
    objectUrls.push(src);

    const asset = {
      id: "asset-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      icon: "🎵",
      name: file.name,
      kind: "import",
      duration: "Načítám…",
      bpm: null,
      file,
      blob: file,
      src,
      sourceUrl: src,
      storageType: "idb",
      persistedInIdb: false,
      mimeType: file.type || "audio/*",
      sizeBytes: Number(file.size || 0),
      sourceLabel: "Zařízení",
    };

    try {
      await putPersistedAudioAsset(asset.id, file);
      asset.persistedInIdb = true;
    } catch (_e) {}

    assets.value.unshift(asset);
    Promise.resolve(hydrateAssetMetadata(asset)).catch(() => {});

    if (!selectedAsset.value) {
      Promise.resolve(selectAsset(asset)).catch(() => {});
    }

    Promise.resolve(saveLocalDraft({ silent: true })).catch(() => {});
  }
}

function getAssetSrc(asset) {
  return asset?.src || asset?.url || "";
}

function getTrackBus(trackId) {
  return trackBusRegistry.value.get(String(trackId || "")) || null;
}

function ensureTrackBus(track) {
  if (!track || !masterAudioCtx.value || !masterInputGain.value) return null;

  const id = String(track.id || "");
  if (!id) return null;

  const existing = trackBusRegistry.value.get(id);
  if (existing) return existing;

  const ctx = masterAudioCtx.value;
  const input = ctx.createGain();
  const low = ctx.createBiquadFilter();
  const mid = ctx.createBiquadFilter();
  const high = ctx.createBiquadFilter();
  const pan = ctx.createStereoPanner();
  const output = ctx.createGain();
  const analyser = ctx.createAnalyser();

  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.72;

  low.type = "lowshelf";
  low.frequency.value = 180;

  mid.type = "peaking";
  mid.frequency.value = 1200;
  mid.Q.value = 0.8;

  high.type = "highshelf";
  high.frequency.value = 4500;

  input.connect(low);
  low.connect(mid);
  mid.connect(high);
  high.connect(pan);
  pan.connect(output);
  output.connect(analyser);
  output.connect(masterInputGain.value);

  const bus = { input, low, mid, high, pan, output, analyser };
  trackBusRegistry.value.set(id, bus);
  return bus;
}

function syncTrackBusFromState(track) {
  const bus = ensureTrackBus(track);
  if (!bus || !track) return;

  const hasSolo = tracks.value.some((item) => item.solo);
  let shouldPlay = true;

  if (track.muted) shouldPlay = false;
  if (hasSolo && !track.solo) shouldPlay = false;

  const gainDb = Number(track.level ?? 100);
  const normalized = Math.max(0, Math.min(1.2, gainDb / 100));

  bus.low.gain.value = Number(track.low ?? 0);
  bus.mid.gain.value = Number(track.mid ?? 0);
  bus.high.gain.value = Number(track.high ?? 0);
  bus.pan.pan.value = Math.max(-1, Math.min(1, Number(track.pan ?? 0) / 100));
  bus.output.gain.value = shouldPlay ? Math.max(0.0001, normalized) : 0.0001;
}

function resolvePlaybackAsset() {
  const explicitAssetId = String(selectedAsset.value?.id || "");
  if (explicitAssetId) {
    const explicitAsset =
      assets.value.find(
        (asset) => String(asset?.id || "") === explicitAssetId,
      ) || null;
    if (explicitAsset) return explicitAsset;
  }

  const clip = selectedClip.value;
  const clipAssetId = clip?.assetId ? String(clip.assetId) : "";
  if (clipAssetId) {
    const assetFromClip =
      assets.value.find((asset) => String(asset?.id || "") === clipAssetId) ||
      null;
    if (assetFromClip) return assetFromClip;
  }

  return null;
}
// TM_AUDIO_PLAYBACK_LINK_V1

async function loadAssetIntoPlayer(asset) {
  if (
    !assetBufferCache.value ||
    typeof assetBufferCache.value.has !== "function"
  ) {
    assetBufferCache.value = new Map();
  }

  if (
    asset &&
    String(asset.storageType || "") === "idb" &&
    !getAssetSrc(asset)
  ) {
    try {
      await restoreAssetSourceFromStorage(asset);
    } catch (_e) {}
  }

  const src = getAssetSrc(asset);
  if (!src || !audioEl.value) return;

  if (!assetBufferCache.value.has(asset.id)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = masterAudioCtx.value || (Ctx ? new Ctx() : null);
    if (!ctx) return;

    let arr = null;

    if (asset && asset.file && typeof asset.file.arrayBuffer === "function") {
      arr = await asset.file.arrayBuffer();
    } else if (
      asset &&
      asset.blob &&
      typeof asset.blob.arrayBuffer === "function"
    ) {
      arr = await asset.blob.arrayBuffer();
    } else {
      if (/^blob:/i.test(String(src || ""))) {
        previewError.value =
          "Lokální audio blob už není dostupný. Nahraj soubor znovu.";
        return;
      }
      const res = await fetch(src);
      if (!res.ok) throw new Error("Audio asset fetch failed");
      arr = await res.arrayBuffer();
    }

    if (!arr || !arr.byteLength) return;

    const buffer = await ctx.decodeAudioData(arr.slice(0));
    assetBufferCache.value.set(asset.id, buffer);
  }

  stopSelectedClipPlayback();

  if (audioEl.value.src !== src) {
    audioEl.value.src = src;
    audioEl.value.load();
  }

  ensureMasterAudioGraph();
  ensureTrackMixGraph();
  applyTrackMixToGraph();

  const bounds = getSelectedClipBounds();
  if (bounds) {
    try {
      audioEl.value.currentTime = bounds.start;
      playhead.value = bounds.start;
    } catch (_e) {}
  }

  applySelectedClipEnvelope();
}

function onAudioLoadedMetadata() {
  if (!audioEl.value || !selectedAsset.value) return;
  if (Number.isFinite(audioEl.value.duration) && audioEl.value.duration > 0) {
    selectedAsset.value.duration = formatSeconds(audioEl.value.duration);
  }
}

function onAudioPlay() {
  isPlaying.value = true;
  startMeterLoop();
  startSelectedClipPlayback();
  applySelectedClipEnvelope();
}

function onAudioPause() {
  isPlaying.value = false;
  stopMeterLoop();
  stopSelectedClipPlayback();
}

function onAudioEnded() {
  stopMeterLoop();
  stopSelectedClipPlayback();
  isPlaying.value = false;
  const bounds = getSelectedClipBounds();
  playhead.value = bounds ? bounds.end : 0;
  applySelectedClipEnvelope();
}

async function hydrateAssetMetadata(asset) {
  const src = getAssetSrc(asset);
  if (!src) return;

  try {
    const meta = await readAudioMetadata(src);
    asset.duration = formatSeconds(meta.duration || 0);
    if (!asset.bpm && meta.sampleRate) {
      asset.bpm = `${Math.round(meta.sampleRate)} Hz`;
    }
  } catch (_e) {
    if (!asset.duration || asset.duration === "Načítám…") {
      asset.duration = "—";
    }
  }
}

function readAudioMetadata(src) {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.src = src;

    const cleanup = () => {
      audio.onloadedmetadata = null;
      audio.onerror = null;
    };

    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      resolve({ duration, sampleRate: null });
      cleanup();
    };

    audio.onerror = () => {
      cleanup();
      reject(new Error("Nepodařilo se načíst metadata."));
    };
  });
}

async function generateWaveformForAsset(asset) {
  previewError.value = "";
  try {
    const bars = await buildWaveformFromAsset(asset, 64);
    waveformBars.value = bars;
  } catch (_e) {
    waveformBars.value = buildFallbackWaveform(asset?.name || "fallback");
    previewError.value =
      "Waveform se nepodařilo načíst, zobrazuji náhradní náhled.";
  }
}

async function buildWaveformFromAsset(asset, barsCount = 64) {
  const arrayBuffer = await readAssetArrayBuffer(asset);
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) throw new Error("AudioContext není dostupný.");

  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    return sampleAudioBuffer(audioBuffer, barsCount);
  } finally {
    try {
      await ctx.close();
    } catch (_e) {}
  }
}

async function readAssetArrayBuffer(asset) {
  if (asset?.file) {
    return await asset.file.arrayBuffer();
  }

  const src = getAssetSrc(asset);
  if (!src) throw new Error("Chybí zdroj souboru.");

  if (/^blob:/i.test(String(src || ""))) {
    throw new Error(
      "Lokální audio blob už není dostupný. Nahraj soubor znovu.",
    );
  }

  const response = await fetch(src);
  if (!response.ok) {
    throw new Error("Soubor se nepodařilo stáhnout.");
  }
  return await response.arrayBuffer();
}

function sampleAudioBuffer(audioBuffer, barsCount = 64) {
  const channelData = audioBuffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(channelData.length / barsCount));
  const peaks = [];

  for (let i = 0; i < barsCount; i += 1) {
    const start = i * blockSize;
    const end = Math.min(channelData.length, start + blockSize);
    let max = 0;

    for (let j = start; j < end; j += 1) {
      const value = Math.abs(channelData[j]);
      if (value > max) max = value;
    }

    peaks.push(Number(max.toFixed(3)));
  }

  const normalizedMax = Math.max(...peaks, 0.01);
  return peaks.map((value) => Math.max(0.08, value / normalizedMax));
}

function buildFallbackWaveform(seed) {
  let hash = 0;
  const text = String(seed || "audio");
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }

  return Array.from({ length: 64 }, (_, index) => {
    const base = Math.abs(Math.sin((index + 1) * 0.42 + hash * 0.0017));
    const alt = Math.abs(Math.cos((index + 1) * 0.19 + hash * 0.0009));
    return Math.max(0.1, Math.min(1, base * 0.65 + alt * 0.35));
  });
}

function safeFileNameFromUrl(url) {
  try {
    const parsed = new URL(url);
    const last = parsed.pathname.split("/").filter(Boolean).pop();
    return last || "audio-url";
  } catch (_e) {
    return "audio-url";
  }
}

let syncRaf = 0;
function syncPlayhead() {
  if (!audioEl.value) return;
  playhead.value = Number.isFinite(audioEl.value.currentTime)
    ? audioEl.value.currentTime
    : 0;
  if (!audioEl.value.paused) {
    syncRaf = window.requestAnimationFrame(syncPlayhead);
  }
}

function midiToFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

async function ensurePianoAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;
  if (!pianoAudioCtx) {
    pianoAudioCtx = new AudioCtx();
    pianoMasterGain = pianoAudioCtx.createGain();
    pianoMasterGain.gain.value = Math.max(
      0.03,
      Number(masterVolume.value || 0) / 140,
    );
    pianoMasterGain.connect(pianoAudioCtx.destination);
  }
  if (pianoAudioCtx.state === "suspended") {
    try {
      await pianoAudioCtx.resume();
    } catch (_e) {}
  }
  if (pianoMasterGain) {
    pianoMasterGain.gain.value = Math.max(
      0.03,
      Number(masterVolume.value || 0) / 140,
    );
  }
  return true;
}

function getPianoKey(note) {
  return pianoKeys.find((item) => item.note === note) || null;
}

async function playPianoNote(note) {
  if (pianoVoices.has(note)) return;
  const key = getPianoKey(note);
  if (!key) return;
  const ok = await ensurePianoAudio();
  if (!ok || !pianoAudioCtx || !pianoMasterGain) return;

  const osc = pianoAudioCtx.createOscillator();
  const gain = pianoAudioCtx.createGain();
  osc.type = "sawtooth";
  osc.frequency.value = midiToFrequency(key.midi);

  gain.gain.setValueAtTime(0.0001, pianoAudioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.18,
    pianoAudioCtx.currentTime + 0.02,
  );
  gain.gain.exponentialRampToValueAtTime(
    0.08,
    pianoAudioCtx.currentTime + 0.18,
  );

  osc.connect(gain);
  gain.connect(pianoMasterGain);
  osc.start();

  pianoVoices.set(note, { osc, gain });
  if (!activePianoNotes.value.includes(note)) {
    activePianoNotes.value = [...activePianoNotes.value, note];
  }
}

function stopPianoNote(note) {
  const voice = pianoVoices.get(note);
  if (!voice || !pianoAudioCtx) return;
  try {
    voice.gain.gain.cancelScheduledValues(pianoAudioCtx.currentTime);
    voice.gain.gain.setValueAtTime(
      Math.max(0.0001, voice.gain.gain.value),
      pianoAudioCtx.currentTime,
    );
    voice.gain.gain.exponentialRampToValueAtTime(
      0.0001,
      pianoAudioCtx.currentTime + 0.08,
    );
    voice.osc.stop(pianoAudioCtx.currentTime + 0.09);
  } catch (_e) {}
  pianoVoices.delete(note);
  activePianoNotes.value = activePianoNotes.value.filter(
    (item) => item !== note,
  );
}

function stopAllPianoNotes() {
  for (const note of [...pianoVoices.keys()]) stopPianoNote(note);
}

function mapKeyboardToNote(key) {
  const map = {
    z: "C3",
    s: "C#3",
    x: "D3",
    d: "D#3",
    c: "E3",
    v: "F3",
    g: "F#3",
    b: "G3",
    h: "G#3",
    n: "A3",
    j: "A#3",
    m: "B3",
    q: "C4",
    2: "C#4",
    w: "D4",
    3: "D#4",
    e: "E4",
    r: "F4",
    5: "F#4",
    t: "G4",
    6: "G#4",
    y: "A4",
    7: "A#4",
    u: "B4",
  };
  return map[String(key || "").toLowerCase()] || "";
}

function onPianoKeyDown(event) {
  if (event.repeat) return;
  const note = mapKeyboardToNote(event.key);
  if (!note) return;
  playPianoNote(note);
}

function onPianoKeyUp(event) {
  const note = mapKeyboardToNote(event.key);
  if (!note) return;
  stopPianoNote(note);
}

window.addEventListener("keydown", onPianoKeyDown);
window.addEventListener("keyup", onPianoKeyUp);

if (typeof window !== "undefined") {
  try {
    hydrateFromLocalDraft();
    Promise.resolve(restorePersistedAssetSources())
      .then(() => {
        if (selectedAsset.value) {
          Promise.resolve(generateWaveformForAsset(selectedAsset.value)).catch(
            () => {},
          );
        }
      })
      .catch(() => {});
  } catch (_e) {}
  try {
    normalizeDemoAssetSources();
  } catch (_e) {}
  try {
    Promise.resolve(loadBackendProjectCurrent()).catch(() => {});
  } catch (_e) {}
  try {
    window.addEventListener("beforeunload", __tmAudioBeforeUnload);
  } catch (_e) {}
}
// TM_AUDIO_LOCALDRAFT_LIFECYCLE_V1

onBeforeUnmount(() => {
  window.removeEventListener("mousemove", onRulerScrubMove);
  window.removeEventListener("mouseup", onRulerScrubEnd);
  window.removeEventListener("mousemove", onClipMove);
  window.removeEventListener("mouseup", onClipMoveEnd);
  window.removeEventListener("keydown", onPianoKeyDown);
  window.removeEventListener("keyup", onPianoKeyUp);
  try {
    window.removeEventListener("beforeunload", __tmAudioBeforeUnload);
  } catch (_e) {}
  if (syncRaf) window.cancelAnimationFrame(syncRaf);
  stopMeterLoop();
  stopSelectedClipPlayback();
  objectUrls.forEach((url) => {
    try {
      URL.revokeObjectURL(url);
    } catch (_e) {}
  });
  cleanupMasterAudioGraph().catch(() => {});
  cleanupTrackMixGraph().catch(() => {});
});

function onAudioTickStart() {
  if (syncRaf) window.cancelAnimationFrame(syncRaf);
  syncRaf = window.requestAnimationFrame(syncPlayhead);
}

function onAudioTickStop() {
  if (syncRaf) window.cancelAnimationFrame(syncRaf);
  syncRaf = 0;
}

const _play = onAudioPlay;
const _pause = onAudioPause;
const _ended = onAudioEnded;

function onAudioPlayWrapped() {
  _play();
  onAudioTickStart();
}

function onAudioPauseWrapped() {
  _pause();
  onAudioTickStop();
}

function onAudioEndedWrapped() {
  _ended();
  onAudioTickStop();
}

const onAudioPlayRef = onAudioPlayWrapped;
const onAudioPauseRef = onAudioPauseWrapped;
const onAudioEndedRef = onAudioEndedWrapped;

// přemapování pro template
const onAudioPlayFinal = onAudioPlayRef;
const onAudioPauseFinal = onAudioPauseRef;
const onAudioEndedFinal = onAudioEndedRef;

// eslint-disable-next-line no-unused-vars
const onAudioPlayAlias = onAudioPlayFinal;
// eslint-disable-next-line no-unused-vars
const onAudioPauseAlias = onAudioPauseFinal;
// eslint-disable-next-line no-unused-vars
const onAudioEndedAlias = onAudioEndedFinal;
</script>

<style scoped>
.tm-audio {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  color: #eef2ff;
  background:
    radial-gradient(
      circle at top left,
      rgba(88, 80, 236, 0.22),
      transparent 26%
    ),
    radial-gradient(
      circle at top right,
      rgba(14, 165, 233, 0.18),
      transparent 24%
    ),
    linear-gradient(180deg, #090b14 0%, #0b1020 46%, #090d18 100%);
}

.tm-audio__native {
  display: none;
}

.tm-audio__topbar {
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding: 18px 24px;
  margin: 14px 18px 0;
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.06),
    rgba(255, 255, 255, 0.03)
  );
  box-shadow: 0 18px 44px rgba(2, 6, 23, 0.22);
  backdrop-filter: blur(22px);
}

.tm-audio__topbarLeft,
.tm-audio__topbarRight {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.tm-audio__topbarCenter {
  display: flex;
  justify-content: center;
  min-width: 0;
}

.tm-audio__brand {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 10px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.tm-audio__logo {
  width: 48px;
  height: 48px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  font-size: 20px;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.16),
    rgba(124, 92, 255, 0.18)
  );
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 10px 24px rgba(2, 6, 23, 0.18);
}

.tm-audio__eyebrow,
.tm-panel__eyebrow {
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #8ea0c9;
}

.tm-audio__titleInput {
  min-width: 320px;
  border: 0;
  outline: none;
  background: transparent;
  color: #f8fafc;
  font-size: 28px;
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.03em;
  padding: 2px 0;
}

.tm-audio__titleInput::placeholder {
  color: #93a4c5;
}

.tm-audio__stats,
.tm-audio__transportMeta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tm-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  padding: 8px 12px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: rgba(235, 243, 255, 0.9);
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(10px);
}

.tm-btn,
.tm-iconBtn,
.tm-chip,
.tm-asset,
.tm-quickCard,
.tm-aiAction {
  border: 0;
  outline: none;
  cursor: pointer;
  transition: 0.18s ease;
}

.tm-btn {
  border-radius: 16px;
  padding: 11px 15px;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: #e5edff;
  background: rgba(255, 255, 255, 0.055);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

.tm-btn:hover,
.tm-iconBtn:hover,
.tm-chip:hover,
.tm-asset:hover,
.tm-quickCard:hover,
.tm-aiAction:hover {
  transform: translateY(-1px);
  filter: brightness(1.05);
}

.tm-btn--success {
  background: linear-gradient(135deg, #34d399, #22c55e);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: white;
  font-weight: 700;
  box-shadow: 0 12px 28px rgba(34, 197, 94, 0.18);
}

.tm-btn--success:hover {
  transform: translateY(-1px);
  box-shadow: 0 16px 32px rgba(34, 197, 94, 0.22);
}

.tm-btn--ghost {
  background: rgba(255, 255, 255, 0.045);
}

.tm-btn--primary {
  color: white;
  background: linear-gradient(135deg, #7c5cff, #5b8cff);
  box-shadow: 0 14px 30px rgba(91, 140, 255, 0.22);
}

.tm-btn--sm {
  padding: 8px 10px;
  font-size: 12px;
}

.tm-audio__transport {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 18px;
  align-items: center;
  padding: 16px 22px;
  margin: 12px 18px 0;
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.045),
    rgba(255, 255, 255, 0.02)
  );
  box-shadow: 0 14px 34px rgba(2, 6, 23, 0.18);
}

.tm-btn--success {
  background: linear-gradient(135deg, #34d399, #22c55e);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: white;
  font-weight: 700;
  box-shadow: 0 12px 28px rgba(34, 197, 94, 0.18);
}

.tm-btn--success:hover {
  transform: translateY(-1px);
  box-shadow: 0 16px 32px rgba(34, 197, 94, 0.22);
}

.tm-audio__transportLeft,
.tm-audio__transportCenter,
.tm-audio__transportRight {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tm-iconBtn {
  width: 44px;
  height: 44px;
  border-radius: 16px;
  font-size: 16px;
  color: #f8fafc;
  background: rgba(255, 255, 255, 0.055);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
}

.tm-iconBtn--play {
  width: 52px;
  background: linear-gradient(135deg, #7c5cff, #60a5fa);
  box-shadow: 0 12px 26px rgba(124, 92, 255, 0.2);
}

.tm-audio__timebox {
  min-width: 118px;
  border-radius: 18px;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.tm-audio__timeMain {
  font-size: 18px;
  font-weight: 900;
}

.tm-audio__timeSub {
  font-size: 11px;
  color: #92a4c8;
  text-transform: uppercase;
  letter-spacing: 0.14em;
}

.tm-audio__zoom,
.tm-audio__master {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
  font-size: 13px;
  font-weight: 700;
}

.tm-audio__workspace {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr) 272px;
  gap: 18px;
  padding: 18px;
  align-items: stretch;
}

.tm-audio__sidebar,
.tm-audio__main,
.tm-audio__inspector {
  min-height: 0;
}

.tm-audio__sidebar {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tm-audio__main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.tm-audio__inspector {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tm-audio__inspector .tm-panel {
  overflow: hidden;
}

.tm-audio__inspector > .tm-panel:first-child {
  position: sticky;
  top: 14px;
  z-index: 2;
}

.tm-audio__inspector > .tm-panel:not(:first-child) {
  max-height: calc(100vh - 240px);
  overflow: auto;
}

/* TM_AUDIO_EDITOR_CENTER_LAYOUT_V1 */
.tm-audio__workspace > .tm-audio__main > :first-child {
  flex: 1 1 auto;
  min-height: 0;
}

.tm-panel--inspectorTabs {
  padding: 12px;
}

.tm-inspectorTabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.tm-inspectorTabs__btn {
  width: 100%;
  padding: 11px 12px;
  border-radius: 14px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(15, 23, 42, 0.72);
  color: #edf2ff;
  font-weight: 800;
}

.tm-inspectorTabs__btn.is-active {
  border-color: rgba(124, 92, 255, 0.45);
  box-shadow: inset 0 0 0 1px rgba(124, 92, 255, 0.28);
  background: rgba(76, 29, 149, 0.28);
}

.tm-audio__bottom,
/* TM_AUDIO_DRUM_PADS_V1 */
.tm-audio__bottom--drums {
  margin-top: 14px;
}

.tm-drumPanel {
  overflow: hidden;
}

.tm-drumPanel__meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tm-drumPanel__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.tm-drumPad {
  min-height: 108px;
  border-radius: 18px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: linear-gradient(
    180deg,
    rgba(30, 41, 59, 0.96),
    rgba(15, 23, 42, 0.96)
  );
  color: #eef2ff;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  padding: 14px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.02);
}

.tm-drumPad:hover {
  transform: translateY(-1px);
}

.tm-drumPad.is-active {
  border-color: rgba(124, 92, 255, 0.55);
  box-shadow:
    inset 0 0 0 1px rgba(124, 92, 255, 0.18),
    0 12px 28px rgba(124, 92, 255, 0.22);
  background: linear-gradient(
    180deg,
    rgba(76, 29, 149, 0.96),
    rgba(30, 41, 59, 0.98)
  );
}

.tm-drumPad__emoji {
  font-size: 26px;
}

.tm-drumPad__name {
  font-size: 15px;
  font-weight: 900;
}

.tm-drumPad__meta {
  font-size: 11px;
  color: #9fb0d3;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

@media (max-width: 980px) {
  .tm-drumPanel__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.tm-audio__bottom--piano {
  min-width: 0;
}

.tm-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  border-radius: 26px;
  padding: 18px;
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.88),
    rgba(9, 14, 28, 0.94)
  );
  border: 1px solid rgba(148, 163, 184, 0.12);
  box-shadow: 0 16px 36px rgba(2, 6, 23, 0.22);
  backdrop-filter: blur(16px);
}

.tm-panel + .tm-panel {
  margin-top: 16px;
}

.tm-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.tm-panel__actions {
  display: flex;
  gap: 8px;
}

.tm-panel__head h3 {
  margin: 4px 0 0;
  font-size: 18px;
}

.tm-search__input,
.tm-field input[type="text"],
.tm-field input[type="number"],
.tm-field textarea {
  width: 100%;
  border-radius: 14px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: rgba(15, 23, 42, 0.84);
  color: #f8fafc;
  padding: 12px 13px;
  outline: none;
}

.tm-field input[type="range"] {
  width: 100%;
  padding: 0;
  margin: 2px 0 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.tm-assets {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 280px;
  overflow: auto;
  padding: 6px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.tm-asset {
  display: grid;
  grid-template-columns: 46px 1fr auto;
  gap: 12px;
  align-items: center;
  width: 100%;
  text-align: left;
  padding: 13px;
  border-radius: 18px;
  color: #edf2ff;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.tm-asset.is-active {
  border-color: rgba(124, 92, 255, 0.45);
  box-shadow: inset 0 0 0 1px rgba(124, 92, 255, 0.28);
}

.tm-asset__icon {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: rgba(124, 92, 255, 0.12);
  font-size: 20px;
}

.tm-asset__name {
  font-weight: 800;
}

.tm-asset__meta,
.tm-track__type,
.tm-empty,
.tm-overviewCard__label,
.tm-audioPreview__meta {
  font-size: 12px;
  color: #93a4c5;
}

.tm-asset__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.tm-asset__delete {
  width: 34px;
  height: 34px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  color: #ffb4b4;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.tm-asset__delete:hover {
  background: rgba(239, 68, 68, 0.14);
  border-color: rgba(239, 68, 68, 0.28);
}

.tm-asset__delete:focus-visible {
  outline: 2px solid rgba(239, 68, 68, 0.45);
  outline-offset: 2px;
}

.tm-panel--preview {
  min-height: 220px;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.05),
    rgba(15, 23, 42, 0.72)
  );
}

.tm-audioPreview {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tm-audioPreview__head,
.tm-audioPreview__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.tm-audioPreview__name {
  font-size: 15px;
  font-weight: 900;
}

.tm-waveform {
  height: 116px;
  border-radius: 20px;
  padding: 12px;
  display: grid;
  grid-template-columns: repeat(64, 1fr);
  align-items: end;
  gap: 3px;
  background:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.06),
      rgba(124, 92, 255, 0.12)
    ),
    rgba(15, 23, 42, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.tm-waveform__bar {
  width: 100%;
  border-radius: 999px;
  background: linear-gradient(180deg, #93c5fd, #7c5cff);
  min-height: 8px;
}

.tm-quickGrid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-items: stretch;
}


.tm-quickCard,
.tm-aiAction {
  position: relative;
  min-height: 88px;
  padding: 18px 18px 17px;
  border-radius: 22px;
  text-align: left;
  color: #edf2ff;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.075), rgba(255, 255, 255, 0.028)),
    linear-gradient(135deg, rgba(20, 30, 58, 0.96), rgba(9, 16, 34, 0.96));
  border: 1px solid rgba(255, 255, 255, 0.09);
  font-weight: 800;
  line-height: 1.25;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 14px 32px rgba(2, 6, 23, 0.28);
  transition:
    transform 160ms ease,
    border-color 160ms ease,
    box-shadow 160ms ease,
    filter 160ms ease;
}

.tm-quickCard::before,
.tm-aiAction::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: linear-gradient(135deg, rgba(124, 92, 255, 0.16), rgba(96, 165, 250, 0.06) 55%, rgba(255,255,255,0.02));
  opacity: 1;
}

.tm-quickCard > *,
.tm-aiAction > * {
  position: relative;
  z-index: 1;
}

.tm-quickCard:hover,
.tm-aiAction:hover {
  transform: translateY(-3px);
  border-color: rgba(124, 92, 255, 0.26);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 18px 36px rgba(2, 6, 23, 0.34),
    0 0 0 1px rgba(124, 92, 255, 0.12);
  filter: brightness(1.03);
}

.tm-quickCard:nth-child(1) {
  border-color: rgba(168, 85, 247, 0.26);
}
.tm-quickCard:nth-child(1)::before {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.18), rgba(124, 92, 255, 0.08) 55%, rgba(255,255,255,0.02));
}

.tm-quickCard:nth-child(2) {
  border-color: rgba(59, 130, 246, 0.24);
}
.tm-quickCard:nth-child(2)::before {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.18), rgba(96, 165, 250, 0.08) 55%, rgba(255,255,255,0.02));
}

.tm-quickCard:nth-child(3),
.tm-quickCard:nth-child(4) {
  border-color: rgba(245, 158, 11, 0.24);
}
.tm-quickCard:nth-child(3)::before,
.tm-quickCard:nth-child(4)::before {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.18), rgba(249, 115, 22, 0.08) 55%, rgba(255,255,255,0.02));
}

.tm-quickCard:nth-child(5) {
  border-color: rgba(34, 197, 94, 0.24);
}
.tm-quickCard:nth-child(5)::before {
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.17), rgba(16, 185, 129, 0.07) 55%, rgba(255,255,255,0.02));
}

.tm-quickCard:nth-child(6) {
  border-color: rgba(236, 72, 153, 0.22);
}
.tm-quickCard:nth-child(6)::before {
  background: linear-gradient(135deg, rgba(236, 72, 153, 0.16), rgba(168, 85, 247, 0.07) 55%, rgba(255,255,255,0.02));
}

.tm-quickCard:nth-child(7),
.tm-quickCard:nth-child(8),
.tm-quickCard:nth-child(9),
.tm-quickCard:nth-child(10) {
  border-color: rgba(96, 165, 250, 0.20);
}


.tm-audio__main {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tm-audio__timelineShell {
  min-height: 0;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 28px;
  background: linear-gradient(
    180deg,
    rgba(12, 18, 32, 0.96),
    rgba(7, 11, 23, 0.98)
  );
  border: 1px solid rgba(148, 163, 184, 0.1);
  box-shadow: 0 20px 44px rgba(2, 6, 23, 0.24);
}

.tm-ruler {
  position: relative;
  height: 54px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
  background:
    linear-gradient(to right, rgba(148, 163, 184, 0.1) 1px, transparent 1px) 0
      0 / calc(100% / 12) 100%,
    rgba(15, 23, 42, 0.6);
}

.tm-ruler__tick {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(148, 163, 184, 0.2);
}

.tm-ruler__tick span {
  position: absolute;
  top: 8px;
  left: 6px;
  font-size: 11px;
  color: #93a4c5;
}

.tm-ruler__playhead,
.tm-track__playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: linear-gradient(180deg, #f8fafc, #7c5cff);
  box-shadow: 0 0 18px rgba(124, 92, 255, 0.45);
}

.tm-tracks {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  overflow: auto;
  max-height: none;
}

.tm-track {
  display: grid;
  grid-template-columns: 188px minmax(0, 1fr);
  gap: 14px;
}

.tm-track__meta,
.tm-track__lane {
  position: relative;
  min-height: 108px;
  border-radius: 22px;
  background: rgba(15, 23, 42, 0.56);
  border: 1px solid rgba(148, 163, 184, 0.1);
}

.tm-track__meta {
  padding: 14px;
}

.tm-track__head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.tm-track__nameWrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

.tm-track__color {
  width: 14px;
  height: 44px;
  border-radius: 999px;
}

.tm-track__name {
  font-size: 16px;
  font-weight: 900;
}

.tm-track__actions {
  display: flex;
  gap: 6px;
}

.tm-chip {
  padding: 7px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 900;
  color: #dbe6ff;
  background: rgba(30, 41, 59, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.12);
}

.tm-meter {
  margin-top: 18px;
  height: 10px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(30, 41, 59, 0.88);
}

.tm-meter__bar {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #22c55e, #eab308, #ef4444);
}

.tm-track__lane {
  overflow: hidden;
}

.tm-gridLines {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(16, 1fr);
}

.tm-gridLines__line {
  border-left: 1px solid rgba(148, 163, 184, 0.08);
}

.tm-clip {
  position: absolute;
  top: 14px;
  bottom: 14px;
  min-width: 72px;
  padding: 10px 12px;
  text-align: left;
  border-radius: 16px;
  color: white;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--clip-color) 76%, #ffffff 0%) 0%,
    color-mix(in srgb, var(--clip-color) 55%, #0f172a 45%) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: 0 18px 28px rgba(2, 6, 23, 0.22);
}

.tm-clip.is-selected {
  box-shadow:
    0 0 0 2px rgba(255, 255, 255, 0.22),
    0 18px 28px rgba(2, 6, 23, 0.22);
}

.tm-track__lane.is-drop-target {
  box-shadow: inset 0 0 0 2px rgba(124, 92, 255, 0.55);
  background: rgba(40, 28, 88, 0.32);
}

.tm-clip__handle {
  position: absolute;
  top: 8px;
  bottom: 8px;
  width: 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.28);
  cursor: ew-resize;
  z-index: 3;
}
.tm-clip__handle--left {
  left: 4px;
}
.tm-clip__handle--right {
  right: 4px;
}

.tm-clip__title {
  font-size: 13px;
  font-weight: 900;
}

.tm-clip__meta {
  font-size: 11px;
  opacity: 0.86;
}

.tm-clip__wave {
  display: grid;
  grid-template-columns: repeat(24, 1fr);
  align-items: end;
  gap: 2px;
  height: 36px;
  margin-top: 8px;
}

.tm-clip__bar {
  display: block;
  width: 100%;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.82);
}

.tm-clip__bar:nth-child(4n) {
  height: 72%;
}
.tm-clip__bar:nth-child(3n) {
  height: 52%;
}
.tm-clip__bar:nth-child(2n) {
  height: 34%;
}
.tm-clip__bar:nth-child(5n) {
  height: 88%;
}
.tm-clip__bar:nth-child(7n) {
  height: 44%;
}
.tm-clip__bar {
  height: 24%;
}

.tm-panel--bottom {
  min-height: 118px;
  border-radius: 24px;
}

.tm-panel--fxHidden {
  display: none !important;
}

.tm-panel--fxInline {
  padding: 0;
  background: transparent;
  border: 0;
  box-shadow: none;
  backdrop-filter: none;
}

.tm-overviewGrid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.tm-overviewCard {
  border-radius: 18px;
  padding: 14px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.12);
}

.tm-overviewCard__value {
  margin-top: 8px;
  font-size: 16px;
  font-weight: 900;
}

.tm-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tm-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tm-field span {
  font-size: 12px;
  font-weight: 800;
  color: #b8c6e6;
}

.tm-inspectorList {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tm-inspectorRow {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
}

.tm-aiList {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (max-width: 1400px) {
  .tm-audio__workspace {
    grid-template-columns: 260px minmax(0, 1fr);
  }

  .tm-audio__inspector {
    grid-column: 1 / -1;
  }
}

@media (max-width: 1100px) {
  .tm-audio__topbar,
  .tm-audio__transport,
  .tm-audio__workspace {
    grid-template-columns: 1fr;
  }

  .tm-audio__topbarCenter {
    justify-content: flex-start;
  }

  .tm-track {
    grid-template-columns: 1fr;
  }

  .tm-overviewGrid,
  .tm-quickGrid {
    grid-template-columns: 1fr 1fr;
  }

  .tm-audio__titleInput {
    min-width: 0;
    width: 100%;
  }
}

@media (max-width: 760px) {
  .tm-audio__workspace {
    padding: 10px;
  }

  .tm-inspectorTabs {
    grid-template-columns: 1fr;
  }

  .tm-pianoPanel__keys {
    grid-template-columns: repeat(24, 44px);
    justify-content: start;
  }

  .tm-overviewGrid,
  .tm-quickGrid {
    grid-template-columns: 1fr;
  }

  .tm-audio__titleInput {
    font-size: 20px;
  }

  .tm-tracks {
    max-height: none;
  }
}

.tm-mixerPanel {
  overflow: hidden;
}

.tm-mixerPanel__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.tm-mixerStrip {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 12px;
  border-radius: 18px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background: rgba(15, 23, 42, 0.72);
  text-align: left;
  color: #eef2ff;
}

.tm-mixerStrip.is-selected {
  box-shadow: inset 0 0 0 2px rgba(124, 92, 255, 0.35);
}

.tm-mixerStrip.is-muted {
  opacity: 0.7;
}

.tm-mixerStrip__head {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.tm-mixerStrip__color {
  width: 100%;
  height: 8px;
  border-radius: 999px;
}

.tm-mixerStrip__color--master {
  background: linear-gradient(90deg, #22c55e, #38bdf8);
}

.tm-mixerStrip__name {
  font-weight: 900;
  font-size: 14px;
}

.tm-mixerStrip__type {
  font-size: 11px;
  color: #93a4c5;
}

.tm-mixerStrip__meter {
  height: 180px;
  display: flex;
  align-items: end;
  justify-content: center;
  padding: 10px;
  border-radius: 16px;
  background: rgba(9, 14, 28, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.1);
}

.tm-mixerStrip__meterFill {
  width: 28px;
  border-radius: 999px;
  background: linear-gradient(180deg, #22c55e, #eab308, #ef4444);
}

.tm-mixerStrip__meterFill--master {
  background: linear-gradient(180deg, #38bdf8, #22c55e);
}

.tm-mixerStrip__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
}

.tm-mixerStrip__actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.tm-audio__bottom--piano {
  margin-top: 14px;
}

.tm-pianoPanel {
  overflow: hidden;
}

.tm-pianoPanel__meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tm-pianoPanel__keys {
  display: grid;
  grid-template-columns: repeat(24, minmax(44px, 1fr));
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 6px;
}

.tm-pianoKey {
  min-height: 170px;
  border-radius: 18px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: linear-gradient(180deg, #f8fafc 0%, #dbe4f3 100%);
  color: #0f172a;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 12px 8px;
  box-shadow: inset 0 -8px 18px rgba(15, 23, 42, 0.08);
}

.tm-pianoKey.is-black {
  min-height: 128px;
  margin-top: 18px;
  background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%);
  color: #eef2ff;
  box-shadow: 0 18px 26px rgba(2, 6, 23, 0.35);
}

.tm-pianoKey.is-active {
  transform: translateY(2px);
  box-shadow:
    inset 0 0 0 2px rgba(124, 92, 255, 0.45),
    0 10px 20px rgba(124, 92, 255, 0.22);
}

.tm-pianoKey__bind {
  font-weight: 900;
  font-size: 14px;
}

.tm-pianoKey__note {
  font-size: 11px;
  opacity: 0.8;
}

.tm-panel--audiobook {
  overflow: hidden;
}

.tm-audioBookMetaRow {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.tm-audiobookChapters {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.tm-audiobookChapter {
  width: 100%;
  text-align: left;
  border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(15, 23, 42, 0.74);
  color: #eef2ff;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.tm-audiobookChapter.is-active {
  box-shadow: inset 0 0 0 2px rgba(124, 92, 255, 0.35);
}

.tm-audiobookChapter__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.tm-audiobookChapter__sub {
  font-size: 12px;
  color: #93a4c5;
}
</style>
