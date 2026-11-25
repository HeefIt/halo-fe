import axios from 'axios'
import {ElMessage} from 'element-plus'
import router from '@/router'
import {useUserStore} from '@/stores/modules/user'

function expireSession(config) {
    const requestToken = config?.headers?.satoken
    // 已处理的并发响应和旧账号的迟到响应不能清理新会话。
    if (!requestToken || requestToken !== localStorage.getItem('halo_token')) return
    const userStore = useUserStore()
    const wasLoggedIn = userStore.isLoggedIn
    userStore.clearLocalSession()
    if (config.url === '/auth/user/logout') return
    ElMessage.warning('登录已过期，请重新登录')
    // 首次验证由路由守卫完成跳转，不在同一次导航中重复跳转。
    if (wasLoggedIn && router.currentRoute.value.meta.requiresAuth) {
        void router.replace({name: 'Login'})
    }
}

// 创建axios实例
const request = axios.create({
    baseURL: '/api',
    timeout: 30000
})

// 请求拦截器
request.interceptors.request.use(
    (config) => {
        // 添加token到请求头
        const token = localStorage.getItem('halo_token')
        if (token) {
            // 根据satoken的要求，使用tokenName作为header名
            config.headers.satoken = token
        }
        // 对于FormData数据，不要设置Content-Type，让axios自动处理
        if (!(config.data instanceof FormData)) {
            config.headers['Content-Type'] = 'application/json'
        }
        return config
    },
    (error) => {
        console.error('请求拦截器错误:', error)
        return Promise.reject(error)
    }
)

// 响应拦截器
request.interceptors.response.use(
    (response) => {
        const {data} = response

        // 如果是文件下载等特殊情况，直接返回
        if (response.config.responseType === 'blob') {
            return response
        }

        // 兼容后端以 HTTP 200 返回 Sa-Token 未登录业务错误；不把普通失败或无权限当成过期。
        if (data?.success === false && (data.code === 401 || data.message === '用户未登录，请先登录')) {
            expireSession(response.config)
        }
        return data
    },
    (error) => {
        console.error('响应拦截器错误:', error)

        if (error.response) {
            const {status, data} = error.response

            switch (status) {
                case 401:
                    expireSession(error.config)
                    break
                case 403:
                    ElMessage.error('没有权限访问该资源')
                    break
                case 404:
                    ElMessage.error('请求的资源不存在')
                    break
                case 500:
                    ElMessage.error(data?.message || '服务器内部错误')
                    break
                default:
                    // 对于业务错误，让具体业务处理
                    if (data && typeof data === 'object' && 'success' in data) {
                        return Promise.resolve(data) // 返回后端的 Result 结构
                    }
                    ElMessage.error(data?.message || '请求失败')
            }
        } else if (error.request) {
            // 请求已发出但没有收到响应
            ElMessage.error('网络连接失败或服务器无响应，请检查网络')
        } else {
            ElMessage.error('请求配置错误')
        }

        return Promise.reject(error)
    }
)

export default request