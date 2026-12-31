import Avatar from './Avatar.jsx'

function AllKhatmasSidebar({ allDeceased, joinedDeceased, selectedDeceased, loadingAll, onJoin, onOpen }) {
  const joinedIds = new Set((joinedDeceased || []).map((member) => member.id || member.deceased_id))

  return (
    <aside className="all-khatmas-sidebar">
      <div className="sidebar-header">
        <h3>كل الختمات</h3>
      </div>

      {loadingAll ? (
        <div className="sidebar-loading">جاري تحميل الختمات...</div>
      ) : allDeceased.length === 0 ? (
        <div className="sidebar-empty">لا توجد ختمات بعد</div>
      ) : (
        <div className="all-khatmas-list">
          {allDeceased.map((person) => {
            const isJoined = joinedIds.has(person.id)
            const isSelected = selectedDeceased?.id === person.id

            return (
              <div
                key={person.id}
                className={`all-khatma-item ${isSelected ? 'all-khatma-item--active' : ''}`}
              >
                <Avatar src={person.image_url} name={person.name} size="sm" className="sidebar-avatar" />
                <div className="all-khatma-info">
                  <strong>{person.name}</strong>
                  <span>{isJoined ? 'منضم' : 'غير منضم'}</span>
                </div>
                <button
                  type="button"
                  className={`all-khatma-action ${isJoined ? 'secondary-button' : 'primary-button'}`}
                  onClick={() => (isJoined ? onOpen(person) : onJoin(person))}
                >
                  {isJoined ? 'فتح' : 'انضمام'}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </aside>
  )
}

export default AllKhatmasSidebar
