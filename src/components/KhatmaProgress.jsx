function KhatmaProgress({ completed, total }) {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <div className="progress-block">
      <div className="progress-head">
        <span>{completed} جزء مكتمل</span>
        <span>{percentage}%</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  )
}

export default KhatmaProgress
