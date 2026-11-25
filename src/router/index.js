import {createRouter, createWebHistory} from 'vue-router'
import {useUserStore} from '@/stores/modules/user'

/**
 * 前端界面路由跳转
 * @type {[{path: string, component: (function(): Promise<{}>), meta: {requiresAuth: boolean}, name: string},{path: string, component: (function(): Promise<{}>), meta: {requiresAuth: boolean}, name: string},{path: string, component: (function(): Promise<{}>), meta: {requiresAuth: boolean}, name: string},{path: string, component: (function(): Promise<{}>), meta: {requiresAuth: boolean}, name: string},{path: string, component: (function(): Promise<{}>), meta: {requiresAuth: boolean}, name: string},null,null]}
 */
const routes = [
    {
        path: '/',
        name: 'Landing',
        component: () => import('@/pages/landing/LandingPage.vue'),
        meta: {requiresAuth: false}
    },
    {
        path: '/login',
        name: 'Login',
        component: () => import('@/pages/auth/LoginPage.vue'),
        meta: {requiresAuth: false}
    },
    {
        path: '/register',
        name: 'Register',
        component: () => import('@/pages/auth/RegisterPage.vue'),
        meta: {requiresAuth: false}
    },
    {
        path: '/forgot-password',
        name: 'ForgotPassword',
        component: () => import('@/pages/auth/ForgotPasswordPage.vue'),
        meta: {requiresAuth: false}
    },
    {
        path: '/home',
        name: 'Home',
        component: () => import('@/pages/home/HomePage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/home/questions',
        name: 'QuestionBank',
        component: () => import('@/pages/question-bank/QuestionBankPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/practice/:id?',
        name: 'Practice',
        component: () => import('@/pages/practice/PracticePage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/profile',
        name: 'Profile',
        component: () => import('@/pages/profile/ProfilePage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/profile/:id',
        name: 'PublicProfile',
        component: () => import('@/pages/profile/PublicProfilePage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/admin',
        name: 'Admin',
        component: () => import('@/pages/admin/AdminPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/community',
        name: 'Community',
        component: () => import('@/pages/community/CommunityPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/community/:id',
        name: 'CommunityDetail',
        component: () => import('@/pages/community/CommunityDetailPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/ranking',
        name: 'Ranking',
        component: () => import('@/pages/ranking/RankingPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/ranking/:id',
        name: 'RankingDetail',
        component: () => import('@/pages/ranking/RankingDetailPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/practice-history',
        name: 'PracticeHistory',
        component: () => import('@/pages/practice-history/PracticeHistoryPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/practice-history/:id',
        name: 'PracticeHistoryDetail',
        component: () => import('@/pages/practice-history/PracticeHistoryDetailPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/ai/chatbot',
        name: 'ChatBot',
        component: () => import('@/pages/ai/ChatPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/ai/role-chat',
        name: 'RoleChat',
        component: () => import('@/pages/ai/RoleChatPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/ai/practice-assistant',
        redirect: '/ai/role-chat',
        meta: {requiresAuth: true}
    },
    {
        path: '/ai/customer-service',
        name: 'CustomerService',
        component: () => import('@/pages/ai/CustomerServicePage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/ai/learning-coach',
        name: 'LearningCoach',
        component: () => import('@/pages/ai/LearningCoachPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/ai/halo-study-agent',
        name: 'HaloStudyAgent',
        component: () => import('@/pages/ai/HaloStudyAgentPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/ai/multimodal',
        name: 'MultimodalParser',
        component: () => import('@/pages/ai/MultimodalParserPage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/blog',
        name: 'BlogHome',
        component: () => import('@/pages/blog/BlogHomePage.vue'),
        meta: {requiresAuth: false}
    },
    {
        path: '/blog/list',
        name: 'BlogList',
        component: () => import('@/pages/blog/BlogListPage.vue'),
        meta: {requiresAuth: false}
    },
    {
        path: '/blog/article/:id',
        name: 'BlogDetail',
        component: () => import('@/pages/blog/BlogDetailPage.vue'),
        meta: {requiresAuth: false}
    },
    {
        path: '/blog/write',
        name: 'BlogWrite',
        component: () => import('@/pages/blog/BlogWritePage.vue'),
        meta: {requiresAuth: true}
    },
    {
        path: '/blog/edit/:id',
        name: 'BlogEdit',
        component: () => import('@/pages/blog/BlogWritePage.vue'),
        meta: {requiresAuth: true}
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

// 路由守卫
router.beforeEach(async (to) => {
    const userStore = useUserStore()
    // 前一次导航已验证失败，不因转到登录页而立即重试同一个请求。
    if (to.name === 'Login' && to.redirectedFrom && !userStore.isLoggedIn) return true

    const hadToken = Boolean(localStorage.getItem('halo_token'))
    const authenticated = await userStore.initUser()
    if (!authenticated) {
        if (to.meta.requiresAuth || (to.name === 'Landing' && hadToken && !userStore.token)) {
            return {name: 'Login', replace: true}
        }
        return true
    }

    if (to.name === 'Admin' && !userStore.isAdmin) return {name: 'Home'}
    if (['Landing', 'Login', 'Register', 'ForgotPassword'].includes(to.name)) {
        return {name: 'QuestionBank', replace: true}
    }
    return true
})

export default router
