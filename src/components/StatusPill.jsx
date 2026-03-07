function StatusPill({ children, className = '', tone = 'routine' }) {
  const classes = ['status-pill', `status-${tone}`, className].filter(Boolean).join(' ')

  return <span className={classes}>{children}</span>
}

export default StatusPill
