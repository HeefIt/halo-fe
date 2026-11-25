<template>
  <div class="role-template-management">
    <header class="management-header">
      <div class="header-info">
        <h1>角色模板管理</h1>
        <p>维护角色对话的人设、提示词、变量配置与上下架状态。</p>
      </div>

      <button class="btn-accent" @click="handleAddTemplate">新增角色</button>
    </header>

    <div class="header-actions admin-filters">
      <div class="admin-field">
        <label for="admin-filter-1">角色名称或标识</label>
        <div class="search-input">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input id="admin-filter-1" v-model="searchKeyword" placeholder="搜索角色名称或标识..." @keyup.enter="handleSearch" />
        </div>
      </div>

      <div class="admin-field">
        <label for="admin-filter-2">分类</label>
        <input id="admin-filter-2" v-model="categoryFilter" class="text-filter" placeholder="分类筛选，如 interview" @keyup.enter="handleSearch" />
      </div>

      <div class="admin-field">
        <label for="admin-filter-3">状态</label>
        <AdminSelect id="admin-filter-3" v-model="statusFilter" class="admin-status-select" @change="handleSearch" aria-label="状态">
          <el-option value="" label="全部状态" />
          <el-option :value="1" label="启用中" />
          <el-option :value="0" label="已停用" />
        </AdminSelect>
      </div>

      <div class="action-buttons">
        <button class="btn-secondary" @click="handleSearch">搜索</button>
      </div>
    </div>

    <div class="stats-row">
      <div class="stat-card">
        <span class="stat-value">{{ pagination.total }}</span>
        <span class="stat-label">模板总数</span>
      </div>
      <div class="stat-card">
        <span class="stat-value">{{ enabledCount }}</span>
        <span class="stat-label">启用中</span>
      </div>
      <div class="stat-card">
        <span class="stat-value">{{ systemCount }}</span>
        <span class="stat-label">系统模板</span>
      </div>
    </div>

    <div class="table-container" tabindex="0" role="region" aria-label="角色模板列表" v-loading="loading">
      <table class="data-table">
        <thead>
          <tr>
            <th scope="col">角色信息</th>
            <th scope="col">分类/模型</th>
            <th scope="col">配置摘要</th>
            <th scope="col">状态</th>
            <th scope="col">更新时间</th>
            <th scope="col">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="template in listError ? [] : templateList" :key="template.id">
            <td>
              <div class="role-main">
                <div class="role-title-row">
                  <span class="role-name">{{ template.roleName }}</span>
                  <span class="system-tag" :class="{ active: Number(template.isSystem) === 1 }">
                    {{ Number(template.isSystem) === 1 ? '系统' : '自定义' }}
                  </span>
                </div>
                <div class="role-key">{{ template.roleKey }}</div>
                <div class="role-desc">{{ template.roleDesc || '暂无角色简介' }}</div>
                <span class="entity-id">#{{ template.id }}</span>
              </div>
            </td>
            <td>
              <div class="meta-stack">
                <span>{{ template.roleCategory || '未分类' }}</span>
                <span>{{ template.defaultModel || '未指定模型' }}</span>
                <span>温度 {{ displayTemperature(template.temperature) }}</span>
              </div>
            </td>
            <td>
              <div class="prompt-preview">{{ getPreview(template.promptTemplate, 88) }}</div>

              <div class="schema-preview">{{ getSchemaPreview(template.variableSchemaJson) }}</div>
            </td>
            <td>
              <span class="status-badge" :class="Number(template.status) === 1 ? 'is-enabled' : 'is-disabled'">
                {{ Number(template.status) === 1 ? '启用中' : '已停用' }}
              </span>
            </td>
            <td>
              <div class="meta-stack">
                <span>{{ formatAdminDateTime(template.updateTime) || '-' }}</span>
                <span>{{ template.updateBy || template.createdBy || 'system' }}</span>
              </div>
            </td>
            <td>
              <div class="action-buttons-cell">
                <button class="action-btn edit" @click="editTemplate(template)">编辑</button>
                <button
                  v-if="Number(template.status) === 1"
                  class="action-btn disable"
                  @click="disableTemplateHandler(template)"
                >
                  停用
                </button>
                <button
                  v-else
                  class="action-btn enable"
                  @click="enableTemplateHandler(template)"
                >
                  启用
                </button>
                <button class="action-btn delete" @click="deleteTemplateHandler(template)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!loading && (listError || templateList.length === 0)">
            <td colspan="6" class="empty-cell">
              <div v-if="listError" class="admin-list-error" role="alert">{{ listError }} <button class="btn-secondary" @click="fetchTemplateList">重试</button></div>
              <span v-else>{{ searchKeyword || categoryFilter || statusFilter !== '' ? '没有符合筛选条件的角色模板。' : '暂无角色模板。' }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="!listError && templateList.length > 0" class="pagination-container">
      <div class="pagination-info">
        显示 {{ (pagination.pageNum - 1) * pagination.pageSize + 1 }} -
        {{ Math.min(pagination.pageNum * pagination.pageSize, pagination.total) }} 条，共 {{ pagination.total }} 条
      </div>
      <div class="pagination-controls">
        <AdminSelect v-model="pagination.pageSize" class="page-size-select" @change="handleSizeChange" aria-label="每页条数">
          <el-option :value="10" label="10条/页" />
          <el-option :value="20" label="20条/页" />
          <el-option :value="50" label="50条/页" />
        </AdminSelect>
        <div class="page-buttons">
          <button class="page-btn" :disabled="pagination.pageNum === 1" @click="handleCurrentChange(pagination.pageNum - 1)">上一页</button>
          <span class="page-info">{{ pagination.pageNum }} / {{ totalPages }}</span>
          <button class="page-btn" :disabled="pagination.pageNum >= totalPages" @click="handleCurrentChange(pagination.pageNum + 1)">下一页</button>
        </div>
      </div>
    </div>

    <el-dialog v-model="showDialog" :title="editingTemplate ? '编辑角色模板' : '新增角色模板'" class="admin-dialog" width="840px" align-center destroy-on-close>

      <div class="modal-body">
        <div class="form-notice">
          <strong>填写建议</strong>
          <p><span>必填：</span>角色标识、角色名称、角色提示词。</p>
          <p><span>建议填写：</span>角色简介、角色分类、开场白，这三项会直接影响前台选择体验。</p>
          <p><span>可选：</span>头像标识、变量配置 JSON、默认模型、温度、排序；不填会自动给默认值。</p>
        </div>

        <div class="form-grid">
          <h3 class="form-section">基本信息与状态</h3>
          <div class="form-group">
            <label for="admin-field-roletemplatemanagement-4">角色标识 <span class="label-required">*</span></label>
            <input id="admin-field-roletemplatemanagement-4" v-model.trim="templateForm.roleKey" placeholder="例如：java_interviewer" />
          </div>

          <div class="form-group">
            <label for="admin-field-roletemplatemanagement-5">角色名称 <span class="label-required">*</span></label>
            <input id="admin-field-roletemplatemanagement-5" v-model.trim="templateForm.roleName" placeholder="例如：Java面试官" />
          </div>

          <div class="form-group">
            <label for="admin-field-roletemplatemanagement-6">角色分类 <span class="label-soft">(建议)</span></label>
            <input id="admin-field-roletemplatemanagement-6" v-model.trim="templateForm.roleCategory" placeholder="例如：interview / companion" />
          </div>

          <div class="form-group">
            <label for="admin-field-roletemplatemanagement-7">头像标识 <span class="label-soft">(可选)</span></label>
            <input id="admin-field-roletemplatemanagement-7" v-model.trim="templateForm.avatar" placeholder="例如：INT / GF / ENG" />
          </div>

          <div class="form-group">
            <label for="admin-field-roletemplatemanagement-8">默认模型 <span class="label-soft">(可选)</span></label>
            <input id="admin-field-roletemplatemanagement-8" v-model.trim="templateForm.defaultModel" placeholder="例如：deepseek-chat" />
          </div>

          <div class="form-group">
            <label for="admin-field-roletemplatemanagement-9">温度参数 <span class="label-soft">(可选)</span></label>
            <input id="admin-field-roletemplatemanagement-9" v-model.number="templateForm.temperature" type="number" min="0" max="2" step="0.01" />
          </div>

          <div class="form-group">
            <label for="admin-field-roletemplatemanagement-10">排序值</label>
            <input id="admin-field-roletemplatemanagement-10" v-model.number="templateForm.sortNo" type="number" min="0" />
          </div>

          <div class="form-group">
            <label for="admin-field-roletemplatemanagement-11">状态</label>
            <AdminSelect id="admin-field-roletemplatemanagement-11" v-model="templateForm.status" class="admin-status-select" aria-label="模板状态">
              <el-option :value="1" label="启用" />
              <el-option :value="0" label="停用" />
            </AdminSelect>
          </div>

          <div class="form-group form-group--full">
            <label>模板类型</label>
            <div class="switch-row">
              <label class="switch-item">
                <input v-model="templateForm.isSystem" :true-value="1" :false-value="0" type="checkbox" />
                <span>系统预设模板</span>
              </label>
            </div>
          </div>

          <div class="form-group form-group--full">
            <label for="admin-field-roletemplatemanagement-12">角色简介 <span class="label-soft">(建议)</span></label>
            <textarea id="admin-field-roletemplatemanagement-12" v-model.trim="templateForm.roleDesc" rows="3" placeholder="用于前台列表展示的简短介绍"></textarea>
          </div>

          <h3 class="form-section">提示词</h3>
          <div class="form-group form-group--full">
            <label for="admin-field-roletemplatemanagement-13">角色提示词 <span class="label-required">*</span></label>
            <textarea id="admin-field-roletemplatemanagement-13" v-model="templateForm.promptTemplate" rows="10" placeholder="输入该角色的核心系统提示词"></textarea>
          </div>

          <div class="form-group form-group--full">
            <label for="admin-field-roletemplatemanagement-14">开场白 <span class="label-soft">(建议)</span></label>
            <textarea id="admin-field-roletemplatemanagement-14" v-model="templateForm.openingMessage" rows="4" placeholder="会话创建后自动发送给用户的第一句话"></textarea>
          </div>

          <h3 class="form-section">变量</h3>
          <div class="form-group form-group--full">
            <label for="admin-field-roletemplatemanagement-15">变量配置 JSON <span class="label-soft">(可选)</span></label>
            <textarea id="admin-field-roletemplatemanagement-15"
              v-model="templateForm.variableSchemaJson"
              rows="8"
              placeholder='示例：[{"key":"job","label":"目标岗位","type":"select","required":true}]'
            ></textarea>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn-secondary" @click="showDialog = false">取消</button>
        <button class="btn-primary" @click="saveTemplate">保存</button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { formatAdminDateTime } from './adminDateTime'
import AdminSelect from './AdminSelect.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  addRoleTemplate,
  deleteRoleTemplate,
  disableRoleTemplate,
  enableRoleTemplate,
  getRoleTemplateAdminDetail,
  getRoleTemplatePage,
  updateRoleTemplate
} from '@/api/modules/ai/roleAdmin'

const loading = ref(false)
const listError = ref('')
const showDialog = ref(false)
const editingTemplate = ref(null)
const searchKeyword = ref('')
const categoryFilter = ref('')
const statusFilter = ref('')
const templateList = ref([])

const pagination = reactive({
  pageNum: 1,
  pageSize: 10,
  total: 0
})

const templateForm = reactive({
  roleKey: '',
  roleName: '',
  roleDesc: '',
  roleCategory: '',
  avatar: '',
  promptTemplate: '',
  openingMessage: '',
  variableSchemaJson: '',
  defaultModel: 'deepseek-chat',
  temperature: 0.7,
  sortNo: 0,
  status: 1,
  isSystem: 1
})

const enabledCount = computed(() => templateList.value.filter(item => Number(item.status) === 1).length)
const systemCount = computed(() => templateList.value.filter(item => Number(item.isSystem) === 1).length)
const totalPages = computed(() => Math.ceil(pagination.total / pagination.pageSize) || 1)

async function fetchTemplateList() {
  loading.value = true
  listError.value = ''
  try {
    const res = await getRoleTemplatePage({
      pageNum: pagination.pageNum,
      pageSize: pagination.pageSize,
      keyword: searchKeyword.value || undefined,
      roleCategory: categoryFilter.value || undefined,
      status: statusFilter.value === '' ? undefined : Number(statusFilter.value)
    })

    if (res.success) {
      templateList.value = res.data?.result || []
      pagination.total = res.data?.total || 0
      return
    }
    listError.value = res.message || '获取角色模板列表失败'
  } catch (error) {
    console.error('获取角色模板列表失败:', error)
    listError.value = '获取角色模板列表失败'
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.pageNum = 1
  fetchTemplateList()
}

function handleSizeChange() {
  pagination.pageNum = 1
  fetchTemplateList()
}

function handleCurrentChange(pageNum) {
  if (pageNum < 1 || pageNum > totalPages.value) {
    return
  }
  pagination.pageNum = pageNum
  fetchTemplateList()
}

function handleAddTemplate() {
  editingTemplate.value = null
  resetTemplateForm()
  showDialog.value = true
}

async function editTemplate(template) {
  try {
    const res = await getRoleTemplateAdminDetail(template.id)
    if (!res.success) {
      ElMessage.error(res.message || '获取角色模板详情失败')
      return
    }

    editingTemplate.value = template
    fillTemplateForm(res.data)
    showDialog.value = true
  } catch (error) {
    console.error('获取角色模板详情失败:', error)
    ElMessage.error('获取角色模板详情失败')
  }
}

async function saveTemplate() {
  if (!templateForm.roleKey.trim()) {
    ElMessage.warning('请输入角色标识')
    return
  }
  if (!templateForm.roleName.trim()) {
    ElMessage.warning('请输入角色名称')
    return
  }
  if (!templateForm.promptTemplate.trim()) {
    ElMessage.warning('请输入角色提示词')
    return
  }
  if (templateForm.variableSchemaJson && !isValidJson(templateForm.variableSchemaJson)) {
    ElMessage.warning('变量配置 JSON 格式不正确')
    return
  }

  const payload = buildSubmitPayload()

  try {
    const res = editingTemplate.value
      ? await updateRoleTemplate(editingTemplate.value.id, payload)
      : await addRoleTemplate(payload)

    if (!res.success) {
      ElMessage.error(res.message || '保存角色模板失败')
      return
    }

    ElMessage.success(editingTemplate.value ? '角色模板更新成功' : '角色模板新增成功')
    showDialog.value = false
    fetchTemplateList()
  } catch (error) {
    console.error('保存角色模板失败:', error)
    ElMessage.error('保存角色模板失败')
  }
}

function enableTemplateHandler(template) {
  ElMessageBox.confirm(`确定启用角色“${template.roleName}”吗？`, '提示', {
    customClass: 'admin-confirm',
    confirmButtonText: '启用',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    const res = await enableRoleTemplate(template.id)
    if (res.success) {
      ElMessage.success('角色模板已启用')
      fetchTemplateList()
      return
    }
    ElMessage.error(res.message || '启用角色模板失败')
  }).catch(() => {})
}

function disableTemplateHandler(template) {
  ElMessageBox.confirm(`确定停用角色“${template.roleName}”吗？`, '提示', {
    customClass: 'admin-confirm',
    confirmButtonText: '停用',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    const res = await disableRoleTemplate(template.id)
    if (res.success) {
      ElMessage.success('角色模板已停用')
      fetchTemplateList()
      return
    }
    ElMessage.error(res.message || '停用角色模板失败')
  }).catch(() => {})
}

function deleteTemplateHandler(template) {
  ElMessageBox.confirm(`确定删除角色“${template.roleName}”吗？删除后前台将不可继续新建此角色会话。`, '提示', {
    customClass: 'admin-confirm',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    const res = await deleteRoleTemplate(template.id)
    if (res.success) {
      ElMessage.success('角色模板删除成功')
      fetchTemplateList()
      return
    }
    ElMessage.error(res.message || '删除角色模板失败')
  }).catch(() => {})
}

function buildSubmitPayload() {
  return {
    roleKey: templateForm.roleKey.trim(),
    roleName: templateForm.roleName.trim(),
    roleDesc: templateForm.roleDesc.trim() || null,
    roleCategory: templateForm.roleCategory.trim() || null,
    avatar: templateForm.avatar.trim() || null,
    promptTemplate: templateForm.promptTemplate.trim(),
    openingMessage: templateForm.openingMessage.trim() || null,
    variableSchemaJson: templateForm.variableSchemaJson.trim() || null,
    defaultModel: templateForm.defaultModel.trim() || null,
    temperature: Number.isFinite(Number(templateForm.temperature)) ? Number(templateForm.temperature) : 0.7,
    sortNo: Number(templateForm.sortNo || 0),
    status: Number(templateForm.status ?? 1),
    isSystem: Number(templateForm.isSystem ?? 1)
  }
}

function fillTemplateForm(template) {
  templateForm.roleKey = template?.roleKey || ''
  templateForm.roleName = template?.roleName || ''
  templateForm.roleDesc = template?.roleDesc || ''
  templateForm.roleCategory = template?.roleCategory || ''
  templateForm.avatar = template?.avatar || ''
  templateForm.promptTemplate = template?.promptTemplate || ''
  templateForm.openingMessage = template?.openingMessage || ''
  templateForm.variableSchemaJson = formatJsonForEditor(template?.variableSchemaJson)
  templateForm.defaultModel = template?.defaultModel || 'deepseek-chat'
  templateForm.temperature = Number(template?.temperature ?? 0.7)
  templateForm.sortNo = Number(template?.sortNo ?? 0)
  templateForm.status = Number(template?.status ?? 1)
  templateForm.isSystem = Number(template?.isSystem ?? 1)
}

function resetTemplateForm() {
  fillTemplateForm(null)
}

function getPreview(value, limit = 80) {
  const normalized = (value || '').replace(/\s+/g, ' ').trim()
  if (!normalized) {
    return '暂无配置'
  }
  return normalized.length > limit ? `${normalized.slice(0, limit)}...` : normalized
}

function getSchemaPreview(value) {
  if (!value) {
    return '无变量配置'
  }

  try {
    const schema = JSON.parse(value)
    if (Array.isArray(schema)) {
      return schema.map(item => item?.label || item?.key).filter(Boolean).join(' / ') || '无变量配置'
    }
  } catch (error) {
    console.warn('变量配置解析失败:', error)
  }

  return getPreview(value, 60)
}

function formatJsonForEditor(value) {
  if (!value) {
    return ''
  }
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch (error) {
    return value
  }
}

function isValidJson(value) {
  try {
    JSON.parse(value)
    return true
  } catch (error) {
    return false
  }
}

function displayTemperature(value) {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue.toFixed(2) : '0.70'
}

onMounted(() => {
  fetchTemplateList()
})
</script>

<style scoped>
.role-template-management {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.management-header,
.header-actions,
.action-buttons,
.stats-row,
.action-buttons-cell,
.pagination-controls,
.page-buttons,
.switch-row,
.role-title-row {
  display: flex;
  gap: 12px;
}

.management-header {
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
}

.header-info h1 {
  margin: 0 0 6px;
  color: var(--admin-text);
  font-size: 24px;
}

.header-info p {
  margin: 0;
  color: var(--admin-muted);
}

.header-actions {
  align-items: center;
  flex-wrap: wrap;
}

.search-input,
.text-filter,
.page-size-select,
.form-group input,
.form-group select,
.form-group textarea {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.05);
  color: var(--admin-text);
}

.page-size-select option,
.form-group select option {
  background: #0f172a;
}

.search-input {
  display: flex;
  align-items: center;
  min-width: 240px;
  padding: 0 12px;
  border-radius: var(--admin-radius-card);
}

.search-input svg {
  color: rgba(255, 255, 255, 0.36);
}

.search-input input,
.text-filter {
  outline: none;
}

.search-input input {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--admin-text);
  padding: 11px 8px;
}

.text-filter,
.page-size-select,
.form-group input,
.form-group select,
.form-group textarea {
  border-radius: var(--admin-radius-card);
  padding: 11px 12px;
}

.text-filter {
  min-width: 160px;
}

.page-size-select,
.form-group select {
  min-width: 120px;
}

.btn-primary,
.btn-secondary,
.btn-accent,
.action-btn,
.page-btn {
  border: none;
  border-radius: var(--admin-radius-card);
  cursor: pointer;
  font-weight: 600;
}

.btn-primary,
.btn-accent {
  color: var(--admin-text);
}

.btn-primary {
  padding: 10px 18px;
  background: linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%);
}

.btn-secondary {
  padding: 10px 18px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--admin-text);
}

.btn-accent {
  padding: 10px 18px;
  background: linear-gradient(135deg, #14b8a6 0%, #2dd4bf 100%);
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.stat-card,
.table-container,
.pagination-container {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.03);
}

.stat-card {
  display: grid;
  gap: 8px;
  padding: 18px 20px;
  border-radius: var(--admin-radius-card);
}

.stat-value {
  color: var(--admin-text);
  font-size: 28px;
  font-weight: 700;
}

.stat-label {
  color: var(--admin-muted);
  font-size: 13px;
}

.table-container {
  border-radius: var(--admin-radius-card);
  overflow: hidden;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th,
.data-table td {
  padding: 16px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  text-align: left;
  vertical-align: top;
}

.data-table th {
  color: var(--admin-muted);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.data-table td {
  color: var(--admin-text);
  font-size: 14px;
}

.data-table tbody tr:hover {
  background: rgba(45, 212, 191, 0.06);
}

.role-main,
.meta-stack {
  display: grid;
  gap: 6px;
}

.role-title-row {
  align-items: center;
  flex-wrap: wrap;
}

.role-name {
  color: var(--admin-text);
  font-weight: 700;
  font-size: 15px;
}

.role-key {
  color: #7dd3fc;
  font-size: 12px;
  letter-spacing: 0.04em;
}

.role-desc,
.prompt-preview,
.schema-preview {
  color: var(--admin-muted);
  line-height: 1.6;
}

.system-tag {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: var(--admin-radius-control);
  font-size: 12px;
  font-weight: 700;
}

.system-tag {
  background: rgba(255, 255, 255, 0.08);
  color: var(--admin-muted);
}

.system-tag.active {
  background: rgba(14, 165, 233, 0.16);
  color: #7dd3fc;
}

.status-badge.is-enabled {
  background: rgba(34, 197, 94, 0.16);
  color: #86efac;
}

.status-badge.is-disabled {
  background: rgba(245, 158, 11, 0.16);
  color: #fcd34d;
}

.action-buttons-cell {
  flex-wrap: wrap;
}

.action-btn {
  min-height: 34px;
  padding: 0 12px;
}

.action-btn.edit {
  background: rgba(59, 130, 246, 0.12);
  color: #93c5fd;
}

.action-btn.enable {
  background: rgba(34, 197, 94, 0.14);
  color: #86efac;
}

.action-btn.disable {
  background: rgba(245, 158, 11, 0.14);
  color: #fcd34d;
}

.action-btn.delete {
  background: rgba(239, 68, 68, 0.14);
  color: #fca5a5;
}

.empty-cell {
  text-align: center !important;
  color: rgba(255, 255, 255, 0.48) !important;
}

.pagination-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 20px;
  border-radius: var(--admin-radius-card);
}

.pagination-info,
.page-info {
  color: var(--admin-muted);
  font-size: 13px;
}

.page-btn {
  min-height: 34px;
  padding: 0 12px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--admin-text);
}

.page-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.modal-body {
  max-height: calc(86vh - 140px);
  overflow-y: auto;
  padding: 20px;
}

.form-notice {
  display: grid;
  gap: 6px;
  margin-bottom: 18px;
  padding: 14px 16px;
  border: 1px solid rgba(45, 212, 191, 0.18);
  background: rgba(45, 212, 191, 0.06);
  border-radius: var(--admin-radius-card);
}

.form-notice strong {
  color: var(--admin-text);
  font-size: 14px;
}

.form-notice p {
  margin: 0;
  color: var(--admin-text);
  font-size: 12px;
  line-height: 1.6;
}

.form-notice span {
  color: #99f6e4;
  font-weight: 700;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.form-group {
  display: grid;
  gap: 8px;
}

.form-group--full {
  grid-column: 1 / -1;
}

.form-group label {
  color: var(--admin-text);
  font-size: 13px;
  font-weight: 600;
}

.label-required {
  color: #fda4af;
}

.label-soft {
  color: var(--admin-muted);
  font-size: 12px;
  font-weight: 500;
}

.form-group textarea {
  min-height: 120px;
  resize: vertical;
}

.switch-row {
  flex-wrap: wrap;
}

.switch-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: var(--admin-radius-card);
  background: rgba(255, 255, 255, 0.04);
  color: var(--admin-text);
}

.modal-footer {
  justify-content: flex-end;
  gap: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

@media (max-width: 1100px) {
  .stats-row,
  .form-grid {
    grid-template-columns: 1fr;
  }

  .pagination-container,
  .header-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .search-input,
  .text-filter,
  .action-buttons {
    width: 100%;
  }
}

</style>
