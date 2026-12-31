import { useEffect, useMemo, useState } from 'react'
import {
  getDuas,
  getDeceasedDuaCounts,
  incrementDeceasedDuaCounter,
} from '../lib/supabase.js'

const FALLBACK_DUAS = [
  {
    id: 'fallback-1',
    title: 'اللهم اغفر للميت',
    content:
      'اللهم اغفر له وارحمه، وعافه واعف عنه، وأكرم نزله، ووسع مدخله، واغسله بالماء والثلج والبرد.',
    deceasedCounter: 0,
  },
]

function DuasSection({ deceasedId }) {
  const [duas, setDuas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [savingIds, setSavingIds] = useState({})
  const [isFallback, setIsFallback] = useState(false)

  useEffect(() => {
    const fetchDuas = async () => {
      if (!deceasedId) {
        setDuas([])
        setLoading(false)
        return
      }

      setLoading(true)
      setError(null)

      try {
        const [duasData, counts] = await Promise.all([
          getDuas(),
          getDeceasedDuaCounts(deceasedId),
        ])

        const countMap = new Map(
          counts.map((item) => [item.dua_id, Number(item.counter) || 0]),
        )

        const mergedDuas = duasData.map((item) => ({
          ...item,
          deceasedCounter: countMap.get(item.id) || 0,
        }))

        if (!mergedDuas || mergedDuas.length === 0) {
          setDuas(FALLBACK_DUAS)
          setIsFallback(true)
          return
        }

        setDuas(mergedDuas)
        setIsFallback(false)
      } catch (fetchError) {
        setError('تعذر تحميل الأدعية الخاصة بالمتوفى. سيتم عرض المحتوى الافتراضي.')
        setDuas(FALLBACK_DUAS)
        setIsFallback(true)
      } finally {
        setLoading(false)
      }
    }

    setDuas([])
    setIsFallback(false)
    fetchDuas()
  }, [deceasedId])

  const totalCounter = useMemo(
    () => duas.reduce((sum, dua) => sum + (Number(dua.deceasedCounter) || 0), 0),
    [duas],
  )

  const handleReadDua = async (duaId) => {
    if (!deceasedId || savingIds[duaId] || isFallback) {
      return
    }

    const currentDua = duas.find((dua) => dua.id === duaId)
    const previousCount = Number(currentDua?.deceasedCounter || 0)

    setSavingIds((prev) => ({ ...prev, [duaId]: true }))
    setDuas((prev) =>
      prev.map((dua) =>
        dua.id === duaId
          ? { ...dua, deceasedCounter: Number(dua.deceasedCounter || 0) + 1 }
          : dua,
      ),
    )
    setError(null)

    try {
      await incrementDeceasedDuaCounter(deceasedId, duaId)

      const counts = await getDeceasedDuaCounts(deceasedId)
      const countMap = new Map(
        counts.map((item) => [item.dua_id, Number(item.counter) || 0]),
      )

      setDuas((prev) =>
        prev.map((dua) => ({
          ...dua,
          deceasedCounter: countMap.get(dua.id) ?? Number(dua.deceasedCounter || 0),
        })),
      )
    } catch (rpcError) {
      setDuas((prev) =>
        prev.map((dua) =>
          dua.id === duaId
            ? { ...dua, deceasedCounter: previousCount }
            : dua,
        ),
      )
      setError('تعذر تسجيل الدعاء للمتوفى. حاول مرة أخرى لاحقًا.')
    } finally {
      setSavingIds((prev) => {
        const next = { ...prev }
        delete next[duaId]
        return next
      })
    }
  }

  return (
    <div className="duas-wrapper">
      <div className="duas-summary-card">
        <div>
          <p className="eyebrow">أدعية للمتوفى</p>
          <h2>إجمالي الدعوات للمتوفى: {totalCounter}</h2>
          <p className="section-description">
            اضغط على زر "دعوت له" عند قراءة الدعاء حتى يسجل العدد.
          </p>
          {isFallback && (
            <p className="error-note">
              البيانات المعروضة مؤقتة لأنها غير متوفرة من قاعدة البيانات.
            </p>
          )}
        </div>
      </div>

      {loading && <p className="status-note">جاري تحميل الأدعية...</p>}
      {error && !loading && <p className="error-note">{error}</p>}

      <section className="duas-section">
        <div className="duas-header">
          <h2>أدعية للمتوفى</h2>
          <p className="duas-total">إجمالي الدعوات للمتوفى: {totalCounter}</p>
        </div>

        <div className="duas-grid">
          {duas.map((dua) => (
            <article key={dua.id} className="dua-card">
              <div className="dua-card-header">
                <span className="dua-icon">🤲</span>
                <div>
                  <h3>{dua.title}</h3>
                  <p className="dua-counter">
                    تم الدعاء {dua.deceasedCounter || 0} مرة
                  </p>
                </div>
              </div>

              <p className="dua-content">{dua.content}</p>

              <button
                type="button"
                className="dua-button"
                onClick={() => handleReadDua(dua.id)}
                disabled={Boolean(savingIds[dua.id]) || isFallback}
              >
                {savingIds[dua.id] ? 'جاري الحفظ...' : 'دعوت له'}
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export default DuasSection
