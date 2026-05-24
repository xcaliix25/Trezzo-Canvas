<template>
  <section class="tm-audioCanvas">
    <div class="tm-audioCanvas__shell">
      <header class="tm-audioCanvas__topbar">
        <div class="tm-audioCanvas__topbarLeft">
          <span class="tm-pill">Audiobook</span>
          <span class="tm-pill">Kapitoly</span>
          <span class="tm-pill">Voice</span>
          <span class="tm-pill">Markery</span>
          <span class="tm-pill">Master</span>
        </div>

        <div class="tm-audioCanvas__topbarCenter">
          <div class="tm-audioCanvas__sessionMeta">
            <span class="tm-audioCanvas__sessionTitle">Audiobook Editor</span>
            <span class="tm-audioCanvas__sessionSub">
              Stopy: {{ tracks.length }} • Délka: {{ projectDurationLabel }}
            </span>
          </div>
        </div>

        <div class="tm-audioCanvas__topbarRight">
          <span class="tm-pill">Zoom: {{ zoom }}%</span>
          <span class="tm-pill">Playhead</span>
          <span class="tm-pill">Master {{ Number(masterVolume ?? 84) }}%</span>
        </div>
      </header>

      <section class="tm-audioCanvas__playlist">
        <div class="tm-audioCanvas__playlistHeader">
          <div>
            <div class="tm-audioCanvas__eyebrow">Timeline</div>
            <h3>Editace a aranž audioknihy</h3>
          </div>

          <div class="tm-audioCanvas__playlistMeta">
            <span class="tm-pill">Voiceover</span>
            <span class="tm-pill">Timeline</span>
            <span class="tm-pill">Markery</span>
          </div>
        </div>

        <div class="tm-audioCanvas__ruler">
          <div
            v-for="tick in rulerTicks"
            :key="tick"
            class="tm-audioCanvas__tick"
            :style="{ left: `${(tick / projectDuration) * 100}%` }"
          >
            <span>{{ formatSeconds(tick) }}</span>
          </div>

          <div class="tm-audioCanvas__playhead" :style="playheadStyle"></div>
        </div>

        <div class="tm-audioCanvas__playlistBody">
          <aside class="tm-audioCanvas__trackList">
            <div
              v-for="track in tracks"
              :key="`${track.id}-meta`"
              class="tm-audioCanvas__trackCard"
              :class="{ 'is-selected': selectedTrackId === track.id }"
              @click="$emit('select-track', track.id)"
            >
              <div class="tm-audioCanvas__trackHead">
                <span
                  class="tm-audioCanvas__trackColor"
                  :style="{ background: track.color }"
                ></span>

                <div class="tm-audioCanvas__trackText">
                  <div class="tm-audioCanvas__trackName">{{ track.name }}</div>
                  <div class="tm-audioCanvas__trackType">
                    {{ track.type || "Track" }}
                  </div>
                </div>
              </div>

              <div class="tm-audioCanvas__trackStats">
                <span class="tm-audioCanvas__trackStat">
                  Klipy:
                  {{ Array.isArray(track.clips) ? track.clips.length : 0 }}
                </span>
                <span class="tm-audioCanvas__trackStat">
                  Vol {{ Number(track.level ?? 100) }}%
                </span>
              </div>

              <div v-if="showMeters" class="tm-audioCanvas__meter">
                <div
                  class="tm-audioCanvas__meterBar"
                  :style="{ width: `${track.meterLevel || 0}%` }"
                ></div>
              </div>

              <div class="tm-audioCanvas__trackMiniBtns">
                <button
                  class="tm-audioCanvas__miniBtn"
                  :class="{ 'is-active is-rec': track.armed }"
                  type="button"
                  @click.stop="$emit('track-arm', track.id)"
                >
                  {{ track.armed ? "REC" : "ARM" }}
                </button>

                <button
                  class="tm-audioCanvas__miniBtn"
                  :class="{ 'is-active is-solo': track.solo }"
                  type="button"
                  @click.stop="$emit('track-solo', track.id)"
                >
                  {{ track.solo ? "SOLO" : "S" }}
                </button>

                <button
                  class="tm-audioCanvas__miniBtn"
                  :class="{ 'is-active is-mute': track.muted }"
                  type="button"
                  @click.stop="$emit('track-mute', track.id)"
                >
                  {{ track.muted ? "MUTE" : "M" }}
                </button>
              </div>
            </div>
          </aside>

          <div class="tm-audioCanvas__arrange">
            <div class="tm-audioCanvas__arrangeViewport">
              <div
                v-for="track in tracks"
                :key="track.id"
                class="tm-audioCanvas__lane"
                :class="{ 'is-drop-target': dropTrackId === track.id }"
                @dragover.prevent
                @dragenter.prevent="$emit('track-drag-enter', track.id)"
                @dragleave.prevent="$emit('track-drag-leave', track.id)"
                @drop.prevent="$emit('track-drop', track.id, $event)"
              >
                <div class="tm-audioCanvas__laneHead">
                  <div class="tm-audioCanvas__laneTrack">
                    <span
                      class="tm-audioCanvas__laneTrackColor"
                      :style="{ background: track.color }"
                    ></span>
                    <div class="tm-audioCanvas__laneTrackText">
                      <strong>{{ track.name }}</strong>
                      <span>{{ track.type || "Track" }}</span>
                    </div>
                  </div>

                  <div class="tm-audioCanvas__laneMeta">
                    <span class="tm-pill tm-pill--small">
                      {{ Array.isArray(track.clips) ? track.clips.length : 0 }}
                      klipů
                    </span>
                    <span class="tm-pill tm-pill--small">
                      Pan {{ Number(track.pan ?? 0) }}
                    </span>
                    <span class="tm-pill tm-pill--small">
                      Out {{ track.output || "master" }}
                    </span>
                  </div>
                </div>

                <div class="tm-audioCanvas__laneBody">
                  <div class="tm-audioCanvas__grid">
                    <span
                      v-for="n in 32"
                      :key="n"
                      class="tm-audioCanvas__gridLine"
                    ></span>
                  </div>

                  <button
                    v-for="clip in track.clips"
                    :key="clip.id"
                    class="tm-audioCanvas__clip"
                    :class="{ 'is-selected': selectedClip?.id === clip.id }"
                    type="button"
                    draggable="true"
                    :style="clipStyle(clip)"
                    @dragstart="
                      $emit('clip-drag-start', track.id, clip, $event)
                    "
                    @click.stop="$emit('select-clip', track.id, clip)"
                  >
                    <span
                      class="tm-audioCanvas__clipHandle tm-audioCanvas__clipHandle--left"
                      @mousedown.stop="
                        $emit(
                          'clip-trim-start',
                          track.id,
                          clip,
                          'start',
                          $event,
                        )
                      "
                    ></span>

                    <div class="tm-audioCanvas__clipTitleRow">
                      <div class="tm-audioCanvas__clipTitle">
                        {{ clip.name }}
                      </div>
                      <span class="tm-audioCanvas__clipBadge">
                        {{ clip.assetId ? "linked" : "raw" }}
                      </span>
                    </div>

                    <div class="tm-audioCanvas__clipMeta">
                      {{ clip.start }}s → {{ clip.end }}s
                    </div>

                    <div
                      class="tm-audioCanvas__clipMeta tm-audioCanvas__clipMeta--sub"
                    >
                      Gain {{ Number(clip.gain ?? 0) }} • FadeIn
                      {{ Number(clip.fadeIn ?? 0) }} • FadeOut
                      {{ Number(clip.fadeOut ?? 0) }}
                    </div>

                    <div class="tm-audioCanvas__clipWave">
                      <span
                        v-for="n in 32"
                        :key="n"
                        class="tm-audioCanvas__clipBar"
                      ></span>
                    </div>

                    <span
                      class="tm-audioCanvas__clipHandle tm-audioCanvas__clipHandle--right"
                      @mousedown.stop="
                        $emit('clip-trim-start', track.id, clip, 'end', $event)
                      "
                    ></span>
                  </button>

                  <div
                    class="tm-audioCanvas__lanePlayhead"
                    :style="playheadStyle"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

        <!-- TM_AUDIOCANVAS_MIXER_DISABLED_V1 -->
    </div>
  </section>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  tracks: { type: Array, required: true },
  selectedTrackId: { type: String, default: "" },
  selectedClip: { type: Object, default: null },
  showMeters: { type: Boolean, default: true },

  playheadStyle: { type: Object, required: true },
  rulerTicks: { type: Array, required: true },
  projectDuration: { type: Number, required: true },
  projectDurationLabel: { type: String, required: true },
  zoom: { type: Number, required: true },

  dropTrackId: { type: String, default: "" },
  clipStyle: { type: Function, required: true },
  formatSeconds: { type: Function, required: true },

  masterVolume: { type: Number, default: 84 },
  masterMeterLevel: { type: Number, default: 8 },
  masterPeakLevel: { type: Number, default: 10 },
  masterRmsLevel: { type: Number, default: 6 },

  masterLow: { type: Number, default: 0 },
  masterMid: { type: Number, default: 0 },
  masterHigh: { type: Number, default: 0 },

  masterFx: { type: Array, default: () => [] },

  activeLoop: {
    type: Object,
    default: () => ({
      enabled: false,
      start: 0,
      end: 0,
    }),
  },

  snapEnabled: { type: Boolean, default: true },
  snapDivision: { type: String, default: "1/4" },
  bpm: { type: Number, default: 120 },

  selectedTrackFxSlot: { type: Number, default: -1 },
  selectedMasterFxSlot: { type: Number, default: -1 },

  canDropClips: { type: Boolean, default: true },
  canDragClips: { type: Boolean, default: true },
  canTrimClips: { type: Boolean, default: true },

  showRouting: { type: Boolean, default: true },
  showFxRack: { type: Boolean, default: true },
  showEq: { type: Boolean, default: true },
  showMasterSection: { type: Boolean, default: true },

  audioDeviceLabel: { type: String, default: "Default Output" },
  sampleRateLabel: { type: String, default: "48 kHz" },
  bitDepthLabel: { type: String, default: "24-bit" },
  exportFormatLabel: { type: String, default: "WAV / MP3" },
});

const emit = defineEmits([
  "select-track",
  "select-clip",

  "track-drag-enter",
  "track-drag-leave",
  "track-drop",
  "clip-drag-start",
  "clip-trim-start",

  "track-arm",
  "track-solo",
  "track-mute",
  "track-level",
  "track-pan",
  "track-eq",
  "track-output",
  "track-fx-open",
  "track-fx-bypass",
  "track-fx-remove",
  "track-duplicate",
  "track-delete",
  "track-rename",
  "track-color",
  "track-add-send",
  "track-phase-toggle",
  "track-mono-toggle",

  "clip-open-menu",
  "clip-duplicate",
  "clip-delete",
  "clip-split",
  "clip-rename",
  "clip-fade-change",
  "clip-gain-change",

  "loop-set-start",
  "loop-set-end",
  "loop-toggle",
  "snap-toggle",
  "snap-division",

  "master-volume",
  "master-eq",
  "master-fx-open",
  "master-fx-bypass",
  "master-fx-remove",
  "master-limiter-toggle",
  "master-mono-toggle",
  "master-dim-toggle",
]);

const safeTracks = computed(() =>
  Array.isArray(props.tracks) ? props.tracks : [],
);

const totalClips = computed(() =>
  safeTracks.value.reduce(
    (sum, track) =>
      sum + (Array.isArray(track?.clips) ? track.clips.length : 0),
    0,
  ),
);

const selectedTrack = computed(
  () =>
    safeTracks.value.find(
      (track) =>
        String(track?.id || "") === String(props.selectedTrackId || ""),
    ) || null,
);

function trackClipsCount(track) {
  return Array.isArray(track?.clips) ? track.clips.length : 0;
}

function isTrackSelected(track) {
  return String(props.selectedTrackId || "") === String(track?.id || "");
}

function isClipSelected(clip) {
  return String(props.selectedClip?.id || "") === String(clip?.id || "");
}

function getTrackLevel(track) {
  return Number(track?.level ?? 100);
}

function getTrackPan(track) {
  return Number(track?.pan ?? 0);
}

function getTrackLow(track) {
  return Number(track?.low ?? 0);
}

function getTrackMid(track) {
  return Number(track?.mid ?? 0);
}

function getTrackHigh(track) {
  return Number(track?.high ?? 0);
}

function getTrackMeter(track) {
  return Math.max(0, Math.min(100, Number(track?.meterLevel ?? 0)));
}

function getTrackPeak(track) {
  return Math.max(
    0,
    Math.min(100, Number(track?.peakLevel ?? track?.meterLevel ?? 0)),
  );
}

function getTrackRms(track) {
  return Math.max(0, Math.min(100, Number(track?.rmsLevel ?? 0)));
}

function getTrackOutput(track) {
  return String(track?.output || "master");
}

function getTrackFxList(track) {
  return Array.isArray(track?.fx) ? track.fx : [];
}

function getTrackFxLabel(track, index, fallback) {
  return getTrackFxList(track)?.[index]?.name || fallback;
}

function getMasterFxLabel(index, fallback) {
  return Array.isArray(props.masterFx)
    ? props.masterFx?.[index]?.name || fallback
    : fallback;
}

function getClipGain(clip) {
  return Number(clip?.gain ?? 0);
}

function getClipFadeIn(clip) {
  return Number(clip?.fadeIn ?? 0);
}

function getClipFadeOut(clip) {
  return Number(clip?.fadeOut ?? 0);
}

function getClipRangeLabel(clip) {
  return `${Number(clip?.start ?? 0)}s → ${Number(clip?.end ?? 0)}s`;
}

function getClipLinkState(clip) {
  return clip?.assetId ? "linked" : "raw";
}

function getTrackCss(track) {
  return {
    "is-selected": isTrackSelected(track),
  };
}

function getLaneCss(track) {
  return {
    "is-drop-target":
      String(props.dropTrackId || "") === String(track?.id || ""),
  };
}

function getChannelCss(track) {
  return {
    "is-selected": isTrackSelected(track),
  };
}

function onSelectTrack(trackId) {
  emit("select-track", trackId);
}

function onSelectClip(trackId, clip) {
  emit("select-clip", trackId, clip);
}

function onTrackDragEnter(trackId) {
  emit("track-drag-enter", trackId);
}

function onTrackDragLeave(trackId) {
  emit("track-drag-leave", trackId);
}

function onTrackDrop(trackId, event) {
  if (!props.canDropClips) return;
  emit("track-drop", trackId, event);
}

function onClipDragStart(trackId, clip, event) {
  if (!props.canDragClips) return;
  emit("clip-drag-start", trackId, clip, event);
}

function onClipTrimStart(trackId, clip, side, event) {
  if (!props.canTrimClips) return;
  emit("clip-trim-start", trackId, clip, side, event);
}

function onTrackArm(trackId) {
  emit("track-arm", trackId);
}

function onTrackSolo(trackId) {
  emit("track-solo", trackId);
}

function onTrackMute(trackId) {
  emit("track-mute", trackId);
}

function onTrackLevel(trackId, value) {
  emit("track-level", trackId, Number(value));
}

function onTrackPan(trackId, value) {
  emit("track-pan", trackId, Number(value));
}

function onTrackEq(trackId, band, value) {
  emit("track-eq", trackId, String(band), Number(value));
}

function onTrackOutput(trackId, value) {
  emit("track-output", trackId, String(value || "master"));
}

function onTrackFxOpen(trackId, slot) {
  emit("track-fx-open", trackId, Number(slot));
}

function onTrackFxBypass(trackId, slot) {
  emit("track-fx-bypass", trackId, Number(slot));
}

function onTrackFxRemove(trackId, slot) {
  emit("track-fx-remove", trackId, Number(slot));
}

function onTrackDuplicate(trackId) {
  emit("track-duplicate", trackId);
}

function onTrackDelete(trackId) {
  emit("track-delete", trackId);
}

function onTrackRename(trackId) {
  emit("track-rename", trackId);
}

function onTrackColor(trackId, color) {
  emit("track-color", trackId, color);
}

function onTrackAddSend(trackId) {
  emit("track-add-send", trackId);
}

function onTrackPhaseToggle(trackId) {
  emit("track-phase-toggle", trackId);
}

function onTrackMonoToggle(trackId) {
  emit("track-mono-toggle", trackId);
}

function onClipOpenMenu(trackId, clip, event) {
  emit("clip-open-menu", trackId, clip, event);
}

function onClipDuplicate(trackId, clip) {
  emit("clip-duplicate", trackId, clip);
}

function onClipDelete(trackId, clip) {
  emit("clip-delete", trackId, clip);
}

function onClipSplit(trackId, clip) {
  emit("clip-split", trackId, clip);
}

function onClipRename(trackId, clip) {
  emit("clip-rename", trackId, clip);
}

function onClipFadeChange(trackId, clip, side, value) {
  emit("clip-fade-change", trackId, clip, side, Number(value));
}

function onClipGainChange(trackId, clip, value) {
  emit("clip-gain-change", trackId, clip, Number(value));
}

function onLoopSetStart(value) {
  emit("loop-set-start", Number(value));
}

function onLoopSetEnd(value) {
  emit("loop-set-end", Number(value));
}

function onLoopToggle() {
  emit("loop-toggle");
}

function onSnapToggle() {
  emit("snap-toggle");
}

function onSnapDivision(value) {
  emit("snap-division", String(value));
}

function onMasterVolume(value) {
  emit("master-volume", Number(value));
}

function onMasterEq(band, value) {
  emit("master-eq", String(band), Number(value));
}

function onMasterFxOpen(slot) {
  emit("master-fx-open", Number(slot));
}

function onMasterFxBypass(slot) {
  emit("master-fx-bypass", Number(slot));
}

function onMasterFxRemove(slot) {
  emit("master-fx-remove", Number(slot));
}

function onMasterLimiterToggle() {
  emit("master-limiter-toggle");
}

function onMasterMonoToggle() {
  emit("master-mono-toggle");
}

function onMasterDimToggle() {
  emit("master-dim-toggle");
}
</script>

<style scoped>
.tm-audioCanvas {
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  color: #eef2ff;
}

.tm-audioCanvas__shell {
  min-height: 0;
  height: 100%;
  border-radius: 32px;
  padding: 14px;
  background:
    radial-gradient(circle at top left, rgba(124, 92, 255, 0.12), transparent 24%),
    radial-gradient(circle at top right, rgba(56, 189, 248, 0.1), transparent 22%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.03)),
    rgba(7, 10, 20, 0.94);
  border: 1px solid rgba(148, 163, 184, 0.14);
  box-shadow: 0 24px 60px rgba(2, 6, 23, 0.34);
  backdrop-filter: blur(18px);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 14px;
}
.tm-audioCanvas__topbar,
.tm-audioCanvas__playlistHeader,
.tm-audioCanvas__mixerHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
}
.tm-audioCanvas__topbarLeft,
.tm-audioCanvas__topbarRight,
.tm-audioCanvas__playlistMeta,
.tm-audioCanvas__mixerHeaderMeta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tm-audioCanvas__topbarCenter {
  display: flex;
  justify-content: center;
  align-items: center;
  min-width: 0;
  flex: 1;
}

.tm-audioCanvas__sessionMeta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 0;
}

.tm-audioCanvas__sessionTitle {
  font-size: 15px;
  font-weight: 900;
  color: #f8fbff;
  letter-spacing: 0.02em;
}

.tm-audioCanvas__sessionSub {
  font-size: 12px;
  color: #9fb0d2;
  text-align: center;
}

.tm-audioCanvas__eyebrow {
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #8ea0c9;
}

.tm-audioCanvas__playlistHeader h3,
.tm-audioCanvas__mixerHeader h3 {
  margin: 4px 0 0;
  color: #eef2ff;
  font-size: 20px;
  font-weight: 900;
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
.tm-pill--small {
  padding: 6px 10px;
  font-size: 10px;
}
.tm-audioCanvas__playlist {
  min-height: clamp(680px, 76vh, 1040px);
  overflow: hidden;
  border-radius: 28px;
  background:
    radial-gradient(circle at top, rgba(124, 92, 255, 0.1), transparent 22%),
    linear-gradient(180deg, rgba(15, 23, 42, 0.96), rgba(9, 14, 28, 0.98));
  border: 1px solid rgba(148, 163, 184, 0.12);
  box-shadow: 0 20px 44px rgba(2, 6, 23, 0.24);
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
}
.tm-audioCanvas__playlistHeader {
  padding: 16px 18px 12px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0));
}
.tm-audioCanvas__ruler {
  position: relative;
  height: 52px;
  border-top: 1px solid rgba(148, 163, 184, 0.08);
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
  background:
    linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px) 0
      0 / calc(100% / 16) 100%,
    rgba(15, 23, 42, 0.52);
}

.tm-audioCanvas__tick {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(148, 163, 184, 0.18);
}

.tm-audioCanvas__tick span {
  position: absolute;
  top: 8px;
  left: 6px;
  font-size: 11px;
  color: #93a4c5;
  white-space: nowrap;
}

.tm-audioCanvas__playhead,
.tm-audioCanvas__lanePlayhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: linear-gradient(180deg, #f8fafc, #38bdf8);
  box-shadow: 0 0 12px rgba(56, 189, 248, 0.24);
  z-index: 4;
}

.tm-audioCanvas__playlistBody {
  min-height: 620px;
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  align-items: stretch;
}

.tm-audioCanvas__trackList {
  min-width: 240px;
  max-width: 240px;
  padding: 12px;
  border-right: 1px solid rgba(148, 163, 184, 0.12);
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: auto;
  background: rgba(8, 13, 24, 0.26);
}

.tm-audioCanvas__trackCard {
  min-height: 108px;
  border-radius: 18px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0)),
    rgba(11, 18, 32, 0.82);
  border: 1px solid rgba(148, 163, 184, 0.12);
  padding: 12px 13px;
  cursor: pointer;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    background 0.16s ease;
}
.tm-audioCanvas__trackText {
  min-width: 0;
  flex: 1;
}

.tm-audioCanvas__trackColor {
  width: 12px;
  height: 42px;
  border-radius: 999px;
  box-shadow: 0 0 16px rgba(255, 255, 255, 0.08);
}

.tm-audioCanvas__trackName {
  font-size: 15px;
  font-weight: 900;
  color: #eef2ff;
}

.tm-audioCanvas__trackType {
  font-size: 12px;
  color: #93a4c5;
}

.tm-audioCanvas__trackStats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.tm-audioCanvas__trackStat {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  border-radius: 10px;
  padding: 6px 9px;
  font-size: 11px;
  font-weight: 800;
  color: #d8e6ff;
  background: rgba(30, 41, 59, 0.7);
  border: 1px solid rgba(148, 163, 184, 0.1);
}

.tm-audioCanvas__meter {
    margin-top: 12px;
    height: 8px;
    overflow: hidden;
    border-radius: 999px;
    background: rgba(30, 41, 59, 0.78);
    border: 1px solid rgba(148, 163, 184, 0.06);
  }

.tm-audioCanvas__meterBar {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #22c55e, #eab308, #ef4444);
}

.tm-audioCanvas__trackMiniBtns {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-top: 12px;
}

.tm-audioCanvas__miniBtn {
  min-height: 32px;
  border-radius: 10px;
  padding: 6px 8px;
  font-size: 10px;
  font-weight: 900;
  color: #dbe6ff;
  background: rgba(30, 41, 59, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.12);
  transition:
    transform 0.16s ease,
    filter 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease;
}

.tm-audioCanvas__miniBtn:hover {
  transform: translateY(-1px);
  filter: brightness(1.06);
}

.tm-audioCanvas__miniBtn.is-active {
  color: #fff;
}

.tm-audioCanvas__miniBtn.is-rec {
  background: linear-gradient(
    180deg,
    rgba(239, 68, 68, 0.95),
    rgba(153, 27, 27, 0.92)
  );
  box-shadow: 0 8px 18px rgba(239, 68, 68, 0.28);
}

.tm-audioCanvas__miniBtn.is-solo {
  background: linear-gradient(
    180deg,
    rgba(245, 158, 11, 0.95),
    rgba(180, 83, 9, 0.92)
  );
  box-shadow: 0 8px 18px rgba(245, 158, 11, 0.24);
}

.tm-audioCanvas__miniBtn.is-mute {
  background: linear-gradient(
    180deg,
    rgba(99, 102, 241, 0.95),
    rgba(67, 56, 202, 0.92)
  );
  box-shadow: 0 8px 18px rgba(99, 102, 241, 0.24);
}

.tm-audioCanvas__arrange {
  min-height: 620px;
  flex: 1 1 auto;
  overflow: auto;
  padding: 12px;
  background: linear-gradient(180deg, rgba(8, 13, 24, 0.94), rgba(8, 12, 22, 0.98));
}
.tm-audioCanvas__arrangeViewport {
  min-width: 1600px;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-bottom: 8px;
}

.tm-audioCanvas__lane {
  position: relative;
  min-height: 132px;
  border-radius: 18px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0)),
    rgba(10, 16, 29, 0.86);
  border: 1px solid rgba(148, 163, 184, 0.12);
  overflow: hidden;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
}
.tm-audioCanvas__lane.is-drop-target {
    box-shadow: inset 0 0 0 1px rgba(56, 189, 248, 0.42);
    background: rgba(18, 44, 68, 0.2);
  }

.tm-audioCanvas__laneHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 50px;
  padding: 10px 13px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08);
  background:
    linear-gradient(180deg, rgba(56, 189, 248, 0.05), rgba(255, 255, 255, 0)),
    rgba(12, 18, 34, 0.46);
}
.tm-audioCanvas__laneTrack {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.tm-audioCanvas__laneTrackColor {
  width: 10px;
  height: 34px;
  border-radius: 999px;
}

.tm-audioCanvas__laneTrackText {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.tm-audioCanvas__laneTrackText strong {
  font-size: 13px;
  color: #eef2ff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tm-audioCanvas__laneTrackText span {
  font-size: 11px;
  color: #91a4c8;
}

.tm-audioCanvas__laneMeta {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.tm-audioCanvas__laneBody {
  position: relative;
  min-height: 84px;
  padding: 0;
}

.tm-audioCanvas__grid {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(32, 1fr);
}

.tm-audioCanvas__gridLine {
    border-left: 1px solid rgba(148, 163, 184, 0.06);
  }

.tm-audioCanvas__clip {
  position: absolute;
  top: 10px;
  bottom: 10px;
  min-width: 110px;
  padding: 10px 12px;
  text-align: left;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  color: #fff;
  cursor: pointer;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--clip-color) 62%, #dbeafe 10%),
      color-mix(in srgb, var(--clip-color) 42%, #0b1220 58%)
    );
  box-shadow: 0 12px 22px rgba(2, 6, 23, 0.18);
  transition:
    transform 0.14s ease,
    box-shadow 0.14s ease,
    filter 0.14s ease,
    border-color 0.14s ease;
}
.tm-audioCanvas__clip:hover {
  transform: translateY(-1px);
  filter: brightness(1.03);
  border-color: rgba(255, 255, 255, 0.18);
}

.tm-audioCanvas__clip.is-selected {
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.2),
    0 12px 22px rgba(2, 6, 23, 0.22);
}

.tm-audioCanvas__clipHandle {
  position: absolute;
  top: 8px;
  bottom: 8px;
  width: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  cursor: ew-resize;
  z-index: 3;
}

.tm-audioCanvas__clipHandle--left {
  left: 4px;
}

.tm-audioCanvas__clipHandle--right {
  right: 4px;
}

.tm-audioCanvas__clipTitleRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tm-audioCanvas__clipTitle {
  min-width: 0;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tm-audioCanvas__clipBadge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 17px;
  border-radius: 999px;
  padding: 1px 6px;
  font-size: 9px;
  font-weight: 800;
  text-transform: uppercase;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.tm-audioCanvas__clipMeta {
  font-size: 10px;
  opacity: 0.82;
  color: rgba(255, 255, 255, 0.9);
}

.tm-audioCanvas__clipMeta--sub {
  margin-top: 2px;
  opacity: 0.64;
  font-size: 9px;
}

.tm-audioCanvas__clipWave {
  display: grid;
  grid-template-columns: repeat(32, 1fr);
  align-items: end;
  gap: 2px;
  height: 32px;
  margin-top: 8px;
}

.tm-audioCanvas__clipBar {
  display: block;
  width: 100%;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.68);
  height: 22%;
}

.tm-audioCanvas__clipBar:nth-child(4n) {
  height: 72%;
}
.tm-audioCanvas__clipBar:nth-child(3n) {
  height: 52%;
}
.tm-audioCanvas__clipBar:nth-child(2n) {
  height: 34%;
}
.tm-audioCanvas__clipBar:nth-child(5n) {
  height: 88%;
}
.tm-audioCanvas__clipBar:nth-child(7n) {
  height: 44%;
}

.tm-audioCanvas__mixer {
  display: none !important;
}

.tm-audioCanvas__mixerGrid {
  display: none !important;
}

.tm-audioCanvas__channel {
  display: none !important;
}

.tm-audioCanvas__channel:hover {
  transform: translateY(-2px);
  border-color: rgba(124, 92, 255, 0.24);
}

.tm-audioCanvas__channel.is-selected {
  box-shadow:
    inset 0 0 0 2px rgba(124, 92, 255, 0.35),
    0 14px 26px rgba(2, 6, 23, 0.24);
}

.tm-audioCanvas__channelHead {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.tm-audioCanvas__channelColor {
  width: 40px;
  height: 8px;
  border-radius: 999px;
}

.tm-audioCanvas__channelName {
  font-size: 12px;
  font-weight: 800;
  color: #eef2ff;
  text-align: center;
  line-height: 1.25;
  word-break: break-word;
}

.tm-audioCanvas__channelType {
  font-size: 11px;
  color: #90a3c6;
  text-align: center;
}

.tm-audioCanvas__channelTopStats {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.tm-audioCanvas__channelStat {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 28px;
  border-radius: 10px;
  padding: 6px 8px;
  font-size: 10px;
  font-weight: 800;
  color: #d7e6ff;
  background: rgba(30, 41, 59, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.1);
  text-align: center;
}

.tm-audioCanvas__channelMeterWrap {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: stretch;
  gap: 10px;
  flex: 1;
  min-height: 130px;
}

.tm-audioCanvas__channelMeter {
  width: 24px;
  flex: 1;
  min-height: 110px;
  max-width: 28px;
  border-radius: 999px;
  display: flex;
  align-items: end;
  justify-content: center;
  padding: 4px;
  background: rgba(30, 41, 59, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.08);
  box-shadow: inset 0 0 14px rgba(0, 0, 0, 0.25);
}

.tm-audioCanvas__channelMeterFill {
  width: 100%;
  border-radius: 999px;
  background: linear-gradient(180deg, #22c55e, #eab308, #ef4444);
  transition: height 0.12s linear;
}

.tm-audioCanvas__channelMeterScale {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 110px;
  font-size: 10px;
  font-weight: 800;
  color: #8ea0c9;
}

.tm-audioCanvas__channelControls {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.tm-audioCanvas__channelField {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  min-height: 0;
}

.tm-audioCanvas__channelField span {
  font-size: 10px;
  font-weight: 800;
  color: #93a4c5;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.tm-audioCanvas__channelField strong {
  font-size: 11px;
  color: #eef2ff;
}

.tm-audioCanvas__channelSlider {
  width: 100%;
  max-width: 100%;
  accent-color: #7c5cff;
}

.tm-audioCanvas__channelSlider--vertical {
  width: 100%;
  height: auto;
  accent-color: #7c5cff;
}

.tm-audioCanvas__channelSelect {
  width: 100%;
  min-height: 36px;
  border-radius: 12px;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 800;
  color: #eef2ff;
  background: rgba(15, 23, 42, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.14);
  outline: none;
}

.tm-audioCanvas__channelEq {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.tm-audioCanvas__eqKnob {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-height: 86px;
  border-radius: 12px;
  padding: 8px 6px;
  background: rgba(30, 41, 59, 0.74);
  border: 1px solid rgba(148, 163, 184, 0.1);
}

.tm-audioCanvas__eqKnob span {
  font-size: 10px;
  font-weight: 900;
  color: #9db0d5;
  letter-spacing: 0.06em;
}

.tm-audioCanvas__eqKnob strong {
  font-size: 11px;
  color: #f4f8ff;
}

.tm-audioCanvas__eqKnob input {
  width: 100%;
  accent-color: #7c5cff;
}

.tm-audioCanvas__eqKnob--master {
  background: rgba(48, 24, 61, 0.6);
}

.tm-audioCanvas__fxRack {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr;
  gap: 6px;
}

.tm-audioCanvas__fxRack--master .tm-audioCanvas__fxSlot {
  border-color: rgba(244, 114, 182, 0.18);
}

.tm-audioCanvas__fxSlot {
  min-height: 34px;
  border-radius: 10px;
  padding: 7px 9px;
  font-size: 11px;
  font-weight: 800;
  color: #e6efff;
  background: rgba(30, 41, 59, 0.82);
  border: 1px solid rgba(148, 163, 184, 0.12);
  text-align: center;
  transition:
    transform 0.16s ease,
    filter 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease;
}

.tm-audioCanvas__fxSlot:hover {
  transform: translateY(-1px);
  filter: brightness(1.06);
  border-color: rgba(124, 92, 255, 0.24);
}

.tm-audioCanvas__channelBtn {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 34px;
  border-radius: 10px;
  padding: 7px 8px;
  font-size: 10px;
  font-weight: 800;
  color: #dbe6ff;
  background: rgba(30, 41, 59, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.12);
  transition:
    transform 0.16s ease,
    background 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.tm-audioCanvas__channelBtn:hover {
  transform: translateY(-1px);
  filter: brightness(1.06);
}

.tm-audioCanvas__channelBtn.is-active {
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.16);
}

.tm-audioCanvas__channelBtn.is-rec {
  background: linear-gradient(
    180deg,
    rgba(239, 68, 68, 0.95),
    rgba(153, 27, 27, 0.92)
  );
  box-shadow: 0 8px 18px rgba(239, 68, 68, 0.28);
}

.tm-audioCanvas__channelBtn.is-solo {
  background: linear-gradient(
    180deg,
    rgba(245, 158, 11, 0.95),
    rgba(180, 83, 9, 0.92)
  );
  box-shadow: 0 8px 18px rgba(245, 158, 11, 0.24);
}

.tm-audioCanvas__channelBtn.is-mute {
  background: linear-gradient(
    180deg,
    rgba(99, 102, 241, 0.95),
    rgba(67, 56, 202, 0.92)
  );
  box-shadow: 0 8px 18px rgba(99, 102, 241, 0.24);
}

.tm-audioCanvas__channelFooter {
  width: 100%;
  display: grid;
  gap: 6px;
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px solid rgba(148, 163, 184, 0.1);
}

.tm-audioCanvas__channelMeta {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 28px;
  border-radius: 10px;
  padding: 6px 8px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #cfe0ff;
  background: rgba(30, 41, 59, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.1);
  text-align: center;
}

.tm-audioCanvas__channel--master {
  box-shadow:
    inset 0 0 0 1px rgba(244, 114, 182, 0.22),
    0 0 24px rgba(244, 114, 182, 0.08);
}

.tm-audioCanvas__channelColor--master {
  background: linear-gradient(90deg, #f472b6, #7c5cff);
}

.tm-audioCanvas__channelMeter--master {
  background: rgba(51, 25, 60, 0.72);
}

.tm-audioCanvas__channelMeterFill--master {
  background: linear-gradient(180deg, #22c55e, #f59e0b, #ec4899);
}

.tm-audioCanvas__masterSummary {
  width: 100%;
  display: grid;
  gap: 6px;
}

.tm-audioCanvas__masterSummaryRow {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 32px;
  border-radius: 10px;
  padding: 6px 10px;
  font-size: 11px;
  font-weight: 800;
  color: #f1e7ff;
  background: rgba(60, 28, 74, 0.48);
  border: 1px solid rgba(244, 114, 182, 0.14);
}

.tm-audioCanvas__masterSummaryRow strong {
  color: #fff;
}

@media (max-width: 1100px) {
  .tm-audioCanvas__playlistBody {
    grid-template-columns: 1fr;
    min-height: 560px;
  }

  .tm-audioCanvas__trackList {
    min-width: 100%;
    max-width: none;
    border-right: 0;
    border-bottom: 1px solid rgba(148, 163, 184, 0.12);
  }

  .tm-audioCanvas__arrangeViewport {
    min-width: 1200px;
  }

  .tm-audioCanvas__mixer,
  .tm-audioCanvas__mixerGrid,
  .tm-audioCanvas__channel {
    display: none !important;
  }
}

@media (max-width: 760px) {
  .tm-audioCanvas__topbar,
  .tm-audioCanvas__playlistHeader,
  .tm-audioCanvas__mixerHeader {
    flex-direction: column;
    align-items: flex-start;
  }

  .tm-audioCanvas__topbarCenter {
    width: 100%;
    justify-content: flex-start;
  }

  .tm-audioCanvas__sessionMeta {
    align-items: flex-start;
  }

  .tm-audioCanvas__playlistBody {
    min-height: 500px;
  }

  .tm-audioCanvas__arrangeViewport {
    min-width: 980px;
  }

  .tm-audioCanvas__laneHead {
    flex-direction: column;
    align-items: flex-start;
  }

  .tm-audioCanvas__laneMeta {
    justify-content: flex-start;
  }

  .tm-audioCanvas__mixer,
  .tm-audioCanvas__mixerGrid,
  .tm-audioCanvas__channel {
    display: none !important;
  }
}
</style>
