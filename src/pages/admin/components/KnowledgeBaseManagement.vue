<template>
  <div class="knowledge-management">
    <header class="management-header">
      <div class="header-info">
        <h1>知识库管理</h1>
        <p>维护知识库、目录和文档，查看构建状态并调试检索。</p>
      </div>
      <button class="btn-primary" @click="openBaseDialog()">新增知识库</button>
    </header>

    <div class="knowledge-workspace">
      <button class="btn-secondary location-toggle" :aria-expanded="locationOpen" aria-controls="knowledge-location" @click="locationOpen = !locationOpen">
        选择知识库和目录
      </button>
      <aside id="knowledge-location" class="knowledge-location" :class="{ 'is-open': locationOpen }" aria-label="知识库和目录">
        <section class="panel location-panel">
          <div class="location-heading">
            <h2>知识库</h2>
            <span>{{ basePagination.total }} 个</span>
          </div>
          <form class="base-search" @submit.prevent="searchKnowledgeBases">
            <div class="admin-field">
              <label for="admin-filter-1">名称或编码</label>
              <div class="search-input"><input id="admin-filter-1" v-model.trim="baseSearch.keyword" placeholder="查找知识库" /></div>
            </div>
            <button type="submit" class="btn-secondary">搜索</button>
          </form>
          <ul class="base-list" v-loading="baseLoading">
            <li v-for="base in knowledgeBases" :key="base.id">
              <button type="button" class="base-card" :aria-pressed="String(selectedBaseId) === String(base.id)" @click="selectKnowledgeBase(base)">
                <span class="base-card__head">
                  <strong>{{ base.baseName }}</strong>
                  <span class="status-pill" :class="Number(base.status) === 1 ? 'is-enabled' : 'is-disabled'">{{ Number(base.status) === 1 ? '启用' : '停用' }}</span>
                </span>
                <span class="base-code">{{ base.baseCode }}</span>
              </button>
            </li>
            <li v-if="!baseLoading && baseError" class="load-error" role="alert">
              {{ baseError }} <button class="btn-secondary" @click="fetchKnowledgeBases">重试</button>
            </li>
            <li v-else-if="!baseLoading && knowledgeBases.length === 0" class="empty-state">
              {{ baseSearch.keyword ? '没有匹配的知识库。' : '暂无知识库，可以先新增一个。' }}
            </li>
          </ul>
          <div v-if="basePagination.total > basePagination.pageSize" class="base-pagination">
            <button class="btn-secondary" :disabled="baseLoading || basePagination.pageNum === 1" @click="changeBasePage(-1)">上一页</button>
            <button class="btn-secondary" :disabled="baseLoading || basePagination.pageNum * basePagination.pageSize >= basePagination.total" @click="changeBasePage(1)">下一页</button>
          </div>
        </section>

        <section class="panel location-panel">
          <div class="location-heading">
            <h2>目录</h2>
            <button class="btn-secondary" :disabled="!selectedBase" @click="openCatalogDialog()">新增目录</button>
          </div>
          <div v-loading="catalogLoading">
            <p v-if="!selectedBase" class="empty-state">选择知识库后可查看目录。</p>
            <template v-else>
              <button type="button" class="btn-secondary root-directory" :aria-pressed="selectedCatalogId === '0'" @click="selectCatalog(null)">全部文档</button>
              <div v-if="catalogError" class="load-error" role="alert">{{ catalogError }} <button class="btn-secondary" @click="fetchCatalogTree">重试</button></div>
              <p v-else-if="!catalogLoading && catalogTree.length === 0" class="empty-state">暂无目录，可以新增根目录。</p>
              <div v-else class="catalog-tree__list">
                <CatalogNode v-for="node in catalogTree" :key="node.id" :node="node" :selected-catalog-id="selectedCatalogId" @select="selectCatalog" @edit="openCatalogDialog" />
              </div>
            </template>
          </div>
        </section>
      </aside>

      <div class="knowledge-main panel">
        <div class="context-bar">
          <div class="context-title">
            <h2>{{ selectedBase?.baseName || '未选择知识库' }}</h2>
            <p v-if="selectedBase">{{ selectedCatalogPath }}</p>
          </div>
          <button class="btn-secondary" :disabled="!selectedBase" @click="showBaseConfig = true">库配置</button>
        </div>

        <nav class="knowledge-tabs" aria-label="知识库工作区">
          <button type="button" :aria-pressed="activePane === 'documents'" @click="activePane = 'documents'">知识文档</button>
          <button type="button" :aria-pressed="activePane === 'debug'" @click="activePane = 'debug'">向量检索调试</button>
        </nav>
        <section v-if="activePane === 'documents'" class="knowledge-section" aria-label="知识文档">
          <div class="toolbar">
            <div class="admin-field document-search">
              <label for="admin-filter-2">文档</label>
              <div class="search-input">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input id="admin-filter-2"
                  v-model.trim="documentSearch.keyword"
                  placeholder="搜索标题、编码或文件名..."
                  :disabled="!selectedBase"
                  @keyup.enter="searchDocuments"
                />
              </div>
            </div>

            <div class="admin-field">
              <label for="admin-filter-3">解析状态</label>
              <AdminSelect id="admin-filter-3" v-model="documentSearch.parseStatus" class="toolbar-select" :disabled="!selectedBase" @change="searchDocuments" aria-label="解析状态">
                <el-option value="" label="全部解析状态" />
                <el-option :value="0" label="待处理" />
                <el-option :value="1" label="处理中" />
                <el-option :value="2" label="成功" />
                <el-option :value="3" label="失败" />
              </AdminSelect>
            </div>

            <div class="admin-field">
              <label for="admin-filter-4">向量状态</label>
              <AdminSelect id="admin-filter-4" v-model="documentSearch.vectorStatus" class="toolbar-select" :disabled="!selectedBase" @change="searchDocuments" aria-label="向量状态">
                <el-option value="" label="全部向量状态" />
                <el-option :value="0" label="待处理" />
                <el-option :value="1" label="处理中" />
                <el-option :value="2" label="成功" />
                <el-option :value="3" label="失败" />
              </AdminSelect>
            </div>

            <button class="btn-secondary" :disabled="!selectedBase" @click="searchDocuments">搜索</button>
            <button class="btn-secondary" :disabled="!selectedBase" @click="openTextDialog">新增文本</button>
            <button class="btn-primary" :disabled="!selectedBase" @click="triggerUpload">上传文件</button>
            <input ref="fileInputRef" type="file" class="hidden-file-input" @change="handleFileSelected" />
          </div>

          <div class="table-container" role="region" tabindex="0" aria-label="知识文档列表" v-loading="documentLoading">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">文档</th>
                  <th scope="col">版本</th>
                  <th scope="col">解析</th>
                  <th scope="col">向量</th>
                  <th>错误信息</th>
                  <th>更新时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="doc in documents" :key="doc.id">
                  <td>
                    <div class="doc-main">
                      <div class="doc-title-row">
                        <strong>{{ doc.title }}</strong>
                        <span class="source-tag">{{ formatSourceType(doc.sourceType) }}</span>
                      </div>
                      <span class="doc-code">#{{ doc.id }} · {{ doc.docCode }}</span>
                      <span class="doc-file" v-if="doc.fileName">{{ doc.fileName }}</span>
                    </div>
                  </td>
                  <td>
                    <div class="meta-stack">
                      <span>版本 {{ doc.versionNo ?? 0 }}</span>
                      <span>分片 {{ doc.chunkCount ?? 0 }}</span>
                      <span v-if="doc.lastTaskId">任务 #{{ doc.lastTaskId }}</span>
                    </div>
                  </td>
                  <td><span class="status-pill" :class="statusClass(doc.parseStatus)">{{ formatProcessStatus(doc.parseStatus) }}</span></td>
                  <td><span class="status-pill" :class="statusClass(doc.vectorStatus)">{{ formatProcessStatus(doc.vectorStatus) }}</span></td>
                  <td>
                    <span v-if="doc.lastErrorMessage" class="error-message" :title="doc.lastErrorMessage">{{ doc.lastErrorMessage }}</span>
                    <span v-else class="doc-code">—</span>
                  </td>
                  <td>
                    <div class="meta-stack">
                      <span>{{ formatAdminDateTime(doc.updateTime) || '—' }}</span>
                      <span>{{ formatAdminDateTime(doc.createdTime) || '—' }}</span>
                    </div>
                  </td>
                  <td>
                    <div class="action-buttons-cell">
                      <button class="action-btn edit" @click="openDocumentDetail(doc)">详情</button>
                      <button class="action-btn success" @click="rebuildDocumentHandler(doc)">重建</button>
                      <button class="action-btn danger" @click="deleteDocumentHandler(doc)">删除</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!documentLoading && documents.length === 0">
                  <td colspan="7" class="empty-cell">
                    <div v-if="documentError" class="load-error" role="alert">{{ documentError }} <button class="btn-secondary" @click="fetchDocuments">重试</button></div>
                    <span v-else>{{ documentEmptyMessage }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="documents.length > 0" class="pagination-container">
            <div class="pagination-info">
              当前筛选结果 {{ documentPagination.total }} 条，第 {{ documentPagination.pageNum }} / {{ totalDocumentPages }} 页
            </div>
            <div class="pagination-controls">
              <AdminSelect v-model="documentPagination.pageSize" class="toolbar-select" @change="handleDocumentPageSizeChange" aria-label="每页条数">
                <el-option :value="10" label="10条/页" />
                <el-option :value="20" label="20条/页" />
                <el-option :value="50" label="50条/页" />
              </AdminSelect>
              <div class="page-buttons">
                <button class="page-btn" :disabled="documentPagination.pageNum === 1" @click="changeDocumentPage(documentPagination.pageNum - 1)">上一页</button>
                <span class="page-info">{{ documentPagination.pageNum }} / {{ totalDocumentPages }}</span>
                <button class="page-btn" :disabled="documentPagination.pageNum >= totalDocumentPages" @click="changeDocumentPage(documentPagination.pageNum + 1)">下一页</button>
              </div>
            </div>
          </div>
        </section>

        <section v-else class="knowledge-section debug-section" aria-label="向量检索调试">
          <div class="panel-header">
            <div>
              <h3>向量检索调试</h3>
              <p>查询当前知识库，检查命中的文档与分片。</p>
            </div>
          </div>

          <div class="debug-toolbar">
            <div class="search-input">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input v-model.trim="debugQuery" aria-label="检索词" placeholder="输入查询词" :disabled="!selectedBase" @keyup.enter="runDebugSearch" />
            </div>
            <button class="btn-primary" :disabled="!selectedBase || !debugQuery.trim() || debugLoading" @click="runDebugSearch">开始检索</button>
          </div>

          <div class="debug-results" v-loading="debugLoading">
            <div v-if="debugError" class="load-error" role="alert">{{ debugError }}</div>
            <p v-else-if="!debugLoading && debugResults.length === 0" class="empty-state">{{ debugSearched ? '没有匹配的分片。' : '输入查询词并开始检索。' }}</p>
            <div v-else class="result-list">
              <article v-for="item in debugResults" :key="item.vectorRecordId" class="result-card">
                <div class="result-card__head">
                  <span>{{ item.vectorRecordId }}</span>
                  <span class="score">得分 {{ formatScore(item.score) }}</span>
                </div>
                <p>{{ item.content }}</p>
                <div class="result-meta">
                  <span>文档 {{ item.metadata?.documentTitle || '-' }}</span>
                  <span>分片 {{ item.metadata?.chunkNo || '-' }}</span>
                </div>
              </article>
            </div>
          </div>
        </section>

      </div>
    </div>

    <el-dialog v-model="showBaseConfig" title="知识库配置" class="admin-dialog" width="620px" align-center destroy-on-close @closed="openConfigEditor">
      <div v-if="selectedBase" class="modal-body">
        <p v-if="selectedBase.baseDesc" class="config-description">{{ selectedBase.baseDesc }}</p>
        <dl class="detail-grid">
          <div v-for="field in baseConfigFields" :key="field.label" class="detail-item">
            <dt class="detail-label">{{ field.label }}</dt>
            <dd class="detail-value">
              {{ field.value ?? '—' }}
              <button v-if="field.copy && field.value" type="button" class="catalog-node__edit" :aria-label="`复制${field.label}`" @click="copyConfigValue(field.value)">复制</button>
            </dd>
          </div>
        </dl>
      </div>
      <div v-if="selectedBase" class="modal-footer">
        <button class="btn-secondary" @click="toggleBaseStatus(selectedBase, Number(selectedBase.status) === 1 ? 0 : 1)">{{ Number(selectedBase.status) === 1 ? '停用' : '启用' }}</button>
        <button class="btn-primary" @click="editFromConfig">编辑配置</button>
      </div>
    </el-dialog>

    <el-dialog v-model="showBaseDialog" :title="editingBase ? '编辑知识库' : '新增知识库'" class="admin-dialog" width="760px" align-center destroy-on-close>
      <div class="modal-body">
        <div class="form-grid">
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-5">知识库编码</label>
            <input id="admin-field-knowledgebasemanagement-5" v-model.trim="baseForm.baseCode" placeholder="例如：halo_platform_base" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-6">知识库名称</label>
            <input id="admin-field-knowledgebasemanagement-6" v-model.trim="baseForm.baseName" placeholder="例如：平台基础知识库" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-7">向量集合名</label>
            <input id="admin-field-knowledgebasemanagement-7" v-model.trim="baseForm.vectorCollection" placeholder="例如：knowledge_collection" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-8">向量模型名</label>
            <input id="admin-field-knowledgebasemanagement-8" v-model.trim="baseForm.embeddingModel" placeholder="例如：text-embedding-v3" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-9">切片大小</label>
            <input id="admin-field-knowledgebasemanagement-9" v-model.number="baseForm.chunkSize" type="number" min="100" max="4000" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-10">切片重叠</label>
            <input id="admin-field-knowledgebasemanagement-10" v-model.number="baseForm.chunkOverlap" type="number" min="0" max="1000" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-11">默认 TopK</label>
            <input id="admin-field-knowledgebasemanagement-11" v-model.number="baseForm.topK" type="number" min="1" max="50" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-12">排序值</label>
            <input id="admin-field-knowledgebasemanagement-12" v-model.number="baseForm.sortNo" type="number" min="0" />
          </div>
          <div class="form-group form-group--full">
            <label for="admin-field-knowledgebasemanagement-13">知识库简介</label>
            <textarea id="admin-field-knowledgebasemanagement-13" v-model.trim="baseForm.baseDesc" rows="4" placeholder="描述该知识库的覆盖范围和建设目标"></textarea>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-secondary" @click="showBaseDialog = false">取消</button>
        <button class="btn-primary" @click="saveKnowledgeBase">保存</button>
      </div>
    </el-dialog>

    <el-dialog v-model="showCatalogDialog" :title="editingCatalog ? '编辑目录' : '新增目录'" class="admin-dialog" width="520px" align-center destroy-on-close>
      <div class="modal-body">
        <div class="form-grid form-grid--single">
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-14">上级目录</label>
            <AdminSelect id="admin-field-knowledgebasemanagement-14" v-model="catalogForm.parentId" aria-label="上级目录" filterable>
              <el-option value="0" label="根目录" />
              <el-option v-for="item in catalogFlatOptions" :key="item.id" :value="String(item.id)" :label="item.label" />
            </AdminSelect>
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-15">目录编码</label>
            <input id="admin-field-knowledgebasemanagement-15" v-model.trim="catalogForm.catalogCode" placeholder="不填则后端自动生成" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-16">目录名称</label>
            <input id="admin-field-knowledgebasemanagement-16" v-model.trim="catalogForm.catalogName" placeholder="例如：Spring Boot 入门" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-17">排序值</label>
            <input id="admin-field-knowledgebasemanagement-17" v-model.number="catalogForm.sortNo" type="number" min="0" />
          </div>
          <div class="form-group form-group--full">
            <label for="admin-field-knowledgebasemanagement-18">目录说明</label>
            <textarea id="admin-field-knowledgebasemanagement-18" v-model.trim="catalogForm.catalogDesc" rows="4" placeholder="描述该目录存放的知识范围"></textarea>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-secondary" @click="showCatalogDialog = false">取消</button>
        <button class="btn-primary" @click="saveCatalog">保存</button>
      </div>
    </el-dialog>

    <el-dialog v-model="showTextDialog" title="新增文本知识文档" class="admin-dialog" width="760px" align-center destroy-on-close>
      <div class="modal-body">
        <div class="form-grid">
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-19">文档标题</label>
            <input id="admin-field-knowledgebasemanagement-19" v-model.trim="textForm.title" placeholder="例如：平台登录流程说明" />
          </div>
          <div class="form-group">
            <label for="admin-field-knowledgebasemanagement-20">归属目录</label>
            <AdminSelect id="admin-field-knowledgebasemanagement-20" v-model="textForm.catalogId" aria-label="归属目录" filterable>
              <el-option value="0" label="根目录" />
              <el-option v-for="item in catalogFlatOptions" :key="item.id" :value="String(item.id)" :label="item.label" />
            </AdminSelect>
          </div>
          <div class="form-group form-group--full">
            <label for="admin-field-knowledgebasemanagement-21">备注</label>
            <input id="admin-field-knowledgebasemanagement-21" v-model.trim="textForm.remark" placeholder="可选，方便后续区分导入来源" />
          </div>
          <div class="form-group form-group--full">
            <label for="admin-field-knowledgebasemanagement-22">正文内容</label>
            <textarea id="admin-field-knowledgebasemanagement-22" v-model="textForm.contentText" rows="12" placeholder="输入结构化知识内容，保存后会自动切片并进入向量构建流程"></textarea>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-secondary" @click="showTextDialog = false">取消</button>
        <button class="btn-primary" @click="saveTextDocument">保存并构建</button>
      </div>
    </el-dialog>

    <el-dialog v-model="showDocumentDetailDialog" title="文档详情" class="admin-dialog" width="1000px" align-center destroy-on-close>
      <div class="modal-body" v-loading="detailLoading">
        <template v-if="documentDetail">
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">文档标题</span>
              <span class="detail-value">{{ documentDetail.title }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">文档编码</span>
              <span class="detail-value">{{ documentDetail.docCode }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">来源类型</span>
              <span class="detail-value">{{ formatSourceType(documentDetail.sourceType) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">文件名</span>
              <span class="detail-value">{{ documentDetail.fileName || '-' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">分片数量</span>
              <span class="detail-value">{{ documentDetail.chunkCount ?? 0 }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">最近任务</span>
              <span class="detail-value">{{ documentDetail.lastTaskId ? `#${documentDetail.lastTaskId}` : '-' }}</span>
            </div>
          </div>

          <div class="detail-section">
            <h4>正文内容</h4>
            <pre class="detail-pre">{{ documentDetail.contentText || '暂无正文内容' }}</pre>
          </div>

          <div class="detail-section">
            <h4>构建任务</h4>
            <div v-if="!documentDetail.recentTaskList?.length" class="empty-state">暂无任务记录</div>
            <div v-else class="task-list">
              <div v-for="task in documentDetail.recentTaskList" :key="task.id" class="task-card">
                <div class="task-card__head">
                  <span>{{ task.taskNo }}</span>
                  <span class="status-pill" :class="statusClass(task.status)">{{ formatTaskStatus(task.status) }}</span>
                </div>
                <div class="task-card__meta">
                  <span>{{ task.taskType }}</span>
                  <span>{{ task.triggerSource }}</span>
                  <span>成功 {{ task.successCount || 0 }} / 失败 {{ task.failCount || 0 }}</span>
                </div>
                <p>{{ task.errorMessage || '任务执行正常' }}</p>
              </div>
            </div>
          </div>

          <div class="detail-section">
            <h4>分片预览</h4>
            <div v-if="!documentDetail.chunkList?.length" class="empty-state">暂无分片记录</div>
            <div v-else class="chunk-list">
              <div v-for="chunk in documentDetail.chunkList" :key="chunk.id" class="chunk-card">
                <div class="chunk-card__head">
                  <span>Chunk {{ chunk.chunkNo }}</span>
                  <span class="status-pill" :class="statusClass(chunk.vectorStatus)">
                    {{ formatProcessStatus(chunk.vectorStatus) }}
                  </span>
                </div>
                <p>{{ chunk.chunkText }}</p>
              </div>
            </div>
          </div>
        </template>
      </div>
      <div class="modal-footer">
        <button class="btn-secondary" @click="showDocumentDetailDialog = false">关闭</button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { formatAdminDateTime } from './adminDateTime'
import AdminSelect from './AdminSelect.vue'
import { computed, defineComponent, h, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  addKnowledgeBase,
  addKnowledgeCatalog,
  addKnowledgeTextDocument,
  debugKnowledgeSearch,
  deleteKnowledgeDocument,
  disableKnowledgeBase,
  enableKnowledgeBase,
  getKnowledgeBaseDetail,
  getKnowledgeBasePage,
  getKnowledgeCatalogTree,
  getKnowledgeDocumentDetail,
  getKnowledgeDocumentPage,
  rebuildKnowledgeDocument,
  updateKnowledgeBase,
  updateKnowledgeCatalog,
  uploadKnowledgeDocument
} from '@/api/modules/ai/knowledgeAdmin'

const CatalogNode = defineComponent({
  name: 'CatalogNode',
  props: {
    node: {
      type: Object,
      required: true
    },
    selectedCatalogId: {
      type: [String, Number, null],
      default: null
    }
  },
  emits: ['select', 'edit'],
  setup(props, { emit }) {
    const handleSelect = () => emit('select', props.node)
    const handleEdit = () => emit('edit', props.node)

    return () => h('div', { class: 'catalog-node' }, [
      h('div', { class: 'catalog-node__row' }, [
        h('button', {
          class: 'catalog-node__main',
          type: 'button',
          'aria-pressed': String(props.selectedCatalogId) === String(props.node.id),
          onClick: handleSelect
        }, props.node.catalogName),
        h('button', {
          class: 'catalog-node__edit',
          type: 'button',
          'aria-label': `编辑目录 ${props.node.catalogName}`,
          onClick: handleEdit
        }, '编辑')
      ]),
      Array.isArray(props.node.children) && props.node.children.length
        ? h('div', { class: 'catalog-node__children' }, props.node.children.map((child) =>
            h(CatalogNode, {
              key: child.id,
              node: child,
              selectedCatalogId: props.selectedCatalogId,
              onSelect: (value) => emit('select', value),
              onEdit: (value) => emit('edit', value)
            })
          ))
        : null
    ])
  }
})

const baseLoading = ref(false)
const catalogLoading = ref(false)
const documentLoading = ref(false)
const detailLoading = ref(false)
const debugLoading = ref(false)
const baseError = ref('')
const catalogError = ref('')
const documentError = ref('')
const debugError = ref('')
const debugSearched = ref(false)
const locationOpen = ref(false)
const activePane = ref('documents')
const showBaseConfig = ref(false)
let editAfterConfig = false
let baseRequest = 0
let catalogRequest = 0
let documentRequest = 0
let debugRequest = 0

const showBaseDialog = ref(false)
const showCatalogDialog = ref(false)
const showTextDialog = ref(false)
const showDocumentDetailDialog = ref(false)

const editingBase = ref(null)
const editingCatalog = ref(null)

const knowledgeBases = ref([])
const catalogTree = ref([])
const documents = ref([])
const documentDetail = ref(null)
const debugResults = ref([])

const selectedBase = ref(null)
const selectedBaseId = ref('')
const selectedCatalogId = ref('0')

const fileInputRef = ref(null)

const baseSearch = reactive({
  keyword: ''
})

const basePagination = reactive({
  pageNum: 1,
  pageSize: 20,
  total: 0
})

const baseForm = reactive({
  baseCode: '',
  baseName: '',
  baseDesc: '',
  vectorCollection: 'knowledge_collection',
  embeddingModel: 'text-embedding-v3',
  chunkSize: 500,
  chunkOverlap: 100,
  topK: 5,
  sortNo: 0,
  status: 1
})

const catalogForm = reactive({
  parentId: '0',
  catalogCode: '',
  catalogName: '',
  catalogDesc: '',
  sortNo: 0,
  status: 1
})

const textForm = reactive({
  title: '',
  catalogId: '0',
  contentText: '',
  remark: ''
})

const documentSearch = reactive({
  keyword: '',
  parseStatus: '',
  vectorStatus: ''
})

const documentPagination = reactive({
  pageNum: 1,
  pageSize: 10,
  total: 0
})

const debugQuery = ref('')

const catalogFlatOptions = computed(() => {
  const result = []
  const walk = (nodes, prefix = '') => {
    nodes.forEach((node) => {
      result.push({
        id: node.id,
        label: `${prefix}${node.catalogName}`
      })
      if (Array.isArray(node.children) && node.children.length) {
        walk(node.children, `${prefix}${node.catalogName} / `)
      }
    })
  }
  walk(catalogTree.value)
  return result
})

const totalDocumentPages = computed(() => Math.ceil(documentPagination.total / documentPagination.pageSize) || 1)
const selectedCatalogPath = computed(() => {
  if (selectedCatalogId.value === '0') return '全部文档'
  return catalogFlatOptions.value.find(item => String(item.id) === selectedCatalogId.value)?.label || '所选目录'
})
const documentEmptyMessage = computed(() => {
  if (!selectedBase.value) return '请先选择知识库。'
  if (documentSearch.keyword || documentSearch.parseStatus !== '' || documentSearch.vectorStatus !== '') {
    return '没有符合筛选条件的文档。'
  }
  return '暂无知识文档，可以上传文件或新增文本。'
})
const baseConfigFields = computed(() => {
  const base = selectedBase.value
  if (!base) return []
  return [
    { label: '知识库编码', value: base.baseCode, copy: true },
    { label: '向量集合', value: base.vectorCollection, copy: true },
    { label: '向量模型', value: base.embeddingModel },
    { label: '切片大小 / 重叠', value: `${base.chunkSize ?? '—'} / ${base.chunkOverlap ?? '—'}` },
    { label: '默认 TopK', value: base.topK },
    { label: '状态', value: Number(base.status) === 1 ? '启用' : '停用' }
  ]
})

function searchKnowledgeBases() {
  basePagination.pageNum = 1
  fetchKnowledgeBases()
}

function changeBasePage(delta) {
  basePagination.pageNum += delta
  fetchKnowledgeBases()
}

async function fetchKnowledgeBases() {
  const request = ++baseRequest
  baseLoading.value = true
  baseError.value = ''
  try {
    const res = await getKnowledgeBasePage({
      pageNum: basePagination.pageNum,
      pageSize: basePagination.pageSize,
      keyword: baseSearch.keyword || undefined
    })

    if (request !== baseRequest) return
    if (!res.success) {
      knowledgeBases.value = []
      baseError.value = res.message || '获取知识库列表失败'
      return
    }

    knowledgeBases.value = res.data?.result || []
    basePagination.total = Number(res.data?.total || 0)

    if (!selectedBaseId.value && knowledgeBases.value.length) {
      selectKnowledgeBase(knowledgeBases.value[0])
      return
    }

    if (selectedBaseId.value) {
      const matched = knowledgeBases.value.find(item => String(item.id) === String(selectedBaseId.value))
      if (matched) {
        selectedBase.value = matched
      }
    }
  } catch (error) {
    if (request !== baseRequest) return
    console.error('获取知识库列表失败:', error)
    knowledgeBases.value = []
    baseError.value = '获取知识库列表失败'
  } finally {
    if (request === baseRequest) baseLoading.value = false
  }
}

async function selectKnowledgeBase(base) {
  selectedBase.value = base
  selectedBaseId.value = String(base.id)
  selectedCatalogId.value = '0'
  catalogTree.value = []
  documents.value = []
  documentPagination.pageNum = 1
  documentPagination.total = 0
  documentSearch.keyword = ''
  documentSearch.parseStatus = ''
  documentSearch.vectorStatus = ''
  debugRequest += 1
  debugLoading.value = false
  debugError.value = ''
  debugResults.value = []
  debugSearched.value = false
  locationOpen.value = false
  await Promise.all([fetchCatalogTree(), fetchDocuments()])
}

async function fetchCatalogTree() {
  if (!selectedBaseId.value) {
    catalogTree.value = []
    return
  }

  const request = ++catalogRequest
  catalogLoading.value = true
  catalogError.value = ''
  try {
    const res = await getKnowledgeCatalogTree(selectedBaseId.value)
    if (request !== catalogRequest) return
    if (!res.success) {
      catalogError.value = res.message || '获取目录树失败'
      return
    }
    catalogTree.value = Array.isArray(res.data) ? res.data : []
  } catch (error) {
    if (request !== catalogRequest) return
    console.error('获取目录树失败:', error)
    catalogError.value = '获取目录树失败'
  } finally {
    if (request === catalogRequest) catalogLoading.value = false
  }
}

function selectCatalog(node) {
  selectedCatalogId.value = String(node?.id ?? '0')
  activePane.value = 'documents'
  locationOpen.value = false
  searchDocuments()
}

function searchDocuments() {
  documentPagination.pageNum = 1
  fetchDocuments()
}

async function fetchDocuments() {
  if (!selectedBaseId.value) {
    documents.value = []
    documentPagination.total = 0
    return
  }

  const request = ++documentRequest
  documentLoading.value = true
  documentError.value = ''
  try {
    const res = await getKnowledgeDocumentPage({
      knowledgeBaseId: selectedBaseId.value,
      catalogId: selectedCatalogId.value !== '0' ? selectedCatalogId.value : undefined,
      keyword: documentSearch.keyword || undefined,
      parseStatus: documentSearch.parseStatus === '' ? undefined : Number(documentSearch.parseStatus),
      vectorStatus: documentSearch.vectorStatus === '' ? undefined : Number(documentSearch.vectorStatus),
      pageNum: documentPagination.pageNum,
      pageSize: documentPagination.pageSize
    })

    if (request !== documentRequest) return
    if (!res.success) {
      documents.value = []
      documentPagination.total = 0
      documentError.value = res.message || '获取知识文档列表失败'
      return
    }

    documents.value = res.data?.result || []
    documentPagination.total = Number(res.data?.total || 0)
  } catch (error) {
    if (request !== documentRequest) return
    console.error('获取知识文档列表失败:', error)
    documents.value = []
    documentPagination.total = 0
    documentError.value = '获取知识文档列表失败'
  } finally {
    if (request === documentRequest) documentLoading.value = false
  }
}

function editFromConfig() {
  editAfterConfig = true
  showBaseConfig.value = false
}

function openConfigEditor() {
  if (!editAfterConfig) return
  editAfterConfig = false
  openBaseDialog(selectedBase.value)
}

async function copyConfigValue(value) {
  try {
    await navigator.clipboard.writeText(String(value))
    ElMessage.success('已复制')
  } catch {
    ElMessage.warning('复制失败，可以选中文字后复制')
  }
}

function openBaseDialog(base = null) {
  editingBase.value = base
  if (base) {
    baseForm.baseCode = base.baseCode || ''
    baseForm.baseName = base.baseName || ''
    baseForm.baseDesc = base.baseDesc || ''
    baseForm.vectorCollection = base.vectorCollection || 'knowledge_collection'
    baseForm.embeddingModel = base.embeddingModel || 'text-embedding-v3'
    baseForm.chunkSize = Number(base.chunkSize ?? 500)
    baseForm.chunkOverlap = Number(base.chunkOverlap ?? 100)
    baseForm.topK = Number(base.topK ?? 5)
    baseForm.sortNo = Number(base.sortNo ?? 0)
    baseForm.status = Number(base.status ?? 1)
  } else {
    baseForm.baseCode = ''
    baseForm.baseName = ''
    baseForm.baseDesc = ''
    baseForm.vectorCollection = 'knowledge_collection'
    baseForm.embeddingModel = 'text-embedding-v3'
    baseForm.chunkSize = 500
    baseForm.chunkOverlap = 100
    baseForm.topK = 5
    baseForm.sortNo = 0
    baseForm.status = 1
  }
  showBaseDialog.value = true
}

async function saveKnowledgeBase() {
  if (!baseForm.baseCode.trim()) {
    ElMessage.warning('请输入知识库编码')
    return
  }
  if (!baseForm.baseName.trim()) {
    ElMessage.warning('请输入知识库名称')
    return
  }

  const payload = {
    baseCode: baseForm.baseCode.trim(),
    baseName: baseForm.baseName.trim(),
    baseDesc: baseForm.baseDesc.trim() || null,
    vectorCollection: baseForm.vectorCollection.trim() || null,
    embeddingModel: baseForm.embeddingModel.trim() || null,
    chunkSize: Number(baseForm.chunkSize || 500),
    chunkOverlap: Number(baseForm.chunkOverlap || 100),
    topK: Number(baseForm.topK || 5),
    sortNo: Number(baseForm.sortNo || 0),
    status: Number(baseForm.status ?? 1)
  }

  try {
    const res = editingBase.value
      ? await updateKnowledgeBase(editingBase.value.id, payload)
      : await addKnowledgeBase(payload)

    if (!res.success) {
      ElMessage.error(res.message || '保存知识库失败')
      return
    }

    ElMessage.success(editingBase.value ? '知识库更新成功' : '知识库新增成功')
    showBaseDialog.value = false
    await fetchKnowledgeBases()
  } catch (error) {
    console.error('保存知识库失败:', error)
    ElMessage.error('保存知识库失败')
  }
}

async function toggleBaseStatus(base, status) {
  const actionText = status === 1 ? '启用' : '停用'
  try {
    await ElMessageBox.confirm(`确定${actionText}知识库“${base.baseName}”吗？`, '提示', {
      customClass: 'admin-confirm',
      confirmButtonText: actionText,
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = status === 1 ? await enableKnowledgeBase(base.id) : await disableKnowledgeBase(base.id)
    if (!res.success) {
      ElMessage.error(res.message || `${actionText}知识库失败`)
      return
    }

    ElMessage.success(`知识库已${actionText}`)
    await fetchKnowledgeBases()
  } catch (error) {
    if (error !== 'cancel') {
      console.error(`${actionText}知识库失败:`, error)
    }
  }
}

function openCatalogDialog(catalog = null) {
  if (!selectedBaseId.value) {
    ElMessage.warning('请先选择知识库')
    return
  }

  editingCatalog.value = catalog
  if (catalog) {
    catalogForm.parentId = String(catalog.parentId ?? 0)
    catalogForm.catalogCode = catalog.catalogCode || ''
    catalogForm.catalogName = catalog.catalogName || ''
    catalogForm.catalogDesc = catalog.catalogDesc || ''
    catalogForm.sortNo = Number(catalog.sortNo ?? 0)
    catalogForm.status = Number(catalog.status ?? 1)
  } else {
    catalogForm.parentId = selectedCatalogId.value || '0'
    catalogForm.catalogCode = ''
    catalogForm.catalogName = ''
    catalogForm.catalogDesc = ''
    catalogForm.sortNo = 0
    catalogForm.status = 1
  }
  showCatalogDialog.value = true
}

async function saveCatalog() {
  if (!catalogForm.catalogName.trim()) {
    ElMessage.warning('请输入目录名称')
    return
  }

  const payload = {
    knowledgeBaseId: selectedBaseId.value,
    parentId: catalogForm.parentId || '0',
    catalogCode: catalogForm.catalogCode.trim() || null,
    catalogName: catalogForm.catalogName.trim(),
    catalogDesc: catalogForm.catalogDesc.trim() || null,
    sortNo: Number(catalogForm.sortNo || 0),
    status: Number(catalogForm.status ?? 1)
  }

  try {
    const res = editingCatalog.value
      ? await updateKnowledgeCatalog(editingCatalog.value.id, payload)
      : await addKnowledgeCatalog(payload)

    if (!res.success) {
      ElMessage.error(res.message || '保存目录失败')
      return
    }

    ElMessage.success(editingCatalog.value ? '目录更新成功' : '目录新增成功')
    showCatalogDialog.value = false
    await fetchCatalogTree()
  } catch (error) {
    console.error('保存目录失败:', error)
    ElMessage.error('保存目录失败')
  }
}

function openTextDialog() {
  if (!selectedBaseId.value) {
    ElMessage.warning('请先选择知识库')
    return
  }
  textForm.title = ''
  textForm.catalogId = selectedCatalogId.value || '0'
  textForm.contentText = ''
  textForm.remark = ''
  showTextDialog.value = true
}

async function saveTextDocument() {
  if (!selectedBaseId.value) {
    ElMessage.warning('请先选择知识库')
    return
  }
  if (!textForm.title.trim()) {
    ElMessage.warning('请输入文档标题')
    return
  }
  if (!textForm.contentText.trim()) {
    ElMessage.warning('请输入正文内容')
    return
  }

  try {
    const res = await addKnowledgeTextDocument({
      knowledgeBaseId: selectedBaseId.value,
      catalogId: textForm.catalogId || '0',
      title: textForm.title.trim(),
      contentText: textForm.contentText,
      remark: textForm.remark.trim() || null
    })

    if (!res.success) {
      ElMessage.error(res.message || '新增文本文档失败')
      return
    }

    ElMessage.success('文本文档已提交并开始构建')
    showTextDialog.value = false
    await fetchDocuments()
  } catch (error) {
    console.error('新增文本文档失败:', error)
    ElMessage.error('新增文本文档失败')
  }
}

function triggerUpload() {
  if (!selectedBaseId.value) {
    ElMessage.warning('请先选择知识库')
    return
  }
  fileInputRef.value?.click()
}

async function handleFileSelected(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) {
    return
  }

  try {
    const res = await uploadKnowledgeDocument(file, {
      knowledgeBaseId: selectedBaseId.value,
      catalogId: selectedCatalogId.value || '0',
      title: file.name,
      remark: `前端上传于 ${new Date().toLocaleString('zh-CN')}`
    })

    if (!res.success) {
      ElMessage.error(res.message || '上传知识文件失败')
      return
    }

    ElMessage.success('知识文件上传成功，后台已开始构建')
    await fetchDocuments()
  } catch (error) {
    console.error('上传知识文件失败:', error)
    ElMessage.error('上传知识文件失败')
  }
}

async function openDocumentDetail(doc) {
  detailLoading.value = true
  showDocumentDetailDialog.value = true
  try {
    const res = await getKnowledgeDocumentDetail(doc.id)
    if (!res.success) {
      ElMessage.error(res.message || '获取文档详情失败')
      showDocumentDetailDialog.value = false
      return
    }
    documentDetail.value = res.data
  } catch (error) {
    console.error('获取文档详情失败:', error)
    ElMessage.error('获取文档详情失败')
    showDocumentDetailDialog.value = false
  } finally {
    detailLoading.value = false
  }
}

async function rebuildDocumentHandler(doc) {
  try {
    await ElMessageBox.confirm(`确定重建文档“${doc.title}”吗？会删除旧分片并重新向量化。`, '提示', {
      customClass: 'admin-confirm',
      confirmButtonText: '重建',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await rebuildKnowledgeDocument(doc.id)
    if (!res.success) {
      ElMessage.error(res.message || '重建文档失败')
      return
    }

    ElMessage.success('文档重建已触发')
    await fetchDocuments()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('重建文档失败:', error)
    }
  }
}

async function deleteDocumentHandler(doc) {
  try {
    await ElMessageBox.confirm(`确定删除文档“${doc.title}”吗？对应向量记录也会一起删除。`, '提示', {
      customClass: 'admin-confirm',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await deleteKnowledgeDocument(doc.id)
    if (!res.success) {
      ElMessage.error(res.message || '删除文档失败')
      return
    }

    ElMessage.success('文档删除成功')
    await fetchDocuments()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除文档失败:', error)
    }
  }
}

function handleDocumentPageSizeChange() {
  documentPagination.pageNum = 1
  fetchDocuments()
}

function changeDocumentPage(pageNum) {
  if (pageNum < 1 || pageNum > totalDocumentPages.value) {
    return
  }
  documentPagination.pageNum = pageNum
  fetchDocuments()
}

async function runDebugSearch() {
  if (!selectedBaseId.value) {
    ElMessage.warning('请先选择知识库')
    return
  }
  if (!debugQuery.value.trim()) {
    ElMessage.warning('请输入查询词')
    return
  }

  if (debugLoading.value) return
  const request = ++debugRequest
  debugLoading.value = true
  debugError.value = ''
  debugResults.value = []
  try {
    const res = await debugKnowledgeSearch({
      knowledgeBaseId: selectedBaseId.value,
      query: debugQuery.value.trim(),
      topK: 5
    })

    if (request !== debugRequest) return
    debugSearched.value = true
    if (!res.success) {
      debugError.value = res.message || '调试检索失败'
      return
    }
    debugResults.value = Array.isArray(res.data) ? res.data : []
  } catch (error) {
    if (request !== debugRequest) return
    console.error('调试检索失败:', error)
    debugError.value = '调试检索失败'
  } finally {
    if (request === debugRequest) debugLoading.value = false
  }
}

function formatSourceType(value) {
  if (value === 'TEXT') {
    return '文本'
  }
  if (value === 'FILE') {
    return '文件'
  }
  return value || '-'
}

function formatProcessStatus(value) {
  const statusMap = {
    0: '待处理',
    1: '处理中',
    2: '成功',
    3: '失败'
  }
  return statusMap[Number(value)] || '未知'
}

function formatTaskStatus(value) {
  const statusMap = {
    0: '待处理',
    1: '执行中',
    2: '成功',
    3: '失败'
  }
  return statusMap[Number(value)] || '未知'
}

function statusClass(value) {
  const numericValue = Number(value)
  if (numericValue === 2) {
    return 'is-success'
  }
  if (numericValue === 3) {
    return 'is-danger'
  }
  if (numericValue === 1) {
    return 'is-warning'
  }
  return 'is-pending'
}

function formatScore(value) {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue.toFixed(4) : '-'
}

onMounted(async () => {
  await fetchKnowledgeBases()
  if (selectedBaseId.value) {
    await fetchCatalogTree()
    await fetchDocuments()
  }
})
</script>

<style scoped>
.knowledge-workspace {
  display: grid;
  grid-template-columns: minmax(240px, 270px) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}

.knowledge-location { display: grid; gap: 12px; min-width: 0; }
.location-toggle { display: none; }
.panel {
  min-width: 0;
  background: var(--admin-panel);
  border: 1px solid var(--admin-line);
  border-radius: var(--admin-radius-panel);
}
.location-panel { padding: 12px; }
.location-heading, .context-bar, .base-card__head, .base-pagination, .pagination-container,
.result-card__head, .task-card__head, .chunk-card__head, .modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.location-heading { margin-bottom: 10px; }
.location-heading h2, .context-title h2, .panel-header h3 { margin: 0; }
.location-heading > span, .context-title p, .panel-header p, .base-code,
.doc-code, .doc-file, .source-tag, .meta-stack, .detail-label, .result-meta {
  color: var(--admin-muted);
  font-size: 12px;
}
.base-search { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 6px; }
.base-list, .catalog-tree__list, .catalog-node__children, .result-list, .task-list, .chunk-list { display: grid; gap: 6px; }
.base-list { padding: 0; margin: 10px 0 0; list-style: none; }
.base-pagination { margin-top: 8px; }
.base-card {
  display: grid;
  gap: 4px;
  width: 100%;
  padding: 8px;
  border: 1px solid var(--admin-line);
  border-radius: var(--admin-radius-card);
  background: var(--admin-bg);
  color: var(--admin-text);
  text-align: left;
  cursor: pointer;
}
.base-card:hover { background: var(--admin-hover); }
.base-card[aria-pressed='true'], .catalog-node__main[aria-pressed='true'] {
  border-color: var(--admin-accent);
  background: var(--admin-selected);
}
.base-card__head { align-items: start; }
.base-card__head strong, .base-code, .context-title, .detail-value { overflow-wrap: anywhere; }
.root-directory { width: 100%; margin-bottom: 6px; text-align: left; }
.catalog-node__row { display: flex; gap: 4px; min-width: 0; }
.catalog-node__main, .catalog-node__edit {
  padding: 5px 8px;
  min-height: 30px;
  border: 1px solid transparent;
  border-radius: var(--admin-radius-control);
  background: transparent;
  color: var(--admin-text);
  text-align: left;
  cursor: pointer;
}
.catalog-node__main { flex: 1 1 0; min-width: 0; overflow-wrap: anywhere; }
.catalog-node__edit { color: var(--admin-accent); white-space: nowrap; }
.catalog-node__main:hover, .catalog-node__edit:hover { background: var(--admin-hover); }
.catalog-node__children { margin: 5px 0 0 6px; padding-left: 4px; border-left: 1px solid var(--admin-line); }
.context-bar { padding: 14px 14px 10px; align-items: start; }
.context-bar > button { flex: none; }
.context-title p { margin: 3px 0 0; }
.knowledge-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 14px; border-bottom: 1px solid var(--admin-line); }
.knowledge-tabs button {
  color: var(--admin-muted);
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  padding: 8px 10px 9px;
  cursor: pointer;
}
.knowledge-tabs button:hover { color: var(--admin-text); background: var(--admin-hover); }
.knowledge-tabs button[aria-pressed='true'] { color: var(--admin-accent); border-bottom-color: var(--admin-accent); font-weight: 650; }
.knowledge-section { padding: 14px; min-width: 0; }
.toolbar, .debug-toolbar, .pagination-controls, .page-buttons, .doc-title-row, .action-buttons-cell, .result-meta, .task-card__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.toolbar { align-items: end; margin-bottom: 12px; }
.document-search { flex: 1 1 168px; }
.search-input { display: flex; gap: 8px; align-items: center; border: 1px solid; }
.search-input input { width: 100%; padding: 6px 0; background: none; border: 0; }
.hidden-file-input { display: none; }
.data-table th { text-align: left; }
.data-table td { vertical-align: top; }
.doc-main, .meta-stack { display: grid; gap: 3px; overflow-wrap: anywhere; }
.doc-main { min-width: 130px; }
.doc-title-row { gap: 5px; }
.doc-title-row strong { font-weight: 650; }
.meta-stack { white-space: nowrap; }
.source-tag, .status-pill {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  white-space: nowrap;
  border-radius: var(--admin-radius-control);
  background: var(--admin-raised);
  padding: 2px 6px;
  font-size: 12px;
}
.status-pill.is-enabled, .status-pill.is-success { color: var(--admin-success); background: #203b35; }
.status-pill.is-disabled, .status-pill.is-pending { color: var(--admin-muted); }
.status-pill.is-warning { color: var(--admin-warning); background: #493c25; }
.status-pill.is-danger { color: var(--admin-danger); background: #482e3a; }
.error-message { display: block; min-width: 80px; max-width: 220px; color: var(--admin-danger); overflow-wrap: anywhere; }
.action-buttons-cell { gap: 3px; flex-wrap: nowrap; }
.action-btn { padding: 3px 5px; color: var(--admin-accent); border: 0; cursor: pointer; white-space: nowrap; }
.pagination-container { flex-wrap: wrap; }
.empty-state, .load-error { margin: 0; padding: 8px 2px; color: var(--admin-muted); }
.load-error { color: var(--admin-danger); }
.load-error button { margin-left: 4px; }
.debug-toolbar { margin: 12px 0; }
.debug-toolbar .search-input { flex: 1 1 145px; }
.result-card, .task-card, .chunk-card, .detail-item, .detail-pre {
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--admin-line);
  border-radius: var(--admin-radius-card);
  background: var(--admin-bg);
  overflow-wrap: anywhere;
}
.result-card p, .task-card p, .chunk-card p { margin: 8px 0; white-space: pre-wrap; }
.score { color: var(--admin-accent); white-space: nowrap; font-size: 12px; }
.form-grid, .detail-grid { display: grid; gap: 12px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.form-grid--single { grid-template-columns: minmax(0, 1fr); }
.form-group { display: grid; align-content: start; gap: 5px; min-width: 0; }
.form-group--full { grid-column: 1 / -1; }
.form-group input, .form-group textarea { width: 100%; padding: 7px 10px; border: 1px solid; }
.form-group textarea { resize: vertical; }
.modal-footer { justify-content: flex-end; flex-wrap: wrap; }
.config-description { margin: 0 0 12px; color: var(--admin-muted); overflow-wrap: anywhere; }
.detail-grid { margin: 0; }
.detail-value { display: block; margin: 4px 0 0; font-weight: 600; }
.detail-section { margin-top: 14px; }
.detail-section h4 { margin: 0 0 6px; }
.detail-pre { max-height: 350px; overflow: auto; white-space: pre-wrap; }
.task-card__meta { margin-top: 6px; color: var(--admin-muted); font-size: 12px; }

@media (max-width: 1024px) {
  .knowledge-workspace { grid-template-columns: minmax(0, 1fr); }
  .location-toggle { display: block; justify-self: start; }
  .knowledge-location:not(.is-open) { display: none; }
  .knowledge-location { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 640px) {
  .knowledge-location, .form-grid, .detail-grid { grid-template-columns: minmax(0, 1fr); }
  .knowledge-section { padding: 10px; }
  .toolbar .admin-field { flex: 1 1 120px; }
  .toolbar .document-search { flex-basis: 100%; }
  .toolbar .admin-field .admin-select { width: 100%; }
}
</style>
