function PartCard({ part, currentUserId, onReserve, onComplete }) {
  const statusLabels = {
    available: 'متاح',
    reserved: 'محجوز',
    completed: 'مكتمل',
  }

  const isReservedByMe = part.status === 'reserved' && part.reserved_by === currentUserId
  const isReservedByOther = part.status === 'reserved' && part.reserved_by && part.reserved_by !== currentUserId

  return (
    <article className="part-card">
      <div className="part-row">
        <h3>الجزء {part.part_number}</h3>
        <span className={`badge ${part.status}`}>{statusLabels[part.status]}</span>
      </div>

      <div className="part-details">
        {(part.status === 'reserved' || part.status === 'completed') && (
          <div className="part-info">
            <p className="detail-label">اسم القارئ</p>
            <p className="detail-value">{part.reader_name || 'غير متوفر'}</p>
          </div>
        )}

        {part.reader_phone && (
          <div className="part-info">
            <p className="detail-label">الهاتف</p>
            <p className="detail-value">{part.reader_phone}</p>
          </div>
        )}
      </div>

      <div className="part-actions">
        {part.status === 'available' && (
          <button type="button" className="action-button" onClick={onReserve}>
            اختيار الجزء
          </button>
        )}

        {isReservedByMe && (
          <button type="button" className="action-button" onClick={onComplete}>
            تمت القراءة
          </button>
        )}

        {isReservedByOther && (
          <span className="status-label reserved">
            محجوز بواسطة: {part.reader_name || 'قارئ آخر'}
          </span>
        )}

        {part.status === 'completed' && (
          <span className="status-label completed">
            مكتمل بواسطة: {part.reader_name || 'قارئ'}
          </span>
        )}
      </div>
    </article>
  )
}

export default PartCard
