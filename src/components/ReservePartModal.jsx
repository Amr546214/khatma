import { useEffect, useState } from 'react'

function ReservePartModal({ part, onClose, onSubmit }) {
  const [readerName, setReaderName] = useState('')
  const [readerPhone, setReaderPhone] = useState('')

  useEffect(() => {
    setReaderName('')
    setReaderPhone('')
  }, [part])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!readerName.trim()) {
      return
    }
    onSubmit(readerName.trim(), readerPhone.trim())
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <h3>حجز الجزء {part.part_number}</h3>
        <p>أدخل اسم القارئ ورقم الهاتف (اختياري) لتأكيد الحجز.</p>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="reader-name">اسم القارئ</label>
            <input
              id="reader-name"
              value={readerName}
              onChange={(event) => setReaderName(event.target.value)}
              placeholder="أدخل الاسم"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="reader-phone">رقم الهاتف (اختياري)</label>
            <input
              id="reader-phone"
              value={readerPhone}
              onChange={(event) => setReaderPhone(event.target.value)}
              placeholder="أدخل الرقم"
              inputMode="tel"
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              إلغاء
            </button>
            <button type="submit" className="primary-button">
              تأكيد الحجز
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ReservePartModal
