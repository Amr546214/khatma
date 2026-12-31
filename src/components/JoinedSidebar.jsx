import Avatar from './Avatar.jsx'

function JoinedSidebar({ joinedDeceased, loadingJoined, selectedDeceased, onSelectDeceased, onSearchOpen, onCreateOpen }) {
  const deceasedList = (joinedDeceased || [])
    .map((membership) => membership.deceased_people || membership)
    .filter(Boolean)

  return (
    <aside className="joined-sidebar">
      <div className="sidebar-header">
        <h3>ختماتي</h3>
        {(onSearchOpen || onCreateOpen) && (
          <div className="sidebar-action-buttons">
            {onSearchOpen && (
              <button type="button" className="secondary-button" onClick={onSearchOpen}>
                بحث
              </button>
            )}
            {onCreateOpen && (
              <button type="button" className="primary-button" onClick={onCreateOpen}>
                إنشاء
              </button>
            )}
          </div>
        )}
      </div>

      {loadingJoined ? (
        <div className="sidebar-loading">جاري تحميل ختماتك...</div>
      ) : deceasedList.length === 0 ? (
        <div className="sidebar-empty">لا توجد ختمات بعد</div>
      ) : (
        <div className="joined-list">
          {deceasedList.map((deceased, index) => {
            const isSelected = selectedDeceased?.id === deceased?.id

            return (
              <button
                key={deceased?.id ?? index}
                type="button"
                className={`sidebar-person ${isSelected ? 'sidebar-person--active' : ''}`}
                onClick={() => onSelectDeceased(deceased)}
              >
                <Avatar
                  src={deceased?.image_url}
                  name={deceased?.name}
                  size="sm"
                  className="sidebar-avatar"
                />
                <div className="sidebar-person-text">
                  <p className="sidebar-person-name">{deceased?.name || 'المرحوم'}</p>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </aside>
  )
}

export default JoinedSidebar
