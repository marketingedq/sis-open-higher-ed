import RouteLink from './RouteLink.jsx'

function SurfaceShell({
  children,
  currentPath,
  currentSurface,
  eyebrow,
  railSections,
  routes,
  sidebarSections,
  surfaceOptions,
  supportingCopy,
  title,
  trustPills,
}) {
  return (
    <div className="product-shell">
      <header className="shell-card shell-header">
        <div className="header-copy-block">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="header-copy">{supportingCopy}</p>
          <div className="pill-row">
            {trustPills.map((pill) => (
              <span className="neutral-pill" key={pill}>
                {pill}
              </span>
            ))}
          </div>
        </div>

        <div className="header-actions">
          <div className="surface-switcher" role="navigation" aria-label="Product surface">
            {surfaceOptions.map((option) => (
              <RouteLink
                key={option.id}
                to={option.path}
                className="surface-chip"
                isActive={currentSurface === option.id}
              >
                <span>{option.label}</span>
                <small>{option.audience}</small>
              </RouteLink>
            ))}
          </div>
        </div>
      </header>

      <div className="shell-layout">
        <aside className="shell-sidebar">
          <section className="shell-card">
            <p className="eyebrow">Screens</p>
            <div className="screen-nav">
              {routes.map((route) => (
                <RouteLink
                  key={route.path}
                  to={route.path}
                  className="screen-link"
                  isActive={currentPath === route.path}
                >
                  <span>{route.label}</span>
                  <small>{route.description}</small>
                </RouteLink>
              ))}
            </div>
          </section>

          {sidebarSections.map((section) => section)}
        </aside>

        <main className="shell-main">{children}</main>

        <aside className="shell-rail">{railSections.map((section) => section)}</aside>
      </div>
    </div>
  )
}

export default SurfaceShell
