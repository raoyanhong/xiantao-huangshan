<template>
  <form class="ded-completion" novalidate @submit.prevent="submit">
    <label class="ded-form-label" for="disposal-result">处置情况 <span>*</span></label>
    <textarea
      id="disposal-result"
      ref="resultInput"
      v-model="result"
      rows="4"
      required
      :disabled="Boolean(busy)"
      placeholder="请填写现场处置、整改或复核情况"
    />
    <label class="ded-form-label" for="disposal-files">处置附件 <span>*</span></label>
    <div class="ded-file-picker">
      <input id="disposal-files" ref="fileInput" type="file" multiple :accept="allowedExtensions" :disabled="Boolean(busy)" @change="addFiles" />
      <label for="disposal-files" class="cp-topic-more">{{ files.length ? '继续添加' : '选择附件' }}</label>
    </div>
    <small>至少上传一个附件，支持 JPG、PNG、GIF、WebP、BMP、PDF，单个最大 20 MB。</small>
    <ul v-if="files.length" class="ded-file-list">
      <li v-for="(file, index) in files" :key="index">
        <span :title="file.name">{{ file.name }}</span>
        <button type="button" class="cp-topic-more" :disabled="Boolean(busy)" :aria-label="'移除 ' + file.name" @click="files.splice(index, 1)">移除</button>
      </li>
    </ul>
    <p v-if="validationError || error" class="ded-form-error" role="alert">{{ validationError || error }}</p>
    <div class="ded-form-actions">
      <button class="cp-topic-more" type="button" :disabled="Boolean(busy)" @click="emit('cancel')">取消</button>
      <button class="ded-primary" type="submit" :disabled="Boolean(busy)">{{ busy || '确认办结' }}</button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

defineProps<{ busy: string; error: string }>()
const emit = defineEmits<{ cancel: []; submit: [result: string, files: File[]] }>()
const result = ref('')
const files = ref<File[]>([])
const validationError = ref('')
const resultInput = ref<HTMLTextAreaElement>()
const fileInput = ref<HTMLInputElement>()
const allowedExtensions = '.jpg,.jpeg,.png,.gif,.webp,.bmp,.pdf'
const maxFileSize = 20 * 1024 * 1024

onMounted(() => resultInput.value?.focus())

function addFiles(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = Array.from(input.files ?? [])
  input.value = ''
  validationError.value = ''
  for (const file of selected) {
    // 按接口约定校验后缀及大小，浏览器仍允许用户手动覆盖选择器过滤。
    if (!/\.(jpe?g|png|gif|webp|bmp|pdf)$/i.test(file.name) || file.size > maxFileSize || file.size === 0) {
      validationError.value = `无法添加「${file.name}」，请选择支持的非空文件，单个最大 20 MB。`
      continue
    }
    if (!files.value.some(item => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified)) {
      files.value.push(file)
    }
  }
}

function submit() {
  const trimmed = result.value.trim()
  if (!trimmed) {
    validationError.value = '请填写处置情况。'
    resultInput.value?.focus()
  } else if (!files.value.length) {
    validationError.value = '请至少上传一个处置附件。'
    fileInput.value?.focus()
  } else {
    validationError.value = ''
    emit('submit', trimmed, [...files.value])
  }
}
</script>

<style scoped>
.ded-completion {
  display: grid;
  gap: 10px;
  padding: 20px 24px 24px;
  color: #164387;
}
.ded-form-label { font-weight: 700; }
.ded-form-label span, .ded-form-error { color: #a62b34; }
.ded-completion textarea {
  width: 100%;
  min-height: 90px;
  max-height: 160px;
  resize: vertical;
  padding: 8px 10px;
  border: 1px solid #9fc7ea;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.68);
  color: inherit;
  font: inherit;
}
.ded-file-picker { position: relative; justify-self: start; }
.ded-file-picker input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
.ded-file-picker input:focus-visible + label { outline: 2px solid #2371f7; outline-offset: 2px; }
.ded-file-picker input:disabled + label { opacity: 0.6; cursor: default; }
.ded-file-list {
  max-height: 116px;
  overflow: auto;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ded-file-list li, .ded-form-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.ded-file-list li { padding: 4px 0; }
.ded-file-list li span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ded-form-actions { justify-content: flex-end; margin-top: 8px; }
.ded-form-error { margin: 0; overflow-wrap: anywhere; }
body.dark .ded-completion { color: #d8ecff; }
body.dark .ded-completion textarea { background: #112e52; border-color: #326395; }
body.dark .ded-form-label span, body.dark .ded-form-error { color: #ffabb4; }
</style>
