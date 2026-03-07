function FeedbackBanner({
  actionLabel,
  detail,
  onAction,
  onDismiss,
  title,
  tone = 'info',
}) {
  return (
    <section className={`feedback-banner tone-${tone}`} aria-live="polite">
      <div className="feedback-body">
        <strong>{title}</strong>
        {detail ? <span>{detail}</span> : null}
      </div>

      {actionLabel || onDismiss ? (
        <div className="feedback-actions">
          {actionLabel && onAction ? (
            <button className="secondary-button" type="button" onClick={onAction}>
              {actionLabel}
            </button>
          ) : null}
          {onDismiss ? (
            <button className="ghost-button" type="button" onClick={onDismiss}>
              Dismiss
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export default FeedbackBanner
