import { navigateTo } from '../routes/router.js'

function isModifiedClick(event) {
  return event.metaKey || event.altKey || event.ctrlKey || event.shiftKey
}

function RouteLink({ children, className = '', isActive = false, onClick, target, to, ...props }) {
  const classes = [className, isActive ? 'is-active' : ''].filter(Boolean).join(' ')

  const handleClick = (event) => {
    onClick?.(event)

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      isModifiedClick(event) ||
      target === '_blank'
    ) {
      return
    }

    event.preventDefault()
    navigateTo(to)
  }

  return (
    <a
      {...props}
      href={to}
      className={classes}
      aria-current={isActive ? 'page' : undefined}
      onClick={handleClick}
      target={target}
    >
      {children}
    </a>
  )
}

export default RouteLink
