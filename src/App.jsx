import { useEffect, useState } from 'react'
import './App.css'
import {
  supabase,
  getUserDeceasedMemberships,
  getAllDeceased,
  joinDeceasedMemberUpsert,
} from './lib/supabase.js'
import AuthScreen from './components/AuthScreen.jsx'
import Header from './components/Header.jsx'
import MyKhatmas from './components/MyKhatmas.jsx'
import DeceasedKhatmaPage from './components/DeceasedKhatmaPage.jsx'
import JoinedSidebar from './components/JoinedSidebar.jsx'
import AllKhatmasSidebar from './components/AllKhatmasSidebar.jsx'

const SELECTED_DECEASED_KEY = 'selectedDeceasedId'
const KHATMA_MODE_KEY = 'khatmaMode'

function App() {
  const [session, setSession] = useState(null)
  const [memberships, setMemberships] = useState([])
  const [allDeceased, setAllDeceased] = useState([])
  const [selectedDeceased, setSelectedDeceased] = useState(null)
  const [mode, setMode] = useState('empty')
  const [loading, setLoading] = useState(true)
  const [loadingAll, setLoadingAll] = useState(true)
  const [error, setError] = useState(null)
  const [loggingOut, setLoggingOut] = useState(false)

  const resolveSelectedDeceased = (membershipsData, savedSelectedId) => {
    const joinedDeceased = membershipsData.map((membership) => membership.deceased_people || membership)
    console.log('savedSelectedDeceasedId:', savedSelectedId)
    console.log('joinedDeceased:', joinedDeceased)

    let selected = null
    if (savedSelectedId) {
      selected = joinedDeceased.find((deceased) => deceased?.id === savedSelectedId)
    }

    if (selected) {
      console.log('resolved selected deceased:', selected)
      setSelectedDeceased(selected)
      setMode('khatma')
      return
    }

    if (savedSelectedId) {
      localStorage.removeItem(SELECTED_DECEASED_KEY)
      console.log('cleared stale selectedDeceasedId:', savedSelectedId)
    }

    if (joinedDeceased.length > 0) {
      const firstDeceased = joinedDeceased[0]
      setSelectedDeceased(firstDeceased)
      localStorage.setItem(SELECTED_DECEASED_KEY, firstDeceased.id)
      console.log('resolved selected deceased:', firstDeceased)
      setMode('khatma')
      return
    }

    setSelectedDeceased(null)
    setMode('empty')
  }

  const loadMemberships = async (userId, savedSelectedId = null) => {
    if (!userId) {
      console.warn('loadMemberships called without user id')
      setMemberships([])
      setLoading(false)
      return
    }

    console.log('[AUTH] user:', userId)
    setLoading(true)
    setError(null)

    try {
      const data = await getUserDeceasedMemberships(userId)
      console.log('[JOINED] raw:', data)
      const membershipsData = data || []
      console.log('[JOINED] mapped:', membershipsData)
      setMemberships(membershipsData)
      resolveSelectedDeceased(membershipsData, savedSelectedId)
    } catch (loadError) {
      console.error('Failed to load memberships:', loadError)
      setError(loadError.message || 'حدث خطأ أثناء تحميل ختماتك')
      setMemberships([])
      setSelectedDeceased(null)
      setMode('empty')
    } finally {
      setLoading(false)
    }
  }

  const fetchAllDeceased = async () => {
    if (!session?.user?.id) {
      return
    }

    setLoadingAll(true)
    try {
      const data = await getAllDeceased()
      console.log('[ALL KHATMAS] raw:', data)
      setAllDeceased(data || [])
    } catch (fetchError) {
      console.error('[ALL KHATMAS] error:', fetchError)
      setAllDeceased([])
    } finally {
      setLoadingAll(false)
    }
  }

  const refreshMemberships = async () => {
    if (!session?.user?.id) {
      return
    }
    const savedSelectedId = localStorage.getItem(SELECTED_DECEASED_KEY)
    await Promise.all([loadMemberships(session.user.id, savedSelectedId), fetchAllDeceased()])
  }

  const handleJoinFromAll = async (person) => {
    if (!session?.user?.id || !person?.id) {
      return
    }

    console.log('[JOIN FROM ALL] person:', person)
    setLoading(true)
    setError(null)

    try {
      await joinDeceasedMemberUpsert(session.user.id, person.id, 'member')
      await refreshMemberships()
      handleOpenDeceased(person)
      setMode('khatma')
    } catch (joinError) {
      console.error('Failed to join from all khatmas:', joinError)
      setError(joinError.message || 'حدث خطأ أثناء الانضمام إلى الختمة')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const initializeAuth = async () => {
      setLoading(true)
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession()

      console.log('Initial auth session:', session)
      if (error) {
        console.error('getSession error:', error)
        setError(error.message)
      }

      setSession(session || null)
      setError(null)
      if (!session) {
        setMode('empty')
        setMemberships([])
        setSelectedDeceased(null)
      }
      setLoading(false)
    }

    initializeAuth()

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('[AUTH] state changed:', event, session)
      setSession(session || null)
      setError(null)

      if (event === 'SIGNED_OUT') {
        localStorage.removeItem(SELECTED_DECEASED_KEY)
        localStorage.removeItem(KHATMA_MODE_KEY)
        setSelectedDeceased(null)
        setMemberships([])
        setMode('empty')
        setLoading(false)
      }
    })

    return () => authListener?.subscription?.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user?.id) {
      return
    }

    const savedSelectedId = localStorage.getItem(SELECTED_DECEASED_KEY)
    loadMemberships(session.user.id, savedSelectedId)
    fetchAllDeceased()
  }, [session?.user?.id])


  const handleLogout = async () => {
    try {
      console.log('[LOGOUT] clicked')
      setLoggingOut(true)
      localStorage.removeItem(SELECTED_DECEASED_KEY)
      localStorage.removeItem(KHATMA_MODE_KEY)
      setSelectedDeceased(null)
      setMemberships([])
      setMode('empty')
      setError(null)

      const { error: logoutError } = await supabase.auth.signOut()
      if (logoutError) {
        console.error('Logout error:', logoutError)
        alert('حدث خطأ أثناء تسجيل الخروج')
        return
      }

      setSession(null)
    } catch (err) {
      console.error('Unexpected logout error:', err)
      alert('حدث خطأ غير متوقع أثناء تسجيل الخروج')
    } finally {
      setLoggingOut(false)
    }
  }

  const handleOpenDeceased = (deceased) => {
    setSelectedDeceased(deceased)
    setMode('khatma')
    if (deceased?.id) {
      localStorage.setItem(SELECTED_DECEASED_KEY, deceased.id)
    }
  }

  const handleBack = () => {
    setSelectedDeceased(null)
    setMode('khatma')
  }

  const openSearch = () => {
    setSelectedDeceased(null)
    setMode('search')
  }

  const openCreate = () => {
    setSelectedDeceased(null)
    setMode('create')
  }

  return (
    <div className="app-shell" dir="rtl">
      {session && (
        <Header
          deceasedName={selectedDeceased?.name}
          user={session?.user}
          onLogout={handleLogout}
        />
      )}

      {!loading && !session && <main className="page-content"><AuthScreen /></main>}

      {session && (
        <div className="app-layout">
          <AllKhatmasSidebar
            allDeceased={allDeceased}
            joinedDeceased={memberships}
            selectedDeceased={selectedDeceased}
            loadingAll={loadingAll}
            onJoin={handleJoinFromAll}
            onOpen={handleOpenDeceased}
          />

          <main className="main-content">
            {loading && session && <div className="loading-card">جاري تحميل الختمات...</div>}

            {!loading && mode === 'search' && (
              <MyKhatmas
                user={session.user}
                memberships={memberships}
                loading={loading}
                error={error}
                mode="search"
                onModeChange={setMode}
                onOpen={handleOpenDeceased}
                onLogout={handleLogout}
                onRefreshMemberships={refreshMemberships}
              />
            )}

            {!loading && mode === 'create' && (
              <MyKhatmas
                user={session.user}
                memberships={memberships}
                loading={loading}
                error={error}
                mode="create"
                onModeChange={setMode}
                onOpen={handleOpenDeceased}
                onLogout={handleLogout}
                onRefreshMemberships={refreshMemberships}
              />
            )}

            {!loading && (mode === 'khatma' || mode === 'empty') && !selectedDeceased && memberships.length === 0 && (
              <div className="empty-state empty-state--actions">
                <div>
                  <h2>لا توجد ختمات مرتبطة بحسابك حتى الآن</h2>
                  <p>استخدم أزرار البحث أو الإنشاء في قائمة ختماتي.</p>
                </div>
              </div>
            )}

            {!loading && (mode === 'khatma' || mode === 'empty') && !selectedDeceased && memberships.length > 0 && (
              <div className="loading-card">جاري فتح الختمة...</div>
            )}

            {!loading && selectedDeceased && (
              <DeceasedKhatmaPage deceased={selectedDeceased} session={session} onBack={handleBack} />
            )}
          </main>

          <JoinedSidebar
            joinedDeceased={memberships}
            loadingJoined={loading}
            selectedDeceased={selectedDeceased}
            onSelectDeceased={handleOpenDeceased}
            onSearchOpen={openSearch}
            onCreateOpen={openCreate}
          />
        </div>
      )}
    </div>
  )
}

export default App
