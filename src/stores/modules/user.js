import {defineStore} from 'pinia'
import {computed, ref} from 'vue'
import {ElMessage} from 'element-plus'
import {authApi} from '@/api/modules/auth'
import {usePracticeStore} from '@/stores/modules/practice'
import {useCustomerServiceStore} from '@/stores/modules/customerService'

export const useUserStore = defineStore('user', () => {
    // 缓存的 token 只是待验证的凭据；用户和角色信息以本次服务端确认为准。
    const userInfo = ref(null)
    const token = ref(localStorage.getItem('halo_token') || '')
    let pendingSession = null

    const isLoggedIn = computed(() => Boolean(token.value && userInfo.value?.id))
    const userId = computed(() => userInfo.value?.id || null)
    const userName = computed(() => userInfo.value?.nickName || userInfo.value?.userName || '')
    const userAvatar = computed(() => userInfo.value?.avatar || '')
    const isAdmin = computed(() => userInfo.value?.roleKeys?.includes('admin_user') || false)

    const login = async (loginForm) => {
        const practiceStore = usePracticeStore()
        try {
            const loginAccount = loginForm.loginAccount?.trim() || loginForm.userName?.trim() || ''
            const response = await authApi.login({
                loginAccount,
                userName: loginAccount,
                password: loginForm.password
            })

            if (response.success && response.code === 200) {
                practiceStore.clearProblemList()
                userInfo.value = null
                token.value = response.data.tokenValue
                localStorage.setItem('halo_token', token.value)
                if (!await initUser()) return false

                ElMessage.success('登录成功')
                return true
            }

            ElMessage.error(normalizeAuthMessage(response.message, '登录失败'))
            return false
        } catch (error) {
            console.error('登录错误:', error)
            const message = error.response?.data?.message || error.message
            ElMessage.error(normalizeAuthMessage(message, '登录失败，请检查账号和密码'))
            return false
        }
    }

    const register = async (registerForm) => {
        try {
            const response = await authApi.register(registerForm)
            if (response.success && response.code === 200) {
                ElMessage.success(response.message || '注册成功，请登录')
                return true
            }
            ElMessage.error(response.message || '注册失败')
            return false
        } catch (error) {
            console.error('注册错误:', error)
            const message = error.response?.data?.message || error.message
            ElMessage.error(message || '注册失败，请检查网络连接')
            return false
        }
    }

    const sendRegisterCode = async (email) => {
        try {
            const response = await authApi.sendRegisterCode({email})
            if (response.success && response.code === 200) {
                ElMessage.success(response.message || '验证码已发送，请查收邮箱')
                return true
            }
            ElMessage.error(response.message || '验证码发送失败')
            return false
        } catch (error) {
            console.error('发送注册验证码失败:', error)
            const message = error.response?.data?.message || error.message
            ElMessage.error(message || '验证码发送失败')
            return false
        }
    }

    const sendResetPasswordCode = async (email) => {
        try {
            const response = await authApi.sendResetCode({email})
            if (response.success && response.code === 200) {
                ElMessage.success(response.message || '验证码已发送，请查收邮箱')
                return true
            }
            ElMessage.error(response.message || '验证码发送失败')
            return false
        } catch (error) {
            console.error('发送重置密码验证码失败:', error)
            const message = error.response?.data?.message || error.message
            ElMessage.error(message || '验证码发送失败')
            return false
        }
    }

    const resetPassword = async (payload) => {
        try {
            const response = await authApi.resetPassword(payload)
            if (response.success && response.code === 200) {
                ElMessage.success(response.message || '密码重置成功')
                return true
            }
            ElMessage.error(response.message || '密码重置失败')
            return false
        } catch (error) {
            console.error('重置密码失败:', error)
            const message = error.response?.data?.message || error.message
            ElMessage.error(message || '密码重置失败')
            return false
        }
    }

    const getUserInfo = async (userId) => {
        const requestToken = token.value
        if (!requestToken) return false

        try {
            const response = await authApi.getUserInfo(userId)
            if (token.value !== requestToken || localStorage.getItem('halo_token') !== requestToken) return false
            if (response.success && response.code === 200 && response.data?.id) {
                userInfo.value = response.data
                localStorage.setItem('halo_user_info', JSON.stringify(userInfo.value))
                return true
            }
            ElMessage.error(response.message || '无法验证登录状态，请稍后重试')
            return false
        } catch (error) {
            // 只有明确的未登录响应才由拦截器清理会话，网络错误允许重试。
            console.error('获取用户信息错误:', error)
            return false
        }
    }

    const updateUserInfo = async (userData) => {
        try {
            const response = await authApi.updateUserInfo(userData.id, userData)
            if (response.success && response.code === 200) {
                userInfo.value = {...userInfo.value, ...userData}
                localStorage.setItem('halo_user_info', JSON.stringify(userInfo.value))
                ElMessage.success('用户信息更新成功')
                return true
            }
            ElMessage.error(response.message || '更新失败')
            return false
        } catch (error) {
            console.error('更新用户信息错误:', error)
            ElMessage.error(error.message || '更新失败，请检查网络连接')
            return false
        }
    }

    const clearLocalSession = () => {
        token.value = ''
        userInfo.value = null
        pendingSession = null
        usePracticeStore().clearProblemList()
        useCustomerServiceStore().clearStore()
        localStorage.removeItem('halo_token')
        localStorage.removeItem('halo_user_info')
    }

    const logout = async (showMessage = true) => {
        try {
            if (token.value) {
                await authApi.logout({})
            }
        } catch (error) {
            console.error('退出登录错误:', error)
        } finally {
            clearLocalSession()
            if (showMessage) {
                ElMessage.success('已退出登录')
            }
        }
    }

    const setUserStatus = async (id, status) => {
        try {
            const response = await authApi.setUserStatus(id, status)
            if (response.success && response.code === 200) {
                ElMessage.success('用户状态更新成功')
                return true
            }
            ElMessage.error(response.message || '状态更新失败')
            return false
        } catch (error) {
            console.error('设置用户状态错误:', error)
            ElMessage.error(error.message || '状态更新失败，请检查网络连接')
            return false
        }
    }

    const initUser = async () => {
        const storedToken = localStorage.getItem('halo_token') || ''
        if (token.value !== storedToken) {
            token.value = storedToken
            userInfo.value = null
        }
        if (!storedToken || isLoggedIn.value) return isLoggedIn.value
        if (pendingSession?.token === storedToken) return pendingSession.promise

        const session = {token: storedToken, promise: getUserInfo()}
        pendingSession = session
        try {
            return await session.promise
        } finally {
            if (pendingSession === session) pendingSession = null
        }
    }

    return {
        userInfo,
        token,
        isLoggedIn,
        userId,
        isAdmin,
        userName,
        userAvatar,
        login,
        register,
        sendRegisterCode,
        sendResetPasswordCode,
        resetPassword,
        getUserInfo,
        updateUserInfo,
        logout,
        clearLocalSession,
        setUserStatus,
        initUser
    }
})

function normalizeAuthMessage(message, fallback) {
    if (!message) return fallback
    if (message.includes('用户不存在') || message.toLowerCase().includes('user')) {
        return '用户名或邮箱不存在'
    }
    if (message.includes('密码')) {
        return message.includes('错误') ? '密码错误' : message
    }
    return message
}
