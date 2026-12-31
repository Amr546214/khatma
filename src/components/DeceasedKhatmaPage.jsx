import { useEffect, useMemo, useState } from 'react'
import PartCard from './PartCard.jsx'
import DuasSection from './DuasSection.jsx'
import { getDeceasedImage } from '../lib/deceased.js'
import {
  completeReservedPart,
  getActiveKhatmaByDeceased,
  getKhatmaParts,
  reservePartForUser,
} from '../lib/supabase.js'
import Avatar from './Avatar.jsx'

function DeceasedKhatmaPage({ deceased, session, onBack }) {
  const [khatma, setKhatma] = useState(null)
  const [parts, setParts] = useState([])
  const [activeTab, setActiveTab] = useState('khatma')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const currentUserId = session?.user?.id
  const currentUserName = session?.user?.user_metadata?.full_name || session?.user?.email

  const loadKhatma = async () => {
    setLoading(true)
    setError(null)

    try {
      const active = await getActiveKhatmaByDeceased(deceased.id)
      if (!active) {
        setKhatma(null)
        setParts([])
        return
      }

      const partList = await getKhatmaParts(active.id)
      setKhatma(active)
      setParts(partList)
    } catch (loadError) {
      setError(loadError.message || 'حدث خطأ أثناء تحميل الختمة.')
      setKhatma(null)
      setParts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadKhatma()
  }, [deceased])

  useEffect(() => {
    setActiveTab('khatma')
  }, [deceased?.id])

  const handleReserve = async (part) => {
    setLoading(true)
    setError(null)

    try {
      await reservePartForUser(part.id, currentUserId, currentUserName)
      setToast('تم حجز الجزء بنجاح')
      await loadKhatma()
    } catch (reserveError) {
      setError(reserveError.message || 'تعذر حجز الجزء. حاول مرة أخرى.')
    } finally {
      setLoading(false)
    }
  }

  const handleComplete = async (part) => {
    setLoading(true)
    setError(null)

    try {
      await completeReservedPart(part.id, currentUserId)
      setToast('تمت قراءة الجزء بنجاح')
      await loadKhatma()
    } catch (completeError) {
      setError(completeError.message || 'تعذر تحديث حالة الجزء.')
    } finally {
      setLoading(false)
    }
  }

  const completedCount = useMemo(
    () => parts.filter((part) => part.status === 'completed').length,
    [parts],
  )

  return (
    <div className="khatma-page">
      <div className="page-top-bar page-top-bar--khatma">
        <div>
          <p className="eyebrow">الختمة الخاصة بك</p>
          <h1>{deceased.name}</h1>
          <p className="section-description">الجزء النشط مرتبطة بالشخص المختار والختمة النشطة فقط.</p>
        </div>
        <div className="khatma-actions">
          <button type="button" className="secondary-button" onClick={onBack}>
            العودة
          </button>
        </div>
      </div>

      <div className="khatma-summary-card">
        <div className="khatma-header-row">
          <Avatar
            src={deceased.image_url}
            name={deceased.name}
            size="lg"
            className="khatma-avatar"
          />
          <div>
            <p className="eyebrow">المرحوم</p>
            <h2>{deceased.name}</h2>
            <p className="summary-value">{completedCount} / {parts.length || 30} جزء مكتمل</p>
          </div>
        </div>
      </div>

      {loading && <div className="status-message loading">جاري تحميل الختمة...</div>}
      {error && !loading && <div className="status-message error">{error}</div>}

      {!loading && !error && !khatma && (
        <div className="empty-state">
          لا توجد ختمة نشطة مرتبطة بهذا الشخص الآن.
        </div>
      )}

      {!loading && !error && khatma && (
        <>
          <div className="khatma-tabs">
            <button
              type="button"
              className={`tab-button ${activeTab === 'khatma' ? 'active' : ''}`}
              onClick={() => setActiveTab('khatma')}
            >
              الختمة
            </button>
            <button
              type="button"
              className={`tab-button ${activeTab === 'duas' ? 'active' : ''}`}
              onClick={() => setActiveTab('duas')}
            >
              الأدعية
            </button>
          </div>

          {activeTab === 'khatma' && (
            <section className="khatma-section">
              <div className="section-header">
                <div>
                  <p className="eyebrow">ختمة رقم {khatma.khatma_number || '؟'}</p>
                  <h2>أجزاء الختمة</h2>
                  <p className="section-description">
                    اختر الجزء المتاح أو أكمل الجزء الذي حجزته سابقًا.
                  </p>
                </div>
              </div>

              <div className="parts-grid">
                {parts.map((part) => (
                  <PartCard
                    key={part.id}
                    part={part}
                    currentUserId={currentUserId}
                    onReserve={() => handleReserve(part)}
                    onComplete={() => handleComplete(part)}
                  />
                ))}
              </div>
            </section>
          )}

          {activeTab === 'duas' && (
            <section className="duas-section">
              <DuasSection deceasedId={deceased.id} />
            </section>
          )}
        </>
      )}

      {toast && <div className="toast-message">{toast}</div>}
    </div>
  )
}

export default DeceasedKhatmaPage
