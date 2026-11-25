<template>
  <div class="subject-management">
    <header class="management-header">
      <div class="header-info">
        <h1>题目管理</h1>
        <p>管理题库题目、选项和答案解析</p>
      </div>
      <button class="btn-accent" @click="showAddProblemDialog = true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"></line>
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
        添加题目
      </button>
    </header>

    <div class="header-actions admin-filters">
      <div class="admin-field">
        <label for="admin-filter-1">题目名称</label>
        <div class="search-input">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input id="admin-filter-1" v-model="searchForm.subjectName" placeholder="搜索题目名称..." @keyup.enter="handleSearch" />
        </div>
      </div>
      <div class="admin-field">
        <label for="admin-filter-2">难度</label>
        <AdminSelect id="admin-filter-2" v-model="searchForm.subjectDifficult" aria-label="筛选难度" @change="handleSearch">
          <el-option v-for="option in difficultyOptions" :key="option.value" :label="option.label" :value="option.value" />
        </AdminSelect>
      </div>
      <div class="admin-field">
        <label for="admin-filter-3">题型</label>
        <AdminSelect id="admin-filter-3" v-model="searchForm.subjectType" aria-label="筛选题型" @change="handleSearch">
          <el-option v-for="option in typeOptions" :key="option.value" :label="option.label" :value="option.value" />
        </AdminSelect>
      </div>
      <div class="action-buttons">
        <button class="btn-secondary" @click="resetSearch">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
            <path d="M3 3v5h5"></path>
          </svg>
          重置
        </button>
        <button class="btn-secondary" @click="handleSearch">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          搜索
        </button>
      </div>
    </div>

    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon total">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
        </div>
        <div class="stat-content">
          <span class="stat-value">{{ pagination.total }}</span>
          <span class="stat-label">总题目数</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon easy">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
            <line x1="9" y1="9" x2="9.01" y2="9"></line>
            <line x1="15" y1="9" x2="15.01" y2="9"></line>
          </svg>
        </div>
        <div class="stat-content">
          <span class="stat-value">{{ easyCount }}</span>
          <span class="stat-label">简单题</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon medium">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="8" y1="15" x2="16" y2="15"></line>
            <line x1="9" y1="9" x2="9.01" y2="9"></line>
            <line x1="15" y1="9" x2="15.01" y2="9"></line>
          </svg>
        </div>
        <div class="stat-content">
          <span class="stat-value">{{ mediumCount }}</span>
          <span class="stat-label">中等题</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon hard">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M16 16s-1.5-2-4-2-4 2-4 2"></path>
            <line x1="9" y1="9" x2="9.01" y2="9"></line>
            <line x1="15" y1="9" x2="15.01" y2="9"></line>
          </svg>
        </div>
        <div class="stat-content">
          <span class="stat-value">{{ hardCount }}</span>
          <span class="stat-label">困难题</span>
        </div>
      </div>
    </div>

    <div class="table-container" tabindex="0" role="region" aria-label="题目列表" v-loading="loading">
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col">题目信息</th>
              <th scope="col">难度</th>
              <th scope="col">类型</th>
              <th scope="col">出题人</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="subject in listError ? [] : subjects" :key="subject.id" @dblclick="viewSubjectDetail(subject)">
              <td class="subject-cell">
                <div class="subject-icon" :style="{ background: getDifficultyColor(subject.subjectDifficult) }">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                  </svg>
                </div>
                <div class="subject-info">
                  <button type="button" class="subject-name subject-link" @click="viewSubjectDetail(subject)">{{ subject.subjectName }}</button>
                  <span class="subject-score">{{ subject.subjectScore || 10 }} 分</span>
                  <span class="entity-id">#{{ subject.id }}</span>
                </div>
              </td>
              <td class="difficulty-cell">
                <span class="difficulty-badge" :class="getDifficultyClass(subject.subjectDifficult)">
                  {{ getDifficultyLabel(subject.subjectDifficult) }}
                </span>
              </td>
              <td class="type-cell">
                <span class="type-badge">
                  {{ getSubjectTypeLabel(subject.subjectType) }}
                </span>
              </td>
              <td class="creator-cell">
                <span class="creator-name">{{ subject.settleName || '系统' }}</span>
              </td>
              <td class="action-cell">
                <div class="action-buttons-cell">
                  <button class="action-btn view" @click="viewSubjectDetail(subject)" title="查看">查看</button>
                  <button class="action-btn edit" @click="editProblem(subject)" title="编辑">编辑</button>
                  <button class="action-btn delete" @click="deleteProblem(subject)" title="删除">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && (listError || subjects.length === 0)">
              <td colspan="5" class="empty-cell">
                <div v-if="listError" class="admin-list-error" role="alert">{{ listError }} <button class="btn-secondary" @click="fetchSubjects">重试</button></div>
                <span v-else>{{ searchForm.subjectName || searchForm.subjectDifficult || searchForm.subjectType ? '没有符合筛选条件的题目。' : '暂无题目。' }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="pagination-container" v-if="!listError && subjects.length > 0">
      <div class="pagination-info">
        显示 {{ (pagination.pageNo - 1) * pagination.pageSize + 1 }} - 
        {{ Math.min(pagination.pageNo * pagination.pageSize, pagination.total) }} 条，
        共 {{ pagination.total }} 条
      </div>
      <div class="pagination-controls">
        <AdminSelect v-model="pagination.pageSize" @change="handleSizeChange" class="page-size-select" aria-label="每页条数">
          <el-option :value="10" label="10条/页" />
          <el-option :value="20" label="20条/页" />
          <el-option :value="50" label="50条/页" />
          <el-option :value="100" label="100条/页" />
        </AdminSelect>
        <div class="page-buttons">
          <button class="page-btn" @click="handleCurrentChange(1)" :disabled="pagination.pageNo === 1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="11 17 6 12 11 7"></polyline>
              <polyline points="18 17 13 12 18 7"></polyline>
            </svg>
          </button>
          <button class="page-btn" @click="handleCurrentChange(pagination.pageNo - 1)" :disabled="pagination.pageNo === 1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <span class="page-info">{{ pagination.pageNo }} / {{ totalPages }}</span>
          <button class="page-btn" @click="handleCurrentChange(pagination.pageNo + 1)" :disabled="pagination.pageNo >= totalPages">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
          <button class="page-btn" @click="handleCurrentChange(totalPages)" :disabled="pagination.pageNo >= totalPages">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="13 17 18 12 13 7"></polyline>
              <polyline points="6 17 11 12 6 7"></polyline>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <el-dialog v-model="showAddProblemDialog" :title="editingProblem ? '编辑题目' : '添加题目'" class="admin-dialog" width="860px" align-center destroy-on-close>
      <div class="modal-body">
        <h3 class="form-section">题干</h3>
        <div class="form-row">
          <div class="form-group">
            <label for="admin-field-subjectmanagement-4">题目名称</label>
            <input id="admin-field-subjectmanagement-4" v-model="addProblemForm.subjectName" placeholder="请输入题目名称" />
          </div>
          <div class="form-group">
            <label for="admin-field-subjectmanagement-5">出题人名</label>
            <input id="admin-field-subjectmanagement-5" v-model="addProblemForm.settleName" placeholder="请输入出题人名" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>题目难度</label>
            <div class="select-wrapper">
              <AdminSelect v-model="addProblemForm.subjectDifficult" aria-label="难度">
                <el-option :value="1" label="简单" />
                <el-option :value="2" label="中等" />
                <el-option :value="3" label="困难" />
              </AdminSelect>
            </div>
          </div>
          <div class="form-group">
            <label>题目类型</label>
            <div class="select-wrapper">
              <AdminSelect v-model="addProblemForm.subjectType" @change="handleSubjectTypeChange" aria-label="题型">
                <el-option :value="1" label="单选" />
                <el-option :value="2" label="多选" />
                <el-option :value="3" label="判断" />
                <el-option :value="4" label="简答" />
              </AdminSelect>
            </div>
          </div>
          <div class="form-group small">
            <label for="admin-field-subjectmanagement-6">题目分数</label>
            <input id="admin-field-subjectmanagement-6" type="number" v-model="addProblemForm.subjectScore" :min="1" :max="100" />
          </div>
        </div>
        <h3 class="form-section">分类与标签</h3>
        <div class="form-row">
          <div class="form-group">
            <label for="admin-field-subjectmanagement-7">分类</label>
            <AdminSelect id="admin-field-subjectmanagement-7" v-model="addProblemForm.categoryIds" aria-label="分类" placeholder="请选择分类（必选）" multiple filterable>
              <el-option v-for="category in categories" :key="category.id" :label="category.categoryName" :value="category.id" />
            </AdminSelect>
          </div>
          <div class="form-group">
            <label for="admin-field-subjectmanagement-8">标签</label>
            <AdminSelect id="admin-field-subjectmanagement-8" v-model="addProblemForm.labelIds" aria-label="标签" placeholder="请选择标签（必选）" multiple filterable>
              <el-option v-for="label in labels" :key="label.id" :label="label.labelName" :value="label.id" />
            </AdminSelect>
          </div>
        </div>
        <h3 class="form-section">答案与解析</h3>
        <div class="form-group">
          <label for="admin-field-subjectmanagement-9">题目解析</label>
          <textarea id="admin-field-subjectmanagement-9" v-model="addProblemForm.subjectParse" placeholder="请输入题目解析" rows="3"></textarea>
        </div>
        <div class="form-group" v-if="addProblemForm.subjectType === 4">
          <label for="admin-field-subjectmanagement-10">题目答案</label>
          <textarea id="admin-field-subjectmanagement-10" v-model="addProblemForm.subjectAnswer" placeholder="请输入简答题答案" rows="3"></textarea>
        </div>
        <div class="form-group" v-if="[1, 2, 3].includes(addProblemForm.subjectType)">
          <label>选项设置</label>
          <div class="options-list">
            <div class="option-item" v-for="(option, index) in addProblemForm.optionList" :key="index">
              <div class="option-header">
                <span class="option-label">{{ getOptionLabel(option.optionType) }}</span>
                <label class="correct-toggle">
                  <input type="checkbox" v-model="option.isCorrect" :true-value="1" :false-value="0" />
                  <span class="toggle-slider"></span>
                  <span class="toggle-label">正确答案</span>
                </label>
                <button class="remove-option-btn" @click="removeOption(index)">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
              <input v-model="option.optionContent" placeholder="请输入选项内容" />
            </div>
            <button class="add-option-btn" @click="addOption">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              添加选项
            </button>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-secondary" @click="handleCancel">取消</button>
        <button class="btn-primary" @click="saveProblem">保存</button>
      </div>
    </el-dialog>

    <el-dialog v-model="showDetailDialog" title="题目详情" class="admin-dialog" width="860px" align-center destroy-on-close>
      <div class="modal-body" v-if="subjectDetail">
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">题目ID</span>
            <span class="detail-value">#{{ subjectDetail.id }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">出题人</span>
            <span class="detail-value">{{ subjectDetail.settleName || '系统' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">难度</span>
            <span class="detail-value" :class="getDifficultyClass(subjectDetail.subjectDifficult)">
              {{ getDifficultyLabel(subjectDetail.subjectDifficult) }}
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">类型</span>
            <span class="detail-value">{{ getSubjectTypeLabel(subjectDetail.subjectType) }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">分数</span>
            <span class="detail-value">{{ subjectDetail.subjectScore }} 分</span>
          </div>
        </div>
        <div class="detail-section">
          <h4>题目名称</h4>
          <p>{{ subjectDetail.subjectName }}</p>
        </div>
        <div class="detail-section" v-if="subjectDetail.subjectParse">
          <h4>题目解析</h4>
          <p>{{ subjectDetail.subjectParse }}</p>
        </div>
        <div class="detail-section" v-if="subjectDetail.subjectType === 4 && subjectDetail.subjectAnswer">
          <h4>参考答案</h4>
          <p>{{ subjectDetail.subjectAnswer }}</p>
        </div>
        <div class="detail-section" v-if="[1, 2, 3].includes(subjectDetail.subjectType) && subjectDetail.optionList?.length">
          <h4>选项列表</h4>
          <div class="options-preview">
            <div
              class="option-preview-item"
              v-for="(option, index) in subjectDetail.optionList"
              :key="index"
              :class="{ correct: option.isCorrect === 1 }"
            >
              <span class="option-letter">{{ getOptionLabel(option.optionType) }}</span>
              <span class="option-text">{{ option.optionContent }}</span>
              <span class="correct-badge" v-if="option.isCorrect === 1">正确</span>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-primary" @click="showDetailDialog = false">关闭</button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import AdminSelect from './AdminSelect.vue'
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getSubjects, addSubject, getSubjectInfo, updateSubject, deleteSubject } from '@/api/modules/question/subject.js'
import { getCategoryList } from '@/api/modules/question/category.js'
import { getLabelList } from '@/api/modules/question/label.js'
import { normalizePageSize } from '@/utils/pagination'

const loading = ref(false)
const listError = ref('')
const subjects = ref([])
const categories = ref([])
const labels = ref([])


const difficultyOptions = [
  { label: '全部', value: '' },
  { label: '简单', value: 1 },
  { label: '中等', value: 2 },
  { label: '困难', value: 3 }
]

const typeOptions = [
  { label: '全部', value: '' },
  { label: '单选题', value: 1 },
  { label: '多选题', value: 2 },
  { label: '判断题', value: 3 },
  { label: '简答题', value: 4 }
]

const optionTypes = [
  { label: 'A', value: 1 },
  { label: 'B', value: 2 },
  { label: 'C', value: 3 },
  { label: 'D', value: 4 },
  { label: 'E', value: 5 },
  { label: 'F', value: 6 },
  { label: 'G', value: 7 },
  { label: 'H', value: 8 }
]

const pagination = reactive({
  pageNo: 1,
  pageSize: 10,
  total: 0
})

const searchForm = reactive({
  subjectName: '',
  subjectDifficult: '',
  subjectType: ''
})

const showAddProblemDialog = ref(false)
const showDetailDialog = ref(false)
const editingProblem = ref(null)
const subjectDetail = ref(null)

const addProblemForm = reactive({
  subjectName: '',
  subjectDifficult: 1,
  settleName: '',
  subjectType: 1,
  subjectScore: 10,
  subjectParse: '',
  subjectAnswer: '',
  categoryIds: [],
  labelIds: [],
  optionList: []
})

const easyCount = computed(() => subjects.value.filter(s => s.subjectDifficult === 1).length)
const mediumCount = computed(() => subjects.value.filter(s => s.subjectDifficult === 2).length)
const hardCount = computed(() => subjects.value.filter(s => s.subjectDifficult === 3).length)
const totalPages = computed(() => Math.ceil(pagination.total / pagination.pageSize) || 1)

const getDifficultyColor = (difficulty) => {
  const colors = {
    1: 'linear-gradient(135deg, #22c55e 0%, #4ade80 100%)',
    2: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
    3: 'linear-gradient(135deg, #ef4444 0%, #f87171 100%)'
  }
  return colors[difficulty] || colors[1]
}

const getDifficultyClass = (difficulty) => {
  const classes = { 1: 'easy', 2: 'medium', 3: 'hard' }
  return classes[difficulty] || 'easy'
}

const getDifficultyLabel = (difficulty) => {
  const labels = { 1: '简单', 2: '中等', 3: '困难' }
  return labels[difficulty] || '未知'
}

const getSubjectTypeLabel = (type) => {
  const labels = { 1: '单选题', 2: '多选题', 3: '判断题', 4: '简答题' }
  return labels[type] || '未知'
}

const getOptionLabel = (type) => {
  const option = optionTypes.find(o => o.value === type)
  return option ? option.label : '?'
}

const fetchSubjects = async () => {
  loading.value = true
  listError.value = ''
  try {
    const params = {
      pageNum: pagination.pageNo,
      pageSize: pagination.pageSize,
      ...searchForm
    }

    Object.keys(params).forEach(key => {
      if (params[key] === undefined || params[key] === '' || params[key] === null) {
        delete params[key]
      }
    })

    const res = await getSubjects(params)
    if (res.code === 200) {
      subjects.value = res.data.result
      pagination.total = res.data.total
      pagination.pageNo = res.data.pageNo
      pagination.pageSize = res.data.pageSize
    } else {
      listError.value = res.message || '获取题目列表失败'
    }
  } catch (err) {
    listError.value = '获取题目列表失败: ' + err.message
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.pageNo = 1
  fetchSubjects()
}

const resetSearch = () => {
  Object.assign(searchForm, {
    subjectName: '',
    subjectDifficult: '',
    subjectType: ''
  })
  pagination.pageNo = 1
  fetchSubjects()
}

const handleSizeChange = (val) => {
  pagination.pageSize = normalizePageSize(val, pagination.pageSize)
  pagination.pageNo = 1
  fetchSubjects()
}

const handleCurrentChange = (val) => {
  if (val >= 1 && val <= totalPages.value) {
    pagination.pageNo = val
    fetchSubjects()
  }
}

const viewSubjectDetail = async (row) => {
  try {
    const response = await getSubjectInfo(row.id)
    if (response.success) {
      subjectDetail.value = response.data
      if (subjectDetail.value.categoryIds && !Array.isArray(subjectDetail.value.categoryIds)) {
        subjectDetail.value.categoryIds = [subjectDetail.value.categoryIds]
      } else if (!subjectDetail.value.categoryIds) {
        subjectDetail.value.categoryIds = []
      }
      if (subjectDetail.value.labelIds && !Array.isArray(subjectDetail.value.labelIds)) {
        subjectDetail.value.labelIds = [subjectDetail.value.labelIds]
      } else if (!subjectDetail.value.labelIds) {
        subjectDetail.value.labelIds = []
      }
      showDetailDialog.value = true
    } else {
      ElMessage.error(response.message || '获取题目详情失败')
    }
  } catch (error) {
    console.error('获取题目详情失败:', error)
    ElMessage.error('获取题目详情失败')
  }
}

const editProblem = async (problem) => {
  try {
    const response = await getSubjectInfo(problem.id)
    if (response.success) {
      editingProblem.value = problem
      const detail = response.data
      Object.assign(addProblemForm, {
        id: detail.id,
        subjectName: detail.subjectName,
        subjectDifficult: detail.subjectDifficult,
        settleName: detail.settleName,
        subjectType: detail.subjectType,
        subjectScore: detail.subjectScore,
        subjectParse: detail.subjectParse,
        subjectAnswer: detail.subjectAnswer,
        categoryIds: Array.isArray(detail.categoryIds) ? detail.categoryIds : [],
        labelIds: Array.isArray(detail.labelIds) ? detail.labelIds : [],
        optionList: detail.optionList || []
      })
      showAddProblemDialog.value = true
    } else {
      ElMessage.error(response.message || '获取题目详情失败')
    }
  } catch (error) {
    console.error('获取题目详情失败:', error)
    ElMessage.error('获取题目详情失败')
  }
}

const deleteProblem = (problem) => {
  ElMessageBox.confirm(`确定要删除题目 "${problem.subjectName}" 吗？`, '提示', {
    customClass: 'admin-confirm',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await deleteSubject({ id: problem.id })
      if (res.success) {
        ElMessage.success('题目删除成功')
        fetchSubjects()
      } else {
        ElMessage.error(res.message || '删除题目失败')
      }
    } catch (error) {
      ElMessage.error('删除题目失败: ' + error.message)
    }
  }).catch(() => {})
}

const saveProblem = async () => {
  if (!addProblemForm.subjectName.trim()) {
    ElMessage.warning('请输入题目名称')
    return
  }
  if (!addProblemForm.categoryIds.length) {
    ElMessage.warning('请至少选择一个分类')
    return
  }
  if (!addProblemForm.labelIds.length) {
    ElMessage.warning('请至少选择一个标签')
    return
  }

  try {
    const requestData = {
      ...addProblemForm,
      categoryIds: addProblemForm.categoryIds || [],
      labelIds: addProblemForm.labelIds || []
    }

    if (editingProblem.value) {
      const response = await updateSubject(requestData)
      if (response.success) {
        ElMessage.success('题目信息已更新')
        showAddProblemDialog.value = false
        resetAddProblemForm()
        fetchSubjects()
      } else {
        ElMessage.error(response.message || '更新题目失败')
      }
    } else {
      const response = await addSubject(requestData)
      if (response.success) {
        ElMessage.success('题目添加成功')
        showAddProblemDialog.value = false
        resetAddProblemForm()
        fetchSubjects()
      } else {
        ElMessage.error(response.message || '题目添加失败')
      }
    }
  } catch (error) {
    console.error('保存题目失败:', error)
    ElMessage.error('保存题目失败')
  }
}

const handleCancel = () => {
  showAddProblemDialog.value = false
}

const handleSubjectTypeChange = () => {
  if ([1, 2, 3].includes(addProblemForm.subjectType)) {
    addProblemForm.optionList = []
  }
}

const addOption = () => {
  addProblemForm.optionList.push({
    optionType: addProblemForm.optionList.length + 1,
    optionContent: '',
    isCorrect: 0
  })
}

const removeOption = (index) => {
  addProblemForm.optionList.splice(index, 1)
}

const resetAddProblemForm = () => {
  Object.assign(addProblemForm, {
    subjectName: '',
    subjectDifficult: 1,
    settleName: '',
    subjectType: 1,
    subjectScore: 10,
    subjectParse: '',
    subjectAnswer: '',
    categoryIds: [],
    labelIds: [],
    optionList: []
  })
  editingProblem.value = null
}

const loadCategories = async () => {
  try {
    const response = await getCategoryList()
    if (response.success) {
      categories.value = response.data.result || response.data
    }
  } catch (error) {
    console.error('获取分类列表失败:', error)
  }
}

const loadLabels = async () => {
  try {
    const response = await getLabelList()
    if (response.success) {
      labels.value = response.data.result || response.data
    }
  } catch (error) {
    console.error('获取标签列表失败:', error)
  }
}

onMounted(() => {
  fetchSubjects()
  loadCategories()
  loadLabels()
})

defineExpose({
  resetAddProblemForm
})
</script>

<style scoped>
.subject-management {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.management-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  flex-wrap: wrap;
}

.header-info h1 {
  font-size: 24px;
  font-weight: 700;
  color: var(--admin-text);
  margin: 0 0 4px 0;
}

.header-info p {
  font-size: 14px;
  color: var(--admin-muted);
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.search-input {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: var(--admin-radius-card);
  transition: all 0.3s ease;
}

.search-input svg {
  color: var(--admin-muted);
  flex-shrink: 0;
}

.search-input input {
  background: transparent;
  border: none;
  outline: none;
  color: var(--admin-text);
  font-size: 14px;
  padding: 10px 0;
  width: 200px;
}

.search-input input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.btn-primary, .btn-secondary, .btn-accent {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  border-radius: var(--admin-radius-card);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
}

.btn-primary {
  background: linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%);
  color: var(--admin-text);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--admin-text);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--admin-text);
}

.btn-accent {
  background: linear-gradient(135deg, #22c55e 0%, #4ade80 100%);
  color: var(--admin-text);
}

.btn-accent:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.4);
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--admin-radius-card);
  transition: all 0.3s ease;
}

.stat-card:hover {
  background: rgba(255, 255, 255, 0.05);
  transform: translateY(-2px);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--admin-radius-card);
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon.total {
  background: rgba(139, 92, 246, 0.15);
  color: #a78bfa;
}

.stat-icon.easy {
  background: rgba(34, 197, 94, 0.15);
  color: #4ade80;
}

.stat-icon.medium {
  background: rgba(245, 158, 11, 0.15);
  color: #fbbf24;
}

.stat-icon.hard {
  background: rgba(239, 68, 68, 0.15);
  color: #f87171;
}

.stat-content {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--admin-text);
}

.stat-label {
  font-size: 13px;
  color: var(--admin-muted);
}

.table-container {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--admin-radius-card);
  overflow: hidden;
}

.table-wrapper {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th {
  padding: 16px 20px;
  text-align: left;
  font-size: 12px;
  font-weight: 600;
  color: var(--admin-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.data-table td {
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  vertical-align: middle;
}

.data-table tbody tr {
  transition: all 0.3s ease;
  cursor: pointer;
}

.data-table tbody tr:hover {
  background: rgba(139, 92, 246, 0.05);
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.subject-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.subject-icon {
  width: 40px;
  height: 40px;
  border-radius: var(--admin-radius-card);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--admin-text);
}

.subject-info {
  display: flex;
  flex-direction: column;
}

.subject-name {
  font-weight: 600;
  color: var(--admin-text);
  font-size: 14px;
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subject-score {
  font-size: 11px;
  color: var(--admin-muted);
}

.difficulty-badge {
  display: inline-flex;
  padding: 4px 12px;
  border-radius: var(--admin-radius-panel);
  font-size: 12px;
  font-weight: 600;
}

.difficulty-badge.easy {
  background: rgba(34, 197, 94, 0.15);
  color: #4ade80;
}

.difficulty-badge.medium {
  background: rgba(245, 158, 11, 0.15);
  color: #fbbf24;
}

.difficulty-badge.hard {
  background: rgba(239, 68, 68, 0.15);
  color: #f87171;
}

.type-badge {
  display: inline-flex;
  padding: 4px 12px;
  background: rgba(59, 130, 246, 0.15);
  border-radius: var(--admin-radius-control);
  font-size: 12px;
  color: #60a5fa;
}

.creator-name {
  font-size: 13px;
  color: var(--admin-text);
}

.action-buttons-cell {
  display: flex;
  gap: 8px;
}

.action-btn {
  width: 36px;
  height: 36px;
  border-radius: var(--admin-radius-control);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.action-btn.view {
  background: rgba(34, 197, 94, 0.1);
  color: #4ade80;
}

.action-btn.view:hover {
  background: rgba(34, 197, 94, 0.2);
  transform: scale(1.1);
}

.action-btn.edit {
  background: rgba(59, 130, 246, 0.1);
  color: #60a5fa;
}

.action-btn.edit:hover {
  background: rgba(59, 130, 246, 0.2);
  transform: scale(1.1);
}

.action-btn.delete {
  background: rgba(239, 68, 68, 0.1);
  color: #f87171;
}

.action-btn.delete:hover {
  background: rgba(239, 68, 68, 0.2);
  transform: scale(1.1);
}

.empty-cell {
  padding: 60px 20px !important;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  color: var(--admin-muted);
}

.empty-state svg {
  margin-bottom: 16px;
}

.empty-state h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--admin-muted);
  margin: 0 0 4px 0;
}

.empty-state p {
  font-size: 14px;
  margin: 0;
}

.pagination-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--admin-radius-card);
}

.pagination-info {
  font-size: 13px;
  color: var(--admin-muted);
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 16px;
}

.page-size-select {
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: var(--admin-radius-control);
  color: var(--admin-text);
  font-size: 13px;
  cursor: pointer;
  outline: none;
}

.page-size-select option {
  background: #1e293b;
}

.page-buttons {
  display: flex;
  align-items: center;
  gap: 4px;
}

.page-btn {
  min-width: 36px;
  height: 36px;
  border-radius: var(--admin-radius-control);
  border: none;
  background: rgba(255, 255, 255, 0.05);
  color: var(--admin-muted);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.page-btn:hover:not(:disabled) {
  background: rgba(139, 92, 246, 0.2);
  color: var(--admin-text);
}

.page-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.page-info {
  padding: 0 12px;
  font-size: 13px;
  color: var(--admin-muted);
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.form-row:last-child {
  margin-bottom: 0;
}

.form-group {
  margin-bottom: 20px;
}

.form-group.small {
  max-width: 120px;
}

.form-group label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--admin-text);
  margin-bottom: 8px;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: var(--admin-radius-card);
  color: var(--admin-text);
  font-size: 14px;
  outline: none;
  transition: all 0.3s ease;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  border-color: rgba(139, 92, 246, 0.5);
  background: rgba(139, 92, 246, 0.05);
}

.form-group input::placeholder,
.form-group textarea::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
}

.select-wrapper {
  position: relative;
}

.select-wrapper::after {
  content: '';
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  width: 0;
  height: 0;
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-top: 5px solid var(--admin-muted);
  pointer-events: none;
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.option-item {
  padding: 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--admin-radius-card);
}

.option-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.option-label {
  font-weight: 600;
  color: #a78bfa;
  font-size: 14px;
}

.correct-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  margin-left: auto;
}

.correct-toggle input {
  display: none;
}

.toggle-slider {
  width: 36px;
  height: 20px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: var(--admin-radius-card);
  position: relative;
  transition: all 0.3s ease;
}

.toggle-slider::after {
  content: '';
  position: absolute;
  width: 16px;
  height: 16px;
  background: var(--admin-text);
  border-radius: 50%;
  top: 2px;
  left: 2px;
  transition: all 0.3s ease;
}

.correct-toggle input:checked + .toggle-slider {
  background: rgba(34, 197, 94, 0.5);
}

.correct-toggle input:checked + .toggle-slider::after {
  transform: translateX(16px);
}

.toggle-label {
  font-size: 12px;
  color: var(--admin-muted);
}

.remove-option-btn {
  width: 28px;
  height: 28px;
  border-radius: var(--admin-radius-control);
  border: none;
  background: rgba(239, 68, 68, 0.1);
  color: #f87171;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.remove-option-btn:hover {
  background: rgba(239, 68, 68, 0.2);
}

.option-item input {
  width: 100%;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: var(--admin-radius-control);
  color: var(--admin-text);
  font-size: 14px;
  outline: none;
}

.option-item input:focus {
  border-color: rgba(139, 92, 246, 0.5);
}

.add-option-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  background: rgba(139, 92, 246, 0.1);
  border: 1px dashed rgba(139, 92, 246, 0.3);
  border-radius: var(--admin-radius-card);
  color: #a78bfa;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.add-option-btn:hover {
  background: rgba(139, 92, 246, 0.15);
  border-color: rgba(139, 92, 246, 0.5);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  flex-shrink: 0;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-label {
  font-size: 12px;
  color: var(--admin-muted);
}

.detail-value {
  font-size: 14px;
  color: var(--admin-text);
  font-weight: 500;
}

.detail-value.easy {
  color: #4ade80;
}

.detail-value.medium {
  color: #fbbf24;
}

.detail-value.hard {
  color: #f87171;
}

.detail-section {
  margin-bottom: 20px;
}

.detail-section h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--admin-text);
  margin: 0 0 8px 0;
}

.detail-section p {
  font-size: 14px;
  color: var(--admin-text);
  line-height: 1.6;
  margin: 0;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: var(--admin-radius-card);
}

.options-preview {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.option-preview-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: var(--admin-radius-card);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.option-preview-item.correct {
  background: rgba(34, 197, 94, 0.1);
  border-color: rgba(34, 197, 94, 0.2);
}

.option-letter {
  width: 28px;
  height: 28px;
  border-radius: var(--admin-radius-control);
  background: rgba(139, 92, 246, 0.15);
  color: #a78bfa;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 13px;
}

.option-preview-item.correct .option-letter {
  background: rgba(34, 197, 94, 0.2);
  color: #4ade80;
}

.option-text {
  flex: 1;
  font-size: 14px;
  color: var(--admin-text);
}

.correct-badge {
  padding: 4px 10px;
  background: rgba(34, 197, 94, 0.2);
  border-radius: var(--admin-radius-control);
  font-size: 12px;
  color: #4ade80;
  font-weight: 500;
}

@media (max-width: 768px) {
  .management-header {
    flex-direction: column;
  }
  
  .header-actions {
    width: 100%;
    flex-direction: column;
  }
  
  .search-input {
    width: 100%;
  }
  
  .search-input input {
    width: 100%;
  }
  
  .action-buttons {
    width: 100%;
    justify-content: flex-end;
  }
  
  .stats-row {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .pagination-container {
    flex-direction: column;
    gap: 16px;
  }
  
  .pagination-controls {
    width: 100%;
    justify-content: space-between;
  }
  
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .detail-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

</style>
