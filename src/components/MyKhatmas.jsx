import { useEffect, useState } from 'react'
import {
  searchDeceasedPeopleByName,
  joinDeceasedMember,
  uploadDeceasedImage,
  createDeceasedWithActiveKhatma,
} from '../lib/supabase.js'
import { getDeceasedImage } from '../lib/deceased.js'
import Avatar from './Avatar.jsx'

function MyKhatmas({ user, memberships, loading, error, onOpen, onLogout, onRefreshMemberships, mode = 'list', onModeChange }) {
  const [localMode, setLocalMode] = useState(mode)
  const activeMode = mode ?? localMode
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState(null)
  const [formState, setFormState] = useState({ name: '' })
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)

  useEffect(() => {
    if (memberships.length > 0 && activeMode === 'list') {
      setLocalMode('list')
    }
  }, [memberships, activeMode])

  const setActiveMode = (nextMode) => {
    onModeChange?.(nextMode)
    if (mode === undefined) {
      setLocalMode(nextMode)
    }
  }

  const handleSearchOpen = () => {
    setActiveMode('search')
    setSearchTerm('')
    setSearchResults([])
    setSearchError(null)
    setActionError(null)
  }

  const handleCreateOpen = () => {
    setActiveMode('create')
    setFormState({ name: '' })
    setSelectedFile(null)
    setPreviewUrl(null)
    setSearchError(null)
    setActionError(null)
    setSuccessMessage(null)
  }

  const handleBack = () => {
    setActiveMode('list')
    setSearchTerm('')
    setSearchResults([])
    setSearchError(null)
    setActionError(null)
    setSuccessMessage(null)
    setSelectedFile(null)
    setPreviewUrl(null)
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] ?? null
    setSelectedFile(file)
    setActionError(null)
    setSuccessMessage(null)

    if (file) {
      const preview = URL.createObjectURL(file)
      setPreviewUrl(preview)
      return
    }

    setPreviewUrl(null)
  }

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleSearchSubmit = async (event) => {
    event.preventDefault()
    const trimmed = searchTerm.trim()
    if (!trimmed) {
      setSearchError('اكتب اسم المتوفى للبحث.')
      return
    }

    setSearchLoading(true)
    setSearchError(null)
    setActionError(null)

    try {
      const results = await searchDeceasedPeopleByName(trimmed)
      setSearchResults(results)
      if (!results || results.length === 0) {
        setSearchError('لا توجد نتائج بهذا الاسم.')
      }
    } catch (searchErr) {
      setSearchError(searchErr.message || 'حدث خطأ أثناء البحث. حاول مرة أخرى.')
    } finally {
      setSearchLoading(false)
    }
  }

  const joinedDeceasedIds = new Set(memberships.map((membership) => membership.deceased_people?.id ?? membership.deceased_id))

  const handleJoin = async (deceased) => {
    if (joinedDeceasedIds.has(deceased.id)) {
      onOpen(deceased)
      return
    }

    setSubmitting(true)
    setActionError(null)

    try {
      await joinDeceasedMember(user.id, deceased.id, 'member')
      await onRefreshMemberships?.()
      onOpen(deceased)
    } catch (joinError) {
      setActionError(joinError.message || 'حدث خطأ أثناء الانضمام. حاول مرة أخرى.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreateSubmit = async (event) => {
    event.preventDefault()
    const name = formState.name.trim()
    if (!name) {
      setActionError('الاسم مطلوب.')
      return
    }

    setSubmitting(true)
    setActionError(null)
    setSuccessMessage(null)

    try {
      let imageUrl = null
      if (selectedFile) {
        try {
          imageUrl = await uploadDeceasedImage(selectedFile, user.id)
        } catch (uploadError) {
          console.error('Image upload failed:', uploadError)
          setActionError('حدث خطأ أثناء رفع الصورة')
          setSubmitting(false)
          return
        }
      }

      const created = await createDeceasedWithActiveKhatma(name, imageUrl, user.id)
      await onRefreshMemberships?.()
      setSuccessMessage('تم إنشاء الختمة بنجاح')
      onOpen(created)
    } catch (createError) {
      console.error('Create deceased failed:', createError)
      setActionError(createError.message || 'حدث خطأ أثناء إنشاء الختمة')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="my-khatmas-page">
      {loading && <div className="status-message loading">جاري تحميل الختمات...</div>}
      {error && !loading && <div className="status-message error">{error}</div>}


      {!loading && !error && activeMode === 'search' && (
        <div className="search-panel">
          <div className="search-header">
            <button type="button" className="secondary-button" onClick={handleBack}>
              رجوع
            </button>
            <div>
              <p className="eyebrow">بحث عن متوفى</p>
              <h2>ابحث باسم المتوفى</h2>
            </div>
          </div>

          <form className="search-form" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="اكتب اسم المتوفى..."
              className="search-input"
            />
            <button type="submit" className="primary-button" disabled={searchLoading}>
              {searchLoading ? 'جاري البحث...' : 'بحث'}
            </button>
          </form>

          {searchError && <div className="status-message error">{searchError}</div>}
          {actionError && <div className="status-message error">{actionError}</div>}

          <div className="deceased-cards search-results">
            {searchResults.map((deceased) => {
              const isJoined = joinedDeceasedIds.has(deceased.id)

              return (
                <article key={deceased.id} className="deceased-card deceased-card--search">
                  <Avatar
                    src={deceased.image_url}
                    name={deceased.name}
                    size="md"
                    className="deceased-search-avatar"
                  />
                  <div className="deceased-card-search-body">
                    <h2>{deceased.name}</h2>
                    <p className="deceased-card-search-text">
                      {isJoined ? 'متوفى موجود في ختماتي بالفعل' : 'اضغط للانضمام وفتح الختمة'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="action-button deceased-card-search-button"
                    onClick={() => handleJoin(deceased)}
                    disabled={submitting}
                  >
                    {isJoined ? 'فتح الختمة' : 'الانضمام وفتح الختمة'}
                  </button>
                </article>
              )
            })}
          </div>
        </div>
      )}

      {!loading && !error && activeMode === 'create' && (
        <div className="create-panel">
          <div className="search-header">
            <button type="button" className="secondary-button" onClick={handleBack}>
              رجوع
            </button>
            <div>
              <p className="eyebrow">إنشاء متوفى جديد</p>
              <h2>أضف متوفى جديد</h2>
            </div>
          </div>

          <form className="create-form" onSubmit={handleCreateSubmit}>
            <div className="form-field">
              <label htmlFor="deceased-name">اسم المتوفى</label>
              <input
                id="deceased-name"
                value={formState.name}
                onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="اكتب اسم المتوفى"
                required
              />
            </div>
            <div className="form-field">
              <label className="upload-box">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden-file-input"
                />
                <div className="upload-icon">＋</div>
                <div className="upload-text">
                  <strong>{selectedFile ? 'تم اختيار صورة' : 'اختيار صورة'}</strong>
                  <span>{selectedFile ? selectedFile.name : 'يمكنك تركها فارغة'}</span>
                </div>
              </label>
            </div>

            <div className="image-preview-wrapper">
              {previewUrl ? (
                <img src={previewUrl} alt="معاينة الصورة" className="preview-avatar" />
              ) : (
                <div className="image-preview image-preview--placeholder">بدون صورة</div>
              )}
            </div>

            {successMessage && <div className="status-message success">{successMessage}</div>}
            {actionError && <div className="status-message error">{actionError}</div>}

            <button type="submit" className="primary-button" disabled={submitting}>
              {submitting ? 'جاري الإنشاء...' : 'إنشاء الختمة'}
            </button>
          </form>
        </div>
      )}

    </section>
  )
}

export default MyKhatmas
