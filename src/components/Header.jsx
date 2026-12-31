import Avatar from './Avatar.jsx'

function Header({ deceasedName, user, onLogout }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand">
          <div className="brand-logo-group">
            <img
              src="/36def480-5c10-4677-97bd-91965b623218.jpg"
              alt="ختمة القرآن"
              className="brand-logo"
            />
            <div className="brand-text-group">
              <p className="eyebrow">ختمة القرآن</p>
              <h1 className="brand-title">نسأل الله أن يرحمهم ويغفر لهم ويسكنهم فسيح جناته</h1>
              {deceasedName && <p className="brand-subtitle">{deceasedName}</p>}
            </div>
          </div>
        </div>

        {user && (
          <div className="user-panel">
            <Avatar
              src={user?.user_metadata?.avatar_url || user?.user_metadata?.picture}
              name={user?.user_metadata?.full_name || user?.email}
              size="sm"
              className="user-avatar"
            />
            <div className="user-meta">
              <p className="user-name">{user.user_metadata?.full_name || user.email}</p>
              <button type="button" className="secondary-button logout-button" onClick={onLogout}>
                تسجيل الخروج
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

export default Header
