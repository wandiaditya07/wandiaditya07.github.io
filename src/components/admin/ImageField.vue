<script setup>
import { ref } from 'vue'
import { uploadImage } from '../../store/portfolio'
import SmartImg from '../SmartImg.vue'
import Icon from '../Icon.vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: 'Gambar' },
  previewLabel: { type: String, default: 'Preview' },
  aspect: { type: String, default: '16 / 10' },
  contain: Boolean,
})

const emit = defineEmits(['update:modelValue', 'uploaded'])

const fileInput = ref(null)
const uploading = ref(false)
const dragging = ref(false)
const note = ref('')

async function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    note.value = 'Pilih file gambar (JPG, PNG, WebP, SVG).'
    return
  }
  uploading.value = true
  note.value = 'Mengunggah gambar...'
  try {
    const res = await uploadImage(file)
    if (res.ok) {
      emit('update:modelValue', res.url)
      emit('uploaded', res)
      note.value =
        res.mode === 'file'
          ? `Tersimpan ke public${res.url}`
          : res.mode === 'github'
            ? `Siap di-upload ke public${res.url} saat klik Simpan & Publish`
            : 'Gambar dimuat (disimpan di browser saat klik Simpan)'
    }
  } catch (err) {
    note.value = err.message || 'Gagal mengunggah gambar'
  } finally {
    uploading.value = false
    if (fileInput.value) fileInput.value.value = ''
  }
}

function onChange(e) {
  handleFile(e.target.files?.[0])
}

function onDrop(e) {
  dragging.value = false
  handleFile(e.dataTransfer?.files?.[0])
}
</script>

<template>
  <div class="img-field">
    <span class="field-label mono">{{ label }}</span>

    <div class="img-grid">
      <div
        class="preview-box"
        :class="{ dragging }"
        :style="{ aspectRatio: aspect }"
        @dragover.prevent="dragging = true"
        @dragleave="dragging = false"
        @drop.prevent="onDrop"
        @click="fileInput?.click()"
      >
        <SmartImg :src="modelValue" :label="previewLabel" :contain="contain" hint="DROP / KLIK" />
        <div class="preview-hover mono">
          <Icon name="upload" :size="15" />
          <span>{{ uploading ? 'Mengunggah...' : 'Ganti gambar' }}</span>
        </div>
      </div>

      <div class="img-controls">
        <div class="btn-row">
          <button type="button" class="mini-btn solid" :disabled="uploading" @click="fileInput?.click()">
            <Icon name="upload" :size="14" />
            {{ uploading ? 'Mengunggah...' : 'Upload Gambar' }}
          </button>
          <button
            v-if="modelValue"
            type="button"
            class="mini-btn"
            @click="emit('update:modelValue', '')"
          >
            Hapus
          </button>
        </div>

        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          class="sr-file"
          @change="onChange"
        />

        <label class="url-label">
          <span class="mono">Atau path / URL gambar</span>
          <input
            type="text"
            :value="modelValue"
            placeholder="/images/foto.jpg atau https://..."
            @input="emit('update:modelValue', $event.target.value)"
          />
        </label>

        <p v-if="note" class="note mono">{{ note }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.img-field {
  display: grid;
  gap: 0.5rem;
}
.field-label {
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}
.img-grid {
  display: grid;
  grid-template-columns: 180px 1fr;
  gap: 1rem;
  align-items: start;
}
.preview-box {
  position: relative;
  width: 100%;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid var(--line-strong);
  background: var(--bg-alt);
  cursor: pointer;
}
.preview-box.dragging {
  border-color: var(--accent);
  outline: 2px dashed var(--accent);
  outline-offset: 2px;
}
.preview-hover {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  background: rgba(20, 19, 17, 0.72);
  color: var(--bg);
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0;
  transition: opacity 0.2s;
}
.preview-box:hover .preview-hover {
  opacity: 1;
}
.img-controls {
  display: grid;
  gap: 0.7rem;
}
.btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.mini-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.85rem;
  border-radius: 4px;
  font-size: 0.82rem;
  font-weight: 500;
  border: 1px solid var(--line-strong);
  background: var(--card);
  color: var(--ink);
  transition: background-color 0.2s, color 0.2s, border-color 0.2s;
}
.mini-btn:hover {
  border-color: var(--ink);
}
.mini-btn.solid {
  background: var(--ink);
  color: var(--bg);
  border-color: var(--ink);
}
.mini-btn.solid:hover {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
.mini-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}
.sr-file {
  display: none;
}
.url-label {
  display: grid;
  gap: 0.35rem;
}
.url-label span {
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--subtle);
}
.url-label input {
  width: 100%;
  padding: 0.55rem 0.75rem;
  border-radius: 4px;
  border: 1px solid var(--line-strong);
  background: #fff;
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 0.78rem;
}
.url-label input:focus {
  outline: none;
  border-color: var(--accent);
}
.note {
  font-size: 0.72rem;
  color: var(--accent);
}

@media (max-width: 600px) {
  .img-grid {
    grid-template-columns: 1fr;
  }
  .preview-box {
    max-width: 240px;
  }
}
</style>
