<template>
  <div class="admin-container">
    <aside class="admin-sidebar">
      <AdminNavigation :groups="navigation" :active-tab="activeTab" @select="switchTab" />
    </aside>

    <header class="admin-mobile-bar">
      <button type="button" class="admin-menu-button" aria-label="打开后台导航" :aria-expanded="menuOpen" @click="menuOpen = true">
        <Menu aria-hidden="true" />
        管理后台
      </button>
    </header>

    <el-drawer v-model="menuOpen" class="admin-drawer" title="管理后台导航" direction="ltr" size="min(280px, 85vw)">
      <AdminNavigation :groups="navigation" :active-tab="activeTab" @select="switchTab" />
    </el-drawer>

    <main class="main-content">
      <component :is="currentComponent" :key="activeTab" />
    </main>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, h, onMounted, onUnmounted, ref } from 'vue'
import { Bell, Collection, DataAnalysis, Files, Folder, Menu, Notebook, PriceTag, User, UserFilled } from '@element-plus/icons-vue'
import AdminNavigation from './components/AdminNavigation.vue'
import UserManagement from './components/UserManagement.vue'
import CategoryManagement from './components/CategoryManagement.vue'
import TagManagement from './components/TagManagement.vue'
import SubjectManagement from './components/SubjectManagement.vue'
import CircleManagement from './components/CircleManagement.vue'
import RoleTemplateManagement from './components/RoleTemplateManagement.vue'
import NoticeManagement from './components/NoticeManagement.vue'
import './admin-workspace.css'

const loadAdminPage = loader => defineAsyncComponent({
  loader,
  loadingComponent: { render: () => h('p', { role: 'status' }, '正在加载页面…') },
  errorComponent: { render: () => h('p', { role: 'alert' }, '页面加载失败，请刷新后重试。') }
})
const KnowledgeBaseManagement = loadAdminPage(() => import('./components/KnowledgeBaseManagement.vue'))
const BlogStatistics = loadAdminPage(() => import('./components/BlogStatistics.vue'))
const Statistics = loadAdminPage(() => import('./components/Statistics.vue'))

const navigation = [
  { title: '用户与权限', items: [
    { id: 'users', label: '用户管理', icon: User, component: UserManagement }
  ] },
  { title: '题库', items: [
    { id: 'categories', label: '分类管理', icon: Folder, component: CategoryManagement },
    { id: 'tags', label: '标签管理', icon: PriceTag, component: TagManagement },
    { id: 'problems', label: '题目管理', icon: Files, component: SubjectManagement }
  ] },
  { title: '社区运营', items: [
    { id: 'circles', label: '圈子管理', icon: UserFilled, component: CircleManagement },
    { id: 'notices', label: '公告管理', icon: Bell, component: NoticeManagement }
  ] },
  { title: 'AI 管理', items: [
    { id: 'roleTemplates', label: '角色模板', icon: User, component: RoleTemplateManagement },
    { id: 'knowledgeBases', label: '知识库管理', icon: Collection, component: KnowledgeBaseManagement }
  ] },
  { title: '统计', items: [
    { id: 'blogStatistics', label: '博客统计', icon: Notebook, component: BlogStatistics },
    { id: 'statistics', label: '数据统计', icon: DataAnalysis, component: Statistics }
  ] }
]

const activeTab = ref('users')
const menuOpen = ref(false)
const tabs = navigation.flatMap(group => group.items)
const currentComponent = computed(() => tabs.find(item => item.id === activeTab.value)?.component)

function switchTab(tabId) {
  if (activeTab.value !== tabId) {
    activeTab.value = tabId
    window.scrollTo(0, 0)
  }
  menuOpen.value = false
}

const desktop = window.matchMedia('(min-width: 1025px)')
function closeDesktopMenu(event) {
  if (event.matches) menuOpen.value = false
}

onMounted(() => desktop.addEventListener('change', closeDesktopMenu))
onUnmounted(() => desktop.removeEventListener('change', closeDesktopMenu))
</script>
