import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import RequireAuth from '../app/RequireAuth.jsx'
import { useAuth, useToast } from '../app/context.js'
import { api } from '../lib/api.js'
import { exitDemoMode } from '../lib/demo.js'
import { initials } from '../lib/format.js'
import { Icon } from './Icon.jsx'

const TABS = [
  ['projects', 'Projects', 'folder'],
  ['people', 'People', 'people'],
  ['families', 'Families', 'family'],
  ['partners', 'Partners', 'partners'],
  ['area', 'Area', 'calendar'],
]

function OrgSwitch() {
  const { orgs, orgIds, activeOrgId, activeOrg, setActiveOrgId } = useAuth()
  return (
    <div className="org-switch">
      {orgIds.length === 1 && <span className="org-name">{activeOrg.name}</span>}
      {orgIds.length > 1 && (
        <>
          <select aria-label="Active organisation" value={activeOrgId} onChange={(e) => setActiveOrgId(e.target.value)}>
            {orgIds.map((id) => <option key={id} value={id}>{orgs[id].name}</option>)}
          </select>
          <Icon name="chevron" />
        </>
      )}
    </div>
  )
}

/** The account links, in the phone menu and at the bottom of the desktop sidebar. */
function AccountLinks({ className }) {
  const { isAdmin, isPlatformAdmin, demo, logout } = useAuth()
  const toast = useToast()
  const link = (to, label) => <NavLink to={to} className={({ isActive }) => `${className || ''}${isActive ? ' active' : ''}`}>{label}</NavLink>
  const button = (label, onClick) => <button type="button" className={className} onClick={onClick}>{label}</button>
  return (
    <>
      {link('/app/account', 'Account')}
      {isAdmin && link('/app/team', 'Manage team')}
      {isPlatformAdmin && link('/app/platform', 'Platform settings')}
      {demo
        ? button('Create organisation', () => toast('Creating an organisation is not available in the demo.'))
        : link('/register-org', 'Create organisation')}
      {button('Log out', logout)}
    </>
  )
}

function PhoneMenu() {
  const [open, setOpen] = useState(false)
  const { isAdmin, activeOrg } = useAuth()
  return (
    <div className="menu-wrap">
      <button type="button" className="avatar-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {initials(activeOrg?.name || 'V')}
      </button>
      {open && (
        <div onClick={() => setOpen(false)}>
          <div className="menu-scrim" />
          <div className="menu-pop" role="menu">
            <p className="menu-label">{isAdmin ? 'Organisation admin' : 'Staff'}</p>
            <AccountLinks />
          </div>
        </div>
      )}
    </div>
  )
}

function Sidebar() {
  const { isAdmin } = useAuth()
  return (
    <aside className="sidebar" aria-label="Main">
      <Link to="/app/projects" className="logo">Vouchr</Link>
      <OrgSwitch />
      {TABS.map(([to, label, icon]) => (
        <NavLink key={to} to={`/app/${to}`} className="side-link"><Icon name={icon} /> {label}</NavLink>
      ))}
      <div className="side-spacer" />
      <p className="side-label">{isAdmin ? 'Admin' : 'Account'}</p>
      <AccountLinks className="side-link" />
    </aside>
  )
}

function NoOrganisation() {
  return (
    <div className="page-body" style={{ marginTop: 24 }}>
      <section className="card center">
        <h2>You are not attached to an organisation yet</h2>
        <p className="muted mt">
          Register a new organisation to become its admin, or ask an existing organisation admin to add your email address.
        </p>
        <Link to="/register-org" className="btn mt">Register a new organisation</Link>
      </section>
    </div>
  )
}

/** The account now signs in with a different email than the staff profile shows: offer to update the profile. */
function EmailBanner() {
  const { emailMismatch, sessionEmail, refresh } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  if (!emailMismatch) return null

  async function update() {
    setBusy(true)
    try {
      await api.patch('/me')
      await refresh()
      toast('Your profile email is updated.')
    } catch (err) {
      toast(err.message || 'Could not update your profile email', 'error')
    }
    setBusy(false)
  }
  return (
    <div className="message" role="status" style={{ margin: 12, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <span>Your sign-in email is now <strong>{sessionEmail}</strong>. Update your profile to match?</span>
      <button type="button" className="btn btn-sm" disabled={busy} onClick={update}>{busy ? 'Updating…' : 'Update'}</button>
    </div>
  )
}

function Shell() {
  const { demo, orgIds } = useAuth()
  return (
    <div>
      {demo && (
        <div className="demo-banner">
          <span><strong>Demo mode</strong> · sample data only, nothing is saved.</span>
          <button type="button" onClick={exitDemoMode}>Exit demo</button>
        </div>
      )}
      <EmailBanner />
      <div className="app">
        <Sidebar />
        <div className="app-main">
          <header className="topbar"><OrgSwitch /><PhoneMenu /></header>
          {orgIds.length === 0 ? <NoOrganisation /> : <Outlet />}
        </div>
        <nav className="bottom-nav" aria-label="Main">
          {TABS.map(([to, label, icon]) => (
            <NavLink key={to} to={`/app/${to}`} className="nav-item"><span className="nav-pill"><Icon name={icon} /></span>{label}</NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}

export default function AppShell() {
  return <RequireAuth><Shell /></RequireAuth>
}
