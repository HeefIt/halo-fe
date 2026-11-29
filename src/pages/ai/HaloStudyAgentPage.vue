<template>
  <div class="ai-zone app-shell app-shell--internal">
    <main class="ai-zone__main">
      <AIToolHeader/>

      <section class="ai-workbench partner-workbench" aria-label="学习搭子">
        <ChatHistory
            class="partner-history"
            :groups="historyGroups"
            :active-session-id="currentSessionId"
            :busy="busy"
            :loading="isHistoryLoading"
            :error="historyError"
            @select="openConversation"
            @create="newConversation"
            @rename="renameSession"
            @delete="deleteSession"
            @retry="loadHistory()"
        />

        <section class="partner-stage" aria-labelledby="partner-title">
          <header class="partner-stage__heading">
            <div class="partner-title-copy">
              <h1 id="partner-title">学习搭子</h1>
              <p :title="currentSession?.title">{{ currentSession?.title || '结合站内资料，把学习问题变成行动。' }}</p>
            </div>
            <div class="partner-tools">
              <button class="ai-workbench__button partner-history-trigger" type="button" aria-haspopup="dialog"
                      @click="historyOpen = true">
                <el-icon aria-hidden="true">
                  <Clock/>
                </el-icon>
                历史
              </button>
              <button class="ai-workbench__button" type="button" aria-haspopup="dialog" @click="settingsOpen = true">
                <el-icon aria-hidden="true">
                  <Setting/>
                </el-icon>
                回答设置
              </button>
              <button class="ai-workbench__button" type="button" aria-haspopup="dialog" @click="traceOpen = true">
                <el-icon aria-hidden="true">
                  <Operation/>
                </el-icon>
                运行轨迹
                <span v-if="currentTrace?.steps.length" class="partner-tools__count">{{
                    currentTrace.steps.length
                  }}</span>
              </button>
            </div>
          </header>

          <div ref="threadRef" class="partner-thread" tabindex="0" role="region" aria-label="学习搭子对话内容">
            <div class="partner-column">
              <p v-if="isHistoryLoading || isSelecting" class="partner-status" role="status">正在读取会话…</p>
              <div v-else-if="!messages.length" class="partner-welcome">
                <el-icon aria-hidden="true">
                  <ChatLineRound/>
                </el-icon>
                <h2>今天想练什么？</h2>
                <p>可以让学习搭子结合练习记录和站内资料帮你选题，也可以一起拆一个学习目标。</p>
                <div class="partner-prompts">
                  <button v-for="prompt in quickPrompts" :key="prompt" type="button" :disabled="busy"
                          @click="usePrompt(prompt)">
                    {{ prompt }}
                    <el-icon aria-hidden="true">
                      <ArrowRight/>
                    </el-icon>
                  </button>
                </div>
              </div>

              <template v-else>
                <article
                    v-for="(message, index) in messages"
                    :key="`${currentSessionId}-${index}`"
                    class="study-message"
                    :class="{ 'study-message--user': isUserMessage(message), 'study-message--anchor': index === latestStart }"
                >
                  <header class="study-message__byline">
                    <strong>{{ isUserMessage(message) ? '你' : 'Halo 学习搭子' }}</strong>
                    <span v-if="formatAgentTime(message)">{{ formatAgentTime(message) }}</span>
                  </header>
                  <div v-if="isUserMessage(message)" class="study-message__question ai-markdown"
                       v-html="renderAiMarkdown(userGoal(message))"></div>
                  <StudyAnswer
                      v-else
                      :message="message"
                      :session-id="currentSessionId"
                      :index="index"
                      :busy="busy"
                      :allow-retry="index === messages.length - 1 && latestUserIndex >= 0"
                      @regenerate="regenerateAnswer"
                      @retry="retryAnswer"
                  />
                </article>
              </template>
            </div>
          </div>

          <div class="partner-dock">
            <form class="partner-column partner-compose" @submit.prevent="sendMessage">
              <label v-if="subjectContext && includeQuestionRecommendations" class="partner-check">
                <input v-model="attachQuestion" type="checkbox" :disabled="busy">
                随问题附带当前题目 #{{ subjectContext.resourceId }}（不含标答）
              </label>
              <small v-else-if="subjectContext">题库权限已关闭，当前题目不会发送。</small>
              <label class="partner-check partner-compose__permission">
                <input v-model="includeCommunityContent" type="checkbox" :disabled="busy">
                允许本轮查找站内博客和社区动态
              </label>
              <textarea
                  ref="inputRef"
                  v-model="draft"
                  class="ai-workbench__control"
                  rows="2"
                  :disabled="busy"
                  aria-label="询问学习搭子"
                  placeholder="例如：根据最近的练习，帮我选几道该复习的题。"
                  @keydown="handleComposerKey"
              ></textarea>
              <details v-if="webQueryScope" class="partner-web" ref="webEditorRef">
                <summary>联网查找公开资料 <span v-if="webQueryConfirmed" role="status">已确认本轮</span></summary>
                <div class="partner-web__fields">
                  <p id="study-web-help">
                    只输入可公开的关键词。不会用你的问题、练习记录或会话历史填充。编辑问题或关键词后需重新确认。</p>
                  <label for="study-web-terms">公开搜索关键词</label>
                  <input id="study-web-terms" v-model="webTerms" type="text" autocomplete="off"
                         class="ai-workbench__control" aria-describedby="study-web-help study-web-preview"
                         :disabled="busy" @keydown.enter="preventWebFieldSubmit">
                  <div id="study-web-preview" class="partner-web__preview">
                    <template v-if="webQuery">将发送的完整搜索词：
                      <bdi>{{ webQuery }}</bdi>
                    </template>
                    <template v-else>限定检索范围：
                      <bdi>{{ webQueryScope }}</bdi>
                    </template>
                  </div>
                  <p v-if="webTerms.trim() && !webQueryConfirmed">请确认完整搜索词，或取消本轮联网后再发送。</p>
                  <div class="partner-web__actions">
                    <button class="ai-workbench__button" type="button"
                            :disabled="busy || !webQuery || webQueryConfirmed"
                            @click="confirmWebQuery">确认本轮搜索词
                    </button>
                    <button v-if="webTerms" class="ai-workbench__button" type="button" :disabled="busy"
                            @click="resetWebRequest">取消本轮联网
                    </button>
                  </div>
                </div>
              </details>
              <p v-else-if="webCapabilityLoaded" class="partner-web__note">联网检索暂不可用，仍可使用站内资料。</p>
              <p v-if="webConfirmationError" class="partner-web__error" role="alert">{{ webConfirmationError }}</p>
              <div class="partner-compose__tools">
                <p :title="sourceSummary">{{ sourceSummary }}</p>
                <button v-if="streamController || webConfirmationController" class="ai-workbench__button" type="button"
                        @click="stopReply">
                  {{ webConfirmationController ? '取消联网确认' : '停止回复' }}
                </button>
                <button v-else class="ai-workbench__button ai-workbench__button--primary" type="submit"
                        :disabled="!draft.trim() || busy || webNeedsConfirmation">
                  {{ isRunning ? '正在回复…' : '发送问题' }}
                  <el-icon aria-hidden="true">
                    <ArrowUp/>
                  </el-icon>
                </button>
              </div>
            </form>
          </div>
        </section>
      </section>

      <AgentSidePanel v-model="historyOpen" title="学习搭子历史会话" direction="ltr" size="min(326px, 90vw)"
                      @opened="historyRef?.scrollToActive()">
        <ChatHistory
            ref="historyRef"
            :groups="historyGroups"
            :active-session-id="currentSessionId"
            :busy="busy"
            :loading="isHistoryLoading"
            :error="historyError"
            @select="openConversation"
            @create="newConversation"
            @rename="renameSession"
            @delete="deleteSession"
            @retry="loadHistory()"
        />
      </AgentSidePanel>

      <AgentSidePanel v-model="settingsOpen" title="回答设置">
        <div class="partner-settings">
          <p>设置仅影响下一次回答，不会改变已经生成的内容。</p>
          <fieldset :disabled="isRunning">
            <legend>允许按需使用的数据源</legend>
            <label class="partner-check"><input v-model="includeRecentPractice" type="checkbox"> 我的练习记录</label>
            <label v-if="includeRecentPractice" class="partner-setting-field">
              <span>练习统计默认区间</span>
              <HaloSelect v-model="timeRangeDays" :disabled="isRunning" aria-label="练习统计默认区间">
                <el-option :value="3" label="近 3 天"/>
                <el-option :value="7" label="近 7 天"/>
                <el-option :value="14" label="近 14 天"/>
              </HaloSelect>
            </label>
            <label class="partner-check"><input v-model="includeQuestionRecommendations" type="checkbox"> 允许从题库找题</label>
            <label class="partner-check"><input v-model="enableRag" type="checkbox"> 知识库</label>
            <label v-if="enableRag" class="partner-setting-field">
              <span>知识库编号 <small>选填</small></span>
              <input
                  v-model.trim="knowledgeBaseId"
                  class="ai-workbench__control"
                  type="text"
                  inputmode="numeric"
                  placeholder="留空时自动选择"
                  :aria-invalid="!knowledgeIdValid"
                  :aria-describedby="knowledgeIdValid ? undefined : 'study-knowledge-id-error'"
              >
            </label>
            <p v-if="!knowledgeIdValid" id="study-knowledge-id-error" class="partner-settings__error" role="alert">
              请填写有效的数字编号，或留空自动选择。</p>
          </fieldset>
          <fieldset :disabled="isRunning">
            <legend>回复方式</legend>
            <label class="partner-check"><input v-model="useStreaming" type="checkbox"> 流式回复</label>
          </fieldset>
          <button class="ai-workbench__button ai-workbench__button--primary" type="button" :disabled="!knowledgeIdValid"
                  @click="settingsOpen = false">完成
          </button>
        </div>
      </AgentSidePanel>

      <AgentSidePanel v-model="traceOpen" title="运行轨迹">
        <StudyTrace :trace="currentTrace"/>
      </AgentSidePanel>
    </main>
  </div>
</template>

<script setup>
import HaloSelect from '@/components/HaloSelect.vue'
import {StudyStreamError} from '@/api/modules/ai/studyEventStream'
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch} from 'vue'
import {ArrowRight, ArrowUp, ChatLineRound, Clock, Operation, Setting} from '@element-plus/icons-vue'
import {useRoute} from 'vue-router'
import {renderAiMarkdown} from '@/utils/aiMarkdown'
import {
  confirmHaloStudyWeb,
  createHaloStudySession,
  deleteHaloStudySession,
  getHaloStudyCapabilities,
  getHaloStudyRunSteps,
  getHaloStudySession,
  getHaloStudySessions,
  runHaloStudy,
  runHaloStudyStream,
  updateHaloStudySessionTitle
} from '@/api/modules/ai/haloStudyAgent'
import {
  formatAgentTime,
  isAssistantMessage,
  isUserMessage,
  readStudyResourceId,
  readStudySubjectContext,
  runResultBody,
  userGoal
} from './agentPresentation'
import {buildStudyWebQuery, readStudyWebConfirmationId, readStudyWebScope} from './studyWeb'
import {useAgentSessions} from './useAgentSessions'
import AgentSidePanel from './components/AgentSidePanel.vue'
import AIToolHeader from './components/AIToolHeader.vue'
import ChatHistory from './components/ChatHistory.vue'
import StudyAnswer from './components/StudyAnswer.vue'
import StudyTrace from './components/StudyTrace.vue'

const route = useRoute()
const subjectContext = computed(() => readStudySubjectContext(route.query))
const {
  currentSession, currentSessionId, historyGroups, isHistoryLoading, historyError, isSelecting, sessionBusy,
  loadHistory, selectSession, createSession, renameSession, deleteSession, appendMessage, updateLastReply, syncAfterRun
} = useAgentSessions('学习搭子', {
  list: getHaloStudySessions,
  detail: getHaloStudySession,
  create: createHaloStudySession,
  rename: updateHaloStudySessionTitle,
  remove: deleteHaloStudySession
})

const draft = ref(subjectContext.value ? '给我这道题的一点提示，不要直接告诉我答案。' : '')
const inputRef = ref(null)
const threadRef = ref(null)
const historyRef = ref(null)
const historyOpen = ref(false)
const settingsOpen = ref(false)
const traceOpen = ref(false)
const isRunning = ref(false)
const streamController = shallowRef(null)
const useStreaming = ref(true)
const enableRag = ref(true)
const includeRecentPractice = ref(true)
const includeQuestionRecommendations = ref(true)
const includeCommunityContent = ref(false)
const attachQuestion = ref(true)
const attachedQuestion = computed(() => attachQuestion.value && includeQuestionRecommendations.value ? subjectContext.value : null)
const timeRangeDays = ref(7)
const knowledgeBaseId = ref('')
const tracesBySession = reactive(new Map())
const webEditorRef = ref(null)
const webCapabilityLoaded = ref(false)
const webQueryScope = ref('')
const webTerms = ref('')
const confirmedWebQuery = ref('')
const webConfirmationError = ref('')
const webConfirmationController = shallowRef(null)
let pageActive = true

const webQuery = computed(() => buildStudyWebQuery(webTerms.value, webQueryScope.value))
const webQueryConfirmed = computed(() => Boolean(webQuery.value && confirmedWebQuery.value === webQuery.value))
const webNeedsConfirmation = computed(() => Boolean(webTerms.value.trim() && !webQueryConfirmed.value))

const invalidateWebConfirmation = () => {
  confirmedWebQuery.value = ''
  webConfirmationError.value = ''
}
const resetWebRequest = () => {
  webTerms.value = ''
  invalidateWebConfirmation()
}

watch([webTerms, draft, webQueryScope], invalidateWebConfirmation, {flush: 'sync'})
watch(currentSessionId, () => {
  includeCommunityContent.value = false
  resetWebRequest()
})

const busy = computed(() => sessionBusy.value || isRunning.value)
const messages = computed(() => currentSession.value?.messages || [])
const latestUserIndex = computed(() => messages.value.findLastIndex(isUserMessage))
const latestStart = computed(() => latestUserIndex.value < 0 ? messages.value.length - 1 : latestUserIndex.value)
const currentTrace = computed(() => tracesBySession.get(currentSessionId.value) || null)
const knowledgeIdValid = computed(() => {
  if (!enableRag.value || !knowledgeBaseId.value) return true
  return Boolean(readStudyResourceId(knowledgeBaseId.value))
})

const sourceSummary = computed(() => {
  const sources = []
  if (includeRecentPractice.value) sources.push('练习记录')
  if (includeQuestionRecommendations.value) sources.push('题库')
  if (enableRag.value) sources.push('知识库')
  if (includeCommunityContent.value) sources.push('站内博客、社区动态')
  if (webQueryConfirmed.value) sources.push('本轮已确认的公开搜索词')
  return sources.length ? `按需参考：${sources.join('、')}` : '没有选用额外参考资料'
})

const quickPrompts = ref([
  '根据我最近的练习记录，推荐几道应该复习的题',
  '结合知识库资料，帮我复习 Spring Boot 自动配置',
  '我要准备 Java 后端面试，帮我制定三天学习计划'
])

const usePrompt = (prompt) => {
  if (busy.value) return
  draft.value = prompt
  inputRef.value?.focus()
}

const revealLatestTurn = async () => {
  await nextTick()
  const thread = threadRef.value
  const anchor = thread?.querySelector('.study-message--anchor')
  if (!thread || !anchor) return
  thread.scrollTop += anchor.getBoundingClientRect().top - thread.getBoundingClientRect().top - 16
}

const openConversation = async (sessionId) => {
  if (busy.value) return
  historyOpen.value = false
  if (await selectSession(sessionId)) await revealLatestTurn()
}

const newConversation = async () => {
  if (busy.value) return
  historyOpen.value = false
  if (await createSession()) draft.value = ''
}

const handleComposerKey = (event) => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  sendMessage()
}

const preventWebFieldSubmit = (event) => {
  if (!event.isComposing && event.keyCode !== 229) event.preventDefault()
}

const confirmWebQuery = () => {
  if (busy.value || !webQuery.value) return
  webConfirmationError.value = ''
  confirmedWebQuery.value = webQuery.value
}

const sendMessage = () => ask(draft.value, false, true)
const retryAnswer = () => ask(userGoal(messages.value[latestUserIndex.value]), true)
const stopReply = () => {
  webConfirmationController.value?.abort()
  streamController.value?.abort()
}

const regenerateAnswer = (index) => {
  const question = messages.value[index - 1]
  if (isUserMessage(question)) ask(userGoal(question))
}

const readTraceSteps = async (trace) => {
  if (!trace.runId || trace.steps.length) return
  try {
    const response = await getHaloStudyRunSteps(trace.runId)
    if (response.success && Array.isArray(response.data)) trace.steps = response.data
  } catch {
    // 回答可先阅读，轨迹查询失败不影响结果。
  }
}

const recordTraceStep = (trace, event) => {
  const stepNo = event.stepNo ?? trace.steps.length + 1
  const step = {
    stepNo,
    stepType: event.stepType || event.type.toUpperCase(),
    actionName: event.actionName,
    observation: event.observation,
    decisionSummary: event.decisionSummary || event.content,
    status: event.status,
    costTimeMs: event.costTimeMs
  }
  const index = trace.steps.findIndex(item => item.stepNo === stepNo)
  if (index >= 0) trace.steps.splice(index, 1, step)
  else trace.steps.push(step)
  trace.steps.sort((left, right) => Number(left.stepNo) - Number(right.stepNo))
}

const webTransportFailure = (error) => {
  const status = error.response?.status
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' || status === 408 || status === 504) return '联网确认超时。'
  if (status === 429) return '联网检索额度已达上限。'
  if (status === 403) return '没有本轮联网检索权限。'
  return '暂时无法确认联网检索。'
}

const requestWebConfirmation = async (sessionId, query, terms) => {
  const controller = new AbortController()
  webConfirmationController.value = controller
  const showFailure = (message) => {
    if (!pageActive) return
    webTerms.value = terms
    webConfirmationError.value = `${message} 未开始生成回答。请重新确认搜索词，或取消本轮联网后再发送。`
    if (webEditorRef.value) webEditorRef.value.open = true
  }
  try {
    const response = await confirmHaloStudyWeb({sessionId, query}, controller.signal)
    const id = readStudyWebConfirmationId(response)
    if (id && !controller.signal.aborted && pageActive) return id
    const message = typeof response?.message === 'string' ? response.message.trim().slice(0, 300) : ''
    showFailure(controller.signal.aborted ? '已取消联网确认。' : (message || '未收到有效的联网确认。'))
  } catch (error) {
    showFailure(controller.signal.aborted ? '已取消联网确认。' : webTransportFailure(error))
  } finally {
    webConfirmationController.value = null
  }
  return ''
}

const ask = async (text, retry = false, consumeDraft = false) => {
  const goal = String(text || '').trim()
  if (!goal || busy.value) return
  if (!consumeDraft) resetWebRequest()
  if (webNeedsConfirmation.value) {
    if (webEditorRef.value) webEditorRef.value.open = true
    return
  }
  if (!knowledgeIdValid.value) {
    settingsOpen.value = true
    return
  }

  // This consent is for the draft being sent, never for retrying or regenerating a past turn.
  const allowSiteContentThisTurn = consumeDraft && includeCommunityContent.value
  const approvedWebQuery = consumeDraft && webQueryConfirmed.value ? webQuery.value : ''
  const approvedWebTerms = webTerms.value
  includeCommunityContent.value = false
  invalidateWebConfirmation()
  isRunning.value = true
  let trace = null
  try {
    const session = currentSession.value || await createSession(goal)
    if (!session || !pageActive) return
    const sessionId = session.sessionId
    const payload = {
      sessionId,
      goal,
      ...attachedQuestion.value,
      knowledgeBaseId: enableRag.value && knowledgeBaseId.value ? readStudyResourceId(knowledgeBaseId.value) : null,
      enableRag: enableRag.value,
      includeRecentPractice: includeRecentPractice.value,
      includeQuestionRecommendations: includeQuestionRecommendations.value,
      includeCommunityContent: allowSiteContentThisTurn,
      recommendedSubjectLimit: 5,
      timeRangeDays: timeRangeDays.value,
      enableTrace: true
    }
    if (approvedWebQuery) {
      const confirmationId = await requestWebConfirmation(sessionId, approvedWebQuery, approvedWebTerms)
      if (!confirmationId || !pageActive) return
      payload.webConfirmationId = confirmationId
      payload.confirmedWebQuery = approvedWebQuery
    }

    trace = reactive({runId: '', steps: [], status: 'running'})
    tracesBySession.set(sessionId, trace)
    if (retry && isAssistantMessage(messages.value.at(-1))) {
      updateLastReply('正在重新准备回答…', 'pending')
    } else {
      if (!retry) appendMessage('user', goal)
      appendMessage('assistant', '正在准备回答…', {state: 'pending'})
    }
    if (consumeDraft) {
      draft.value = ''
      resetWebRequest()
      if (webEditorRef.value) webEditorRef.value.open = false
    }
    await revealLatestTurn()
    if (!pageActive) return
    const initialPosition = threadRef.value?.scrollTop

    let packet = null
    let streamText = ''
    let errorText = ''
    if (useStreaming.value) {
      const controller = new AbortController()
      streamController.value = controller
      try {
        await runHaloStudyStream(payload, (event) => {
          if (!event?.type) return
          if (event.runId) trace.runId = event.runId
          if (event.type === 'start') updateLastReply(event.content || '正在准备回答…', 'pending')
          else if (['plan', 'tool', 'rag', 'final'].includes(event.type)) recordTraceStep(trace, event)
          else if (event.type === 'chunk') {
            streamText += event.content || ''
            if (streamText.trim()) updateLastReply(streamText, 'streaming')
          } else if (event.type === 'done') {
            packet = event
            streamController.value = null
          } else if (event.type === 'error') errorText = event.content || '回答未完成。'
        }, {signal: controller.signal})
      } finally {
        streamController.value = null
      }
      if (!packet && !errorText) errorText = '回复中断。'
    } else {
      const response = await runHaloStudy(payload)
      if (!response?.success) errorText = response?.message || '回答未完成。'
      else {
        packet = response.data
        trace.runId = packet?.runId || ''
        if (Array.isArray(packet?.traceSteps)) trace.steps = packet.traceSteps
      }
    }

    if (errorText && approvedWebQuery) throw new StudyStreamError(errorText)
    if (errorText) throw new Error(errorText)
    const stayAtLatest = threadRef.value?.scrollTop === initialPosition
    const answer = runResultBody(packet) || streamText
    updateLastReply(answer, 'complete', packet?.structuredResult)
    trace.status = 'complete'
    if (stayAtLatest) await revealLatestTurn()
    const savedId = String(packet?.sessionId || sessionId)
    tracesBySession.set(savedId, trace)
    const sessionRefresh = answer ? syncAfterRun(savedId) : null
    await Promise.all([sessionRefresh, readTraceSteps(trace)])
    if (savedId !== sessionId && currentSessionId.value === savedId) tracesBySession.delete(sessionId)
  } catch (error) {
    const stopped = error.name === 'AbortError'
    if (trace) trace.status = stopped ? 'stopped' : 'failed'
    let failureText = error instanceof StudyStreamError ? error.message : '这次未能完成回答，可以使用原问题重试。'
    if (stopped) failureText = '已停止回复，可以使用原问题重试。'
    if (approvedWebQuery) failureText += ' 如需再次联网，请重新填写并确认搜索词。'
    updateLastReply(failureText, 'failed')
  } finally {
    isRunning.value = false
  }
}

const loadCapabilities = async () => {
  try {
    const response = await getHaloStudyCapabilities()
    if (!response?.success) return
    const prompts = response.data?.examplePrompts
    if (Array.isArray(prompts) && prompts.length) quickPrompts.value = prompts
    if (response.data?.webAvailable === true) webQueryScope.value = readStudyWebScope(response.data.webQueryScope)
  } catch {
    // 默认示例仍可用；未确认的联网能力按不可用处理。
  } finally {
    webCapabilityLoaded.value = true
  }
}

onMounted(async () => {
  const preferredId = typeof route.query.sessionId === 'string' ? route.query.sessionId : ''
  loadCapabilities()
  await loadHistory(preferredId, {selectLatest: !subjectContext.value})
  await revealLatestTurn()
})

onBeforeUnmount(() => {
  pageActive = false
  stopReply()
})
</script>

<style scoped>
.partner-workbench {
  grid-template-columns: 256px minmax(0, 1fr);
}

.partner-history {
  border-right: 1px solid var(--internal-panel-border);
}

.partner-stage {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-width: 0;
  min-height: 0;
}

.partner-stage__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 12px var(--workbench-padding);
  border-bottom: 1px solid var(--internal-panel-border);
}

.partner-title-copy {
  min-width: 0;
}

.partner-title-copy h1 {
  margin: 0 0 2px;
  font-size: 20px;
  line-height: 1.3;
}

.partner-title-copy p {
  overflow: hidden;
  color: var(--text-2);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.partner-tools {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 6px;
}

.partner-tools__count {
  color: var(--color-accent);
  font-size: 12px;
}

.partner-history-trigger {
  display: none;
}

.partner-thread {
  min-height: 0;
  padding: 18px var(--workbench-padding);
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}

.partner-thread:focus-visible {
  outline-offset: -2px;
}

.partner-column {
  width: 100%;
  max-width: 760px;
  margin-inline: auto;
}

.partner-status,
.partner-welcome p {
  color: var(--text-2);
  font-size: 14px;
}

.partner-welcome {
  max-width: 650px;
  margin: clamp(0px, 6vh, 54px) auto 12px;
  text-align: left;
}

.partner-welcome > .el-icon {
  color: var(--color-accent);
  font-size: 24px;
}

.partner-welcome h2 {
  margin: 3px 0 6px;
  font-size: clamp(22px, 3vw, 30px);
  line-height: 1.3;
}

.partner-prompts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
  margin-top: 14px;
}

.partner-prompts button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 44px;
  padding: 7px 9px;
  border: 1px solid var(--internal-panel-border-strong);
  border-radius: var(--radius-md);
  color: var(--text-1);
  font-size: 13px;
  line-height: 1.45;
  text-align: left;
}

.partner-prompts button:hover:not(:disabled) {
  border-color: var(--color-accent-subtle);
  background: var(--color-accent-light);
  color: var(--color-accent);
}

.partner-prompts button:disabled {
  cursor: default;
  opacity: 0.55;
}

.partner-prompts button .el-icon {
  flex: none;
  color: var(--color-accent);
}

.study-message {
  min-width: 0;
  overflow-wrap: anywhere;
}

.study-message + .study-message {
  margin-top: 18px;
}

.study-message--user {
  width: fit-content;
  max-width: min(100%, 36rem);
  margin-left: auto;
  padding: 8px 12px;
  border-radius: 12px 12px 4px 12px;
  background: var(--color-accent-light);
}

.study-message__byline {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 4px;
  color: var(--color-accent);
  font-size: 13px;
}

.study-message__byline span {
  color: var(--text-2);
  font-size: 11px;
}

.study-message__question {
  font-size: 14px;
}

.partner-dock {
  padding: 10px var(--workbench-padding) 13px;
  border-top: 1px solid var(--internal-panel-border);
  background: var(--internal-panel-bg-alt);
}

.partner-compose__permission {
  margin-bottom: 4px;
  font-size: 13px;
}

.partner-compose textarea {
  display: block;
  min-height: 48px;
  max-height: min(21dvh, 150px);
  field-sizing: content;
  resize: none;
}

.partner-web {
  margin-top: 6px;
  border: 1px solid var(--internal-panel-border);
  border-radius: var(--radius-md);
  background: var(--internal-panel-bg);
  font-size: 13px;
}

.partner-web summary {
  padding: 6px 9px;
  cursor: pointer;
  font-weight: 650;
}

.partner-web summary span {
  margin-left: 5px;
  color: var(--color-accent);
  font-size: 12px;
}

.partner-web__fields {
  display: grid;
  gap: 5px;
  padding: 0 9px 9px;
  color: var(--text-2);
}

.partner-web__fields label {
  color: var(--text-1);
  font-weight: 600;
}

.partner-web__preview {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.partner-web__preview bdi {
  color: var(--text-1);
}

.partner-web__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.partner-web__note,
.partner-web__error {
  margin-top: 5px;
  color: var(--text-2);
  font-size: 12px;
}

.partner-web__error {
  color: var(--color-error);
}

.partner-compose__tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  margin-top: 8px;
}

.partner-compose__tools p {
  color: var(--text-2);
  font-size: 12px;
  line-height: 1.45;
}

.partner-compose__tools button {
  flex: none;
}

.partner-settings {
  padding: 16px 18px 24px;
  font-size: 14px;
}

.partner-settings > p {
  margin-bottom: 14px;
  color: var(--text-2);
}

.partner-settings fieldset {
  display: grid;
  min-width: 0;
  gap: 8px;
  margin: 0 0 14px;
  padding: 10px 12px 12px;
  border: 1px solid var(--internal-panel-border-strong);
  border-radius: var(--radius-md);
}

.partner-settings legend {
  padding-inline: 4px;
  font-weight: 700;
}

.partner-check {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 26px;
}

.partner-check input {
  accent-color: var(--color-accent);
}

.partner-setting-field {
  display: grid;
  min-width: 0;
  gap: 4px;
  font-size: 13px;
}

.partner-setting-field small {
  color: var(--text-2);
  font-weight: 500;
}

.partner-settings__error {
  color: var(--color-error);
  font-size: 13px;
}

@media (max-width: 860px) {
  .partner-workbench {
    grid-template-columns: minmax(0, 1fr);
  }

  .partner-history {
    display: none;
  }

  .partner-history-trigger {
    display: inline-flex;
  }
}

@media (max-width: 560px) {
  .partner-stage__heading {
    align-items: flex-start;
    flex-direction: column;
    padding-block: 8px;
  }

  .partner-title-copy {
    max-width: 100%;
  }

  .partner-title-copy p {
    font-size: 12px;
  }

  .partner-tools {
    max-width: 100%;
  }

  .partner-tools button {
    min-height: 34px;
    padding-inline: 8px;
  }

  .partner-prompts {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
