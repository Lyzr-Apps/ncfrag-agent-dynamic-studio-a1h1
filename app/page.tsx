'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiSend, FiBook, FiTarget, FiFileText, FiTrash2, FiMenu, FiX, FiChevronDown, FiChevronUp, FiMessageCircle, FiLayers, FiClock, FiCheckCircle, FiBookOpen, FiArrowRight } from 'react-icons/fi'

// --- Constants ---
const AGENT_ID = '69916c349f359fed2b606ef7'
const RAG_ID = '69916c23869797813b0922ff'

// --- Types ---
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  keyPoints?: string[];
  sources?: string[];
  suggestedFollowups?: string[];
  timestamp: Date;
}

interface TopicCategory {
  id: string;
  title: string;
  description: string;
  icon: 'book' | 'layers' | 'target' | 'filetext';
  starterQuestion: string;
}

// --- Topic Categories ---
const TOPIC_CATEGORIES: TopicCategory[] = [
  {
    id: 'curriculum',
    title: 'Curriculum Standards',
    description: 'Explore NCF curriculum frameworks and content standards',
    icon: 'book',
    starterQuestion: 'What are the key curriculum standards outlined in the National Curriculum Framework?',
  },
  {
    id: 'pedagogy',
    title: 'Pedagogical Approaches',
    description: 'Teaching methods and instructional strategies from NCF',
    icon: 'layers',
    starterQuestion: 'What pedagogical approaches does the NCF recommend for effective teaching?',
  },
  {
    id: 'outcomes',
    title: 'Learning Outcomes',
    description: 'Expected learning outcomes and competencies',
    icon: 'target',
    starterQuestion: 'How are learning outcomes defined and structured in the NCF?',
  },
  {
    id: 'assessment',
    title: 'Assessment Guidelines',
    description: 'Evaluation methods and assessment practices in NCF',
    icon: 'filetext',
    starterQuestion: 'What assessment guidelines does the NCF provide for evaluating student learning?',
  },
]

// --- Starter Queries ---
const STARTER_QUERIES = [
  { text: 'What are the key curriculum standards in NCF?', icon: 'book' as const },
  { text: 'What pedagogical approaches does NCF recommend?', icon: 'layers' as const },
  { text: 'How are learning outcomes defined in NCF?', icon: 'target' as const },
  { text: 'What assessment guidelines does NCF provide?', icon: 'filetext' as const },
]

// --- Sample Data ---
const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 'sample_1',
    role: 'user',
    content: 'What are the key curriculum standards outlined in the National Curriculum Framework?',
    timestamp: new Date(),
  },
  {
    id: 'sample_2',
    role: 'assistant',
    content: 'The National Curriculum Framework (NCF) outlines several key curriculum standards that guide educational practices across India. The framework emphasizes a holistic and integrated approach to education, moving away from rote learning toward understanding and application of knowledge.\n\n**Core Principles:**\n\nThe NCF establishes curriculum standards based on the following foundational principles:\n\n1. **Connecting knowledge to life outside the school** - ensuring relevance of education to everyday experiences\n2. **Enriching the curriculum beyond textbooks** - incorporating diverse learning resources and experiential learning\n3. **Making examinations more flexible and integrated** - shifting from memorization to competency-based assessment\n4. **Nurturing an overriding identity** - fostering democratic values while respecting diversity',
    keyPoints: [
      'NCF promotes holistic and integrated education over rote learning',
      'Curriculum standards are organized around foundational literacy, numeracy, and 21st-century skills',
      'The framework emphasizes connecting classroom knowledge to real-world applications',
      'Standards cover cognitive, affective, and psychomotor domains of learning',
      'Subject-specific standards are aligned with age-appropriate learning progressions',
    ],
    sources: [
      'NCF 2023 - Chapter 3: Curricular Areas and Standards',
      'NCF 2023 - Chapter 1: Vision and Principles',
      'NCF Position Paper on Curriculum Renewal',
    ],
    suggestedFollowups: [
      'How does NCF define foundational literacy and numeracy standards?',
      'What are the stage-specific curriculum expectations in NCF?',
      'How does NCF integrate 21st-century skills into curriculum standards?',
    ],
    timestamp: new Date(),
  },
  {
    id: 'sample_3',
    role: 'user',
    content: 'How does NCF integrate 21st-century skills into curriculum standards?',
    timestamp: new Date(),
  },
  {
    id: 'sample_4',
    role: 'assistant',
    content: 'The NCF integrates 21st-century skills through a comprehensive competency-based framework that permeates all subject areas and stages of education.\n\n**Key Integration Strategies:**\n\nThe framework identifies critical thinking, creativity, collaboration, and communication as cross-cutting competencies that must be woven into every curricular area rather than taught as separate subjects.\n\n**Implementation Approaches:**\n\n- Project-based learning activities that require students to apply multiple skills simultaneously\n- Collaborative group work structures that develop teamwork and communication\n- Problem-solving scenarios rooted in real-world contexts\n- Digital literacy integration across subject areas\n- Assessment methods that evaluate competency demonstration rather than content recall',
    keyPoints: [
      'Critical thinking, creativity, collaboration, and communication are core 21st-century skills in NCF',
      'Skills are integrated across all subjects rather than taught in isolation',
      'Project-based and experiential learning are primary delivery methods',
      'Digital literacy is embedded as a cross-cutting theme',
      'Assessment reforms support competency-based evaluation',
    ],
    sources: [
      'NCF 2023 - Chapter 5: 21st Century Competencies',
      'NCF 2023 - Chapter 7: Pedagogy and Assessment',
    ],
    suggestedFollowups: [
      'What specific digital literacy standards does NCF prescribe?',
      'How should teachers assess 21st-century skills according to NCF?',
      'What training does NCF recommend for teachers on competency-based education?',
    ],
    timestamp: new Date(),
  },
]

// --- Icon Component ---
function TopicIcon({ icon, className }: { icon: string; className?: string }) {
  const cls = className || 'w-5 h-5'
  switch (icon) {
    case 'book':
      return <FiBook className={cls} />
    case 'layers':
      return <FiLayers className={cls} />
    case 'target':
      return <FiTarget className={cls} />
    case 'filetext':
      return <FiFileText className={cls} />
    default:
      return <FiBookOpen className={cls} />
  }
}

// --- Markdown Renderer ---
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 font-serif tracking-wide">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 font-serif tracking-wide">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 font-serif tracking-wide">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm leading-relaxed">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

// --- Typing Indicator ---
function TypingIndicator() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground">
        <FiBookOpen className="w-4 h-4" />
      </div>
      <div className="bg-card border border-border/20 rounded-2xl rounded-tl-sm px-5 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

// --- User Message Bubble ---
function UserBubble({ message }: { message: ChatMessage }) {
  return (
    <div className="flex justify-end px-4 py-2">
      <div className="max-w-[80%] md:max-w-[70%]">
        <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-5 py-3 shadow-sm">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
        </div>
        <div className="flex justify-end mt-1 pr-1">
          <span className="text-xs text-muted-foreground">
            {message.timestamp instanceof Date ? message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
          </span>
        </div>
      </div>
    </div>
  )
}

// --- Assistant Message Bubble ---
function AssistantBubble({
  message,
  isSourceExpanded,
  onToggleSources,
  onFollowupClick,
}: {
  message: ChatMessage;
  isSourceExpanded: boolean;
  onToggleSources: () => void;
  onFollowupClick: (text: string) => void;
}) {
  const keyPoints = Array.isArray(message.keyPoints) ? message.keyPoints : []
  const sources = Array.isArray(message.sources) ? message.sources : []
  const followups = Array.isArray(message.suggestedFollowups) ? message.suggestedFollowups : []

  return (
    <div className="flex items-start gap-3 px-4 py-2">
      <div className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground mt-1">
        <FiBookOpen className="w-4 h-4" />
      </div>
      <div className="max-w-[85%] md:max-w-[75%] space-y-3">
        {/* Main answer */}
        <div className="bg-card border border-border/20 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
          <div className="text-card-foreground">
            {renderMarkdown(message.content)}
          </div>
        </div>

        {/* Key Points */}
        {keyPoints.length > 0 && (
          <div className="bg-card border border-border/20 rounded-xl px-5 py-4 shadow-sm">
            <h4 className="flex items-center gap-2 font-semibold text-sm text-card-foreground mb-3 font-serif tracking-wide">
              <FiCheckCircle className="w-4 h-4 text-accent-foreground" style={{ color: 'hsl(43, 75%, 38%)' }} />
              Key Points
            </h4>
            <ul className="space-y-2">
              {keyPoints.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-card-foreground leading-relaxed">
                  <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-primary mt-1.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Sources accordion */}
        {sources.length > 0 && (
          <div className="bg-card border border-border/20 rounded-xl overflow-hidden shadow-sm">
            <button
              onClick={onToggleSources}
              className="w-full flex items-center justify-between px-5 py-3 text-sm font-medium text-card-foreground hover:bg-secondary/50 transition-colors"
            >
              <span className="flex items-center gap-2 font-serif tracking-wide">
                <FiBook className="w-4 h-4 text-muted-foreground" />
                View Sources ({sources.length})
              </span>
              {isSourceExpanded ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
            </button>
            {isSourceExpanded && (
              <div className="px-5 pb-4 border-t border-border/10">
                <ul className="space-y-2 mt-3">
                  {sources.map((source, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground leading-relaxed">
                      <FiFileText className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                      <span>{source}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Suggested Follow-ups */}
        {followups.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {followups.map((followup, idx) => (
              <button
                key={idx}
                onClick={() => onFollowupClick(followup)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-secondary text-secondary-foreground hover:bg-secondary/70 border border-border/20 transition-colors"
              >
                <FiArrowRight className="w-3 h-3" />
                <span className="truncate max-w-[250px]">{followup}</span>
              </button>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <div className="pl-1">
          <span className="text-xs text-muted-foreground">
            {message.timestamp instanceof Date ? message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
          </span>
        </div>
      </div>
    </div>
  )
}

// --- Welcome Screen ---
function WelcomeScreen({ onQueryClick }: { onQueryClick: (text: string) => void }) {
  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full text-center space-y-8">
        <div className="space-y-3">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <FiBookOpen className="w-8 h-8 text-primary" />
            </div>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold font-serif tracking-wide text-foreground">
            Welcome to NCF Educator Assistant
          </h2>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed max-w-lg mx-auto">
            Your comprehensive guide to the National Curriculum Framework. Ask questions about curriculum standards, pedagogical approaches, learning outcomes, and assessment guidelines.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-xl mx-auto">
          {STARTER_QUERIES.map((query, idx) => (
            <button
              key={idx}
              onClick={() => onQueryClick(query.text)}
              className="flex items-start gap-3 p-4 rounded-xl bg-card border border-border/20 shadow-sm hover:shadow-md hover:border-primary/30 text-left transition-all duration-200 group"
            >
              <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <TopicIcon icon={query.icon} className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm text-card-foreground leading-relaxed">{query.text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// --- Sidebar ---
function Sidebar({
  isOpen,
  onClose,
  onQueryClick,
  recentQueries,
  showSample,
  onToggleSample,
}: {
  isOpen: boolean;
  onClose: () => void;
  onQueryClick: (text: string) => void;
  recentQueries: string[];
  showSample: boolean;
  onToggleSample: () => void;
}) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed md:relative z-40 top-0 left-0 h-full w-72 bg-card border-r border-border/20 flex flex-col transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden md:border-0'}`}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between p-4 border-b border-border/10">
          <h3 className="font-semibold text-sm font-serif tracking-wide text-foreground">Topics</h3>
          <button onClick={onClose} className="md:hidden p-1 rounded-lg hover:bg-secondary/50 transition-colors">
            <FiX className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Sample data toggle */}
        <div className="px-4 pt-4 pb-2">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Sample Data</span>
            <div
              onClick={onToggleSample}
              className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${showSample ? 'bg-primary' : 'bg-muted'}`}
            >
              <div
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${showSample ? 'translate-x-5' : 'translate-x-0.5'}`}
              />
            </div>
          </label>
        </div>

        {/* Topic Categories */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Explore Topics</p>
          {TOPIC_CATEGORIES.map((category) => (
            <button
              key={category.id}
              onClick={() => {
                onQueryClick(category.starterQuestion)
                onClose()
              }}
              className="w-full flex items-start gap-3 p-3 rounded-xl bg-background hover:bg-secondary/50 border border-border/10 hover:border-primary/20 text-left transition-all duration-200 group"
            >
              <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <TopicIcon icon={category.icon} className="w-4 h-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{category.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed line-clamp-2">{category.description}</p>
              </div>
            </button>
          ))}

          {/* Recent Queries */}
          {recentQueries.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Recent Queries</p>
              <div className="space-y-1.5">
                {recentQueries.map((query, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      onQueryClick(query)
                      onClose()
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors truncate"
                  >
                    <FiClock className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{query}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Agent Info */}
        <div className="p-4 border-t border-border/10">
          <div className="rounded-xl bg-background p-3 space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Powered By</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-xs text-foreground font-medium">NCF Advisor Agent</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Searches NCF knowledge base to answer educator queries about curriculum standards and pedagogical practices.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}

// --- Main Page ---
export default function Page() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({})
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sessionId] = useState(() => 'session_' + Date.now().toString())
  const chatEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Derive display messages
  const displayMessages = showSample && messages.length === 0 ? SAMPLE_MESSAGES : messages

  // Derive recent queries from actual messages
  const recentQueries = messages
    .filter((m) => m.role === 'user')
    .map((m) => m.content)
    .slice(-5)

  // Auto scroll
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [displayMessages, isLoading])

  // Auto-resize textarea
  const adjustTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      const maxHeight = 120
      textarea.style.height = Math.min(textarea.scrollHeight, maxHeight) + 'px'
    }
  }, [])

  useEffect(() => {
    adjustTextareaHeight()
  }, [inputValue, adjustTextareaHeight])

  // Send message
  const sendMessage = useCallback(async (message: string) => {
    if (!message.trim() || isLoading) return

    // If sample data is on and no real messages, turn it off
    if (showSample && messages.length === 0) {
      setShowSample(false)
    }

    const userMessage: ChatMessage = {
      id: 'msg_' + Date.now().toString(),
      role: 'user',
      content: message.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(message.trim(), AGENT_ID, { session_id: sessionId })

      let parsed: Record<string, unknown> = {}
      if (result.success && result.response?.result) {
        let data: unknown = result.response.result
        if (typeof data === 'string') {
          try { data = JSON.parse(data) } catch { data = { answer: data } }
        }
        if (typeof data === 'string') {
          try { data = JSON.parse(data) } catch { data = { answer: data } }
        }
        parsed = (data && typeof data === 'object' && !Array.isArray(data)) ? data as Record<string, unknown> : { answer: String(data ?? '') }
      } else {
        parsed = { answer: result.response?.message || result.error || 'Sorry, I could not process your request.' }
      }

      const assistantMessage: ChatMessage = {
        id: 'msg_' + Date.now().toString() + '_resp',
        role: 'assistant',
        content: (typeof parsed.answer === 'string' ? parsed.answer : '') || 'No response received.',
        keyPoints: Array.isArray(parsed.key_points) ? (parsed.key_points as string[]) : [],
        sources: Array.isArray(parsed.sources) ? (parsed.sources as string[]) : [],
        suggestedFollowups: Array.isArray(parsed.suggested_followups) ? (parsed.suggested_followups as string[]) : [],
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch {
      const errorMessage: ChatMessage = {
        id: 'msg_' + Date.now().toString() + '_err',
        role: 'assistant',
        content: 'An error occurred while processing your request. Please try again.',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [isLoading, showSample, messages.length, sessionId])

  // Handle follow-up click
  const handleFollowupClick = useCallback((text: string) => {
    if (showSample && messages.length === 0) {
      setShowSample(false)
    }
    sendMessage(text)
  }, [sendMessage, showSample, messages.length])

  // Handle keyboard
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(inputValue)
    }
  }, [inputValue, sendMessage])

  // Toggle sources
  const toggleSources = useCallback((messageId: string) => {
    setExpandedSources((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }))
  }, [])

  // Clear chat
  const clearChat = useCallback(() => {
    setMessages([])
    setExpandedSources({})
    setShowSample(false)
  }, [])

  // Toggle sample
  const toggleSample = useCallback(() => {
    setShowSample((prev) => !prev)
  }, [])

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onQueryClick={handleFollowupClick}
        recentQueries={recentQueries}
        showSample={showSample}
        onToggleSample={toggleSample}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between px-4 md:px-6 py-3 border-b border-border/20 bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg hover:bg-secondary/50 transition-colors"
              aria-label="Open sidebar"
            >
              <FiMenu className="w-5 h-5 text-foreground" />
            </button>
            <div>
              <h1 className="text-lg md:text-xl font-bold font-serif tracking-wide text-foreground">
                NCF Educator Assistant
              </h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                Powered by National Curriculum Framework
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeAgentId && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/20">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                Processing
              </span>
            )}
            <button
              onClick={clearChat}
              disabled={messages.length === 0 && !showSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <FiTrash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Clear Chat</span>
            </button>
          </div>
        </header>

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto">
          {displayMessages.length === 0 ? (
            <WelcomeScreen onQueryClick={handleFollowupClick} />
          ) : (
            <div className="max-w-4xl mx-auto py-4 space-y-1">
              {displayMessages.map((message) =>
                message.role === 'user' ? (
                  <UserBubble key={message.id} message={message} />
                ) : (
                  <AssistantBubble
                    key={message.id}
                    message={message}
                    isSourceExpanded={!!expandedSources[message.id]}
                    onToggleSources={() => toggleSources(message.id)}
                    onFollowupClick={handleFollowupClick}
                  />
                )
              )}
              {isLoading && <TypingIndicator />}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* Input bar */}
        <div className="border-t border-border/20 bg-card/50 backdrop-blur-sm p-3 md:p-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-end gap-2 bg-background border border-input rounded-2xl px-4 py-2 shadow-sm focus-within:ring-2 focus-within:ring-ring/30 focus-within:border-primary/50 transition-all">
              <FiMessageCircle className="w-5 h-5 text-muted-foreground mb-2 flex-shrink-0 hidden sm:block" />
              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about NCF curriculum standards, teaching methods..."
                rows={1}
                className="flex-1 bg-transparent border-0 outline-none resize-none text-sm text-foreground placeholder:text-muted-foreground leading-relaxed py-1.5"
              />
              <button
                onClick={() => sendMessage(inputValue)}
                disabled={!inputValue.trim() || isLoading}
                className="flex-shrink-0 w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 mb-0.5"
                aria-label="Send message"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                ) : (
                  <FiSend className="w-4 h-4" />
                )}
              </button>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
